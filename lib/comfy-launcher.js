import { spawn } from 'node:child_process'
import fsSync from 'node:fs'
import { promises as fs } from 'node:fs'
import path from 'node:path'
import { LoraStoreError } from './store.js'
import { getConfig } from './config.js'

const CONFIG = getConfig()
export const COMFY_DIR = CONFIG.comfyDir
export const COMFY_PYTHON = CONFIG.comfyPython
export const COMFY_LOG_FILE = path.join(CONFIG.comfyDir, 'comfyui_auto.log')

function sleep(ms) { return new Promise((resolve) => setTimeout(resolve, ms)) }

/**
 * Starts the local ComfyUI when a generation/edit request arrives and the API
 * is not answering yet. ComfyUI is detached so it keeps running independently
 * of plugin HMR reloads.
 */
export class ComfyLauncher {
  constructor({
    baseUrl = 'http://127.0.0.1:8188',
    autoStart = true,
    comfyDir = COMFY_DIR,
    pythonPath = COMFY_PYTHON,
    logFile = COMFY_LOG_FILE,
    startupTimeoutMs = 120000,
    checkIntervalMs = 1000,
  } = {}) {
    this.baseUrl = String(baseUrl).replace(/\/+$/u, '')
    this.autoStart = autoStart !== false
    this.comfyDir = path.resolve(comfyDir)
    this.pythonPath = path.resolve(pythonPath)
    this.logFile = logFile ? path.resolve(logFile) : ''
    this.startupTimeoutMs = startupTimeoutMs
    this.checkIntervalMs = checkIntervalMs
    this._pending = null
    this._lastError = null
    this.lastChild = null
  }

  async isUp(timeoutMs = 1800) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeoutMs)
    try {
      const response = await fetch(this.baseUrl + '/system_stats', { signal: controller.signal })
      return response.ok
    } catch {
      return false
    } finally {
      clearTimeout(timer)
    }
  }

  info() {
    return { autoStart: this.autoStart, baseUrl: this.baseUrl, comfyDir: this.comfyDir, pythonPath: this.pythonPath, logFile: this.logFile, lastError: this._lastError }
  }

  async ensureRunning() {
    if (!this.autoStart) return true
    if (await this.isUp()) return true
    if (!this._pending) {
      this._pending = this._startAndWait().finally(() => { this._pending = null })
    }
    return this._pending
  }

  async _startAndWait() {
    if (await this.isUp()) return true
    try {
      await fs.access(this.pythonPath)
      await fs.access(path.join(this.comfyDir, 'main.py'))
    } catch (error) {
      this._lastError = `ComfyUI files not found: ${error?.message || error}`
      throw new LoraStoreError('comfy-start-failed', 503, 'ComfyUI 没有运行，而且找不到启动程序。请检查 lu_config.json 里的 comfyDir 与 comfyPython。')
    }
    let parsed
    try { parsed = new URL(this.baseUrl) } catch {
      throw new LoraStoreError('comfy-start-failed', 503, 'ComfyUI 地址无效，无法自动启动。')
    }
    const host = parsed.hostname === '[::1]' ? '::1' : parsed.hostname
    const port = parsed.port || (parsed.protocol === 'https:' ? '443' : '80')
    // On 6GB GPUs with limited system RAM, pinned-memory staging caused heavy paging and 5-10x slower sampling.
    // Only pass --disable-pinned-memory when this ComfyUI build knows the flag; older builds reject unknown args.
    let supportsNoPinned = false
    try {
      const cliArgsFile = path.join(this.comfyDir, 'comfy', 'cli_args.py')
      supportsNoPinned = fsSync.readFileSync(cliArgsFile, 'utf8').includes('--disable-pinned-memory')
    } catch { supportsNoPinned = false }
    const args = ['main.py', '--listen', host, '--port', String(port), '--disable-auto-launch']
    if (supportsNoPinned) args.push('--disable-pinned-memory')
    let logFd = null
    try {
      if (this.logFile) {
        await fs.mkdir(path.dirname(this.logFile), { recursive: true })
        logFd = fsSync.openSync(this.logFile, 'a')
        fsSync.writeSync(logFd, `\n[${new Date().toISOString()}] [Lu] starting ComfyUI: ${this.pythonPath} ${args.join(' ')}\n`)
      }
    } catch {
      logFd = null
    }
    let child
    let exitInfo = null
    let spawnError = null
    try {
      child = spawn(this.pythonPath, args, {
        cwd: this.comfyDir,
        detached: true,
        windowsHide: true,
        stdio: ['ignore', logFd === null ? 'ignore' : logFd, logFd === null ? 'ignore' : logFd],
      })
      child.once('error', (error) => { spawnError = error })
      child.once('exit', (code, signal) => { exitInfo = { code, signal } })
      this.lastChild = child
      child.unref()
    } catch (error) {
      spawnError = error
    } finally {
      if (logFd !== null) {
        try { fsSync.closeSync(logFd) } catch {}
      }
    }
    if (spawnError) {
      this._lastError = spawnError.message
      throw new LoraStoreError('comfy-start-failed', 503, `ComfyUI 自动启动失败：${spawnError.message}`)
    }
    console.log(`[lora-picker] ComfyUI was not running; auto-started pid ${child.pid}. Waiting for http://127.0.0.1:${port}/ ...`)
    const startedAt = Date.now()
    while (Date.now() - startedAt < this.startupTimeoutMs) {
      await sleep(this.checkIntervalMs)
      if (await this.isUp(1000)) {
        this._lastError = null
        console.log(`[lora-picker] ComfyUI is ready (${Math.round((Date.now() - startedAt) / 1000)}s).`)
        return true
      }
      if (spawnError) {
        this._lastError = spawnError.message
        throw new LoraStoreError('comfy-start-failed', 503, `ComfyUI 自动启动失败：${spawnError.message}`)
      }
      if (exitInfo && exitInfo.code !== null && exitInfo.code !== 0 && Date.now() - startedAt > 3000) {
        this._lastError = `ComfyUI exited with code ${exitInfo.code}`
        throw new LoraStoreError('comfy-start-failed', 503, `ComfyUI 自动启动失败（退出码 ${exitInfo.code}），请查看日志 ${this.logFile || 'ComfyUI 控制台'}。`)
      }
    }
    this._lastError = 'ComfyUI startup timed out'
    throw new LoraStoreError('comfy-start-timeout', 504, `ComfyUI 启动超时（${Math.round(this.startupTimeoutMs / 1000)} 秒还没就绪），请查看日志 ${this.logFile || 'ComfyUI 控制台'}。`)
  }
}
