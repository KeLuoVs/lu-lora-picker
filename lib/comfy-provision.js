/**
 * 鹿Lu v1.7 provisioning primitives. Pure Node (22+) ESM, no npm dependencies.
 * Only explicit setup/doctor commands call this module; the panel runtime does not.
 */
import fs from 'node:fs'
import fsp from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import net from 'node:net'
import crypto from 'node:crypto'
import { Readable } from 'node:stream'
import { once } from 'node:events'
import { spawn, spawnSync } from 'node:child_process'
import { buildCanonicalBaseUi, ANIMA_BASE_MODEL, ANIMA_CLIP_MODEL, ANIMA_VAE_MODEL, canonicalBaseParams } from './anima-workflow.js'

export const SETUP_VERSION = '1.7.0'
export const COMFY_RELEASE = Object.freeze({
  tag: 'v0.50.0',
  repository: 'Comfy-Org/ComfyUI',
  commit: '42fcf290e59d10fc02f0ffeda9a2be8232402b88',
  downloadBase: 'https://github.com/Comfy-Org/ComfyUI/releases/download/v0.50.0/',
})
export const ANIMA_REPOSITORY = 'circlestone-labs/Anima'
export const ANIMA_REVISION = '1bb9a04f43992ebb2ad28bcdb79bf14fc6ddf101'
export const ANIMA_LICENSE_NOTE = 'Anima 模型由 CircleStone Labs 提供，适用其非商业许可；请阅读上游 LICENSE，商用前另行取得授权。'
export const ANIMA_MODELS = Object.freeze([
  Object.freeze({ id: 'unet', folder: 'diffusion_models', filename: ANIMA_BASE_MODEL, bytes: 4182218328, sha256: 'bd43b7cffe1ed1153d9c41e7beb2f18cb1273eafbaa3af3edd6a173dc90a006e', repo: ANIMA_REPOSITORY, revision: ANIMA_REVISION, uploadPath: 'split_files/diffusion_models/anima-base-v1.0.safetensors' }),
  Object.freeze({ id: 'clip', folder: 'text_encoders', filename: ANIMA_CLIP_MODEL, bytes: 1192135096, sha256: 'cd2a512003e2f9f3cd3c32a9c3573f820bb28c940f73c57b1ddaa983d9223eba', repo: ANIMA_REPOSITORY, revision: ANIMA_REVISION, uploadPath: 'split_files/text_encoders/qwen_3_06b_base.safetensors' }),
  Object.freeze({ id: 'vae', folder: 'vae', filename: ANIMA_VAE_MODEL, bytes: 253806246, sha256: 'a70580f0213e67967ee9c95f05bb400e8fb08307e017a924bf3441223e023d1f', repo: ANIMA_REPOSITORY, revision: ANIMA_REVISION, uploadPath: 'split_files/vae/qwen_image_vae.safetensors' }),
])
export const MODEL_TOTAL_BYTES = ANIMA_MODELS.reduce((n, m) => n + m.bytes, 0)
export const PORTABLE_ASSETS = Object.freeze({
  nvidia: Object.freeze({ filename: 'ComfyUI_windows_portable_nvidia.7z', bytes: 1970315900, sha256: 'ee186ed7678eba4ce4afde6c1d4c0ff8eff708043fa7bf926c2bdb28e7b59f1d' }),
  'nvidia-cu126': Object.freeze({ filename: 'ComfyUI_windows_portable_nvidia_cu126.7z', bytes: 1861634192, sha256: '13708eed38230bd4da56f689d46dea0e9308dcf487381baff997553f46b5d309' }),
  amd: Object.freeze({ filename: 'ComfyUI_windows_portable_amd.7z', bytes: 1587621825, sha256: 'e225d57f159956f0625d7118ce92f6a370e01d71751b7440c55cb3ed8baf7563' }),
  intel: Object.freeze({ filename: 'ComfyUI_windows_portable_intel.7z', bytes: 1403003776, sha256: '85404bb9242ed73f56c0eef7eb67f766433632744ecd93bfbb4789f6a146bbc7' }),
  'nvidia-arm64': Object.freeze({ filename: 'ComfyUI_windows_portable_nvidia_arm64.7z', bytes: 1804132530, sha256: 'e0a33f866bd5d0c29e8daced9a0ebe9586f1e55c89a2789b9e89874bba8c2b2' }),
})
export const SEVEN_ZIP = Object.freeze({
  version: '26.07', filename: '7zr.exe', bytes: 601600,
  sha256: '62eaefc9b69b9e9946438f552ba465521988c10611ed5e703e6bbb15747f2beb',
  url: 'https://github.com/ip7z/7zip/releases/download/26.07/7zr.exe',
})
export const REQUIRED_NODES = Object.freeze(['UNETLoader', 'CLIPLoader', 'VAELoader', 'EmptyLatentImage', 'CLIPTextEncode', 'KSampler', 'VAEDecode', 'SaveImage', 'LoraLoaderModelOnly'])
export const EXIT = Object.freeze({ ok: 0, provisioning: 2, registration: 3, profile: 4, busy: 5 })

export class ProvisionError extends Error {
  constructor(code, message, details = {}) { super(message); this.name = 'ProvisionError'; this.code = code; this.details = details }
}
export const slash = (p) => String(p).replaceAll('\\', '/')
export const exists = (p) => { try { fs.statSync(p); return true } catch { return false } }
export function fileStat(p) { try { return fs.statSync(p) } catch { return null } }
export function isInside(parent, child) {
  const rel = path.relative(path.resolve(parent), path.resolve(child))
  return rel !== '' && !rel.startsWith('..') && !path.isAbsolute(rel)
}
function readJson(file, fallback = null) { try { return JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '')) } catch { return fallback } }
export function atomicWrite(file, text) {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  const tmp = `${file}.tmp-${process.pid}-${Date.now()}`
  fs.writeFileSync(tmp, text, { encoding: 'utf8', flag: 'wx' })
  try { fs.renameSync(tmp, file) } catch (error) { try { fs.unlinkSync(tmp) } catch {} throw error }
}
function sha256FileSync(file) { const h = crypto.createHash('sha256'); const fd = fs.openSync(file, 'r'); try { const b = Buffer.allocUnsafe(8 * 1024 * 1024); for (;;) { const n = fs.readSync(fd, b, 0, b.length, null); if (!n) break; h.update(b.subarray(0, n)) } } finally { fs.closeSync(fd) } return h.digest('hex') }
export async function sha256File(file) {
  const h = crypto.createHash('sha256')
  for await (const chunk of fs.createReadStream(file, { highWaterMark: 8 * 1024 * 1024 })) h.update(chunk)
  return h.digest('hex')
}
export function freeBytes(dir) {
  try { const s = fs.statfsSync(exists(dir) ? dir : path.dirname(dir)); return Number(s.bavail) * Number(s.bsize) } catch { return 0 }
}
export function quarantine(file) {
  const rejected = `${file}.rejected-${Date.now()}`
  fs.renameSync(file, rejected)
  return rejected
}
export function modelUrl(model, endpoint = process.env.LU_HF_ENDPOINT || 'https://hf-mirror.com') {
  return `${endpoint.replace(/\/+$/u, '')}/${model.repo}/resolve/${model.revision}/${model.uploadPath}`
}

/**
 * Resumable, verified download. Interrupted transfers stay in `partFile`.
 * The final path is published with link(2), which can never replace an existing file.
 */
function streamWait(ws, event) {
  return new Promise((resolve, reject) => {
    const onError = (error) => { cleanup(); reject(error) }
    const onEvent = (...args) => { cleanup(); resolve(args) }
    const cleanup = () => { ws.off('error', onError); ws.off(event, onEvent) }
    ws.once('error', onError)
    ws.once(event, onEvent)
  })
}
export async function resumableDownload({
  url, target, partFile = target + '.part', expectedBytes, expectedSha256, label = path.basename(target),
  fetchImpl = globalThis.fetch, headers = {}, logger = () => {}, onProgress = () => {}, maxAttempts = 4,
  idleTimeoutMs = 90000, owned = false, signal,
  // Tests may supply a fresh signed URL for every Range request, as Hugging Face mirrors do.
  resolveUrl = null,
}) {
  fs.mkdirSync(path.dirname(target), { recursive: true })
  const tstat = fileStat(target)
  if (tstat) {
    if (!tstat.isFile()) throw new ProvisionError('target-not-file', `${target} 已存在但不是普通文件；未覆盖。`, { target })
    if (tstat.size !== expectedBytes) throw new ProvisionError('target-conflict', `${label}：目标位置已有不同大小的文件，拒绝覆盖。`, { target, expectedBytes, actualBytes: tstat.size })
    const actual = await sha256File(target)
    if (actual !== expectedSha256) throw new ProvisionError('target-hash-mismatch', `${label}：目标位置已有文件但 SHA-256 不符，拒绝覆盖。`, { target, expectedSha256, actualSha256: actual })
    return { target, status: 'existing-verified', bytes: tstat.size, sha256: actual }
  }
  let attempts = 0
  let restartedForHash = false
  for (;;) {
    if (signal?.aborted) throw new ProvisionError('cancelled', `${label}：已取消。`)
    attempts += 1
    let pstat = fileStat(partFile)
    if (pstat && !pstat.isFile()) throw new ProvisionError('part-not-file', `${partFile} 不是普通文件；未覆盖。`)
    if (pstat && pstat.size > expectedBytes) { const rejected = quarantine(partFile); logger('part-rejected', { label, rejected, reason: 'oversize' }); pstat = null }
    if (pstat && pstat.size === expectedBytes) {
      const actual = await sha256File(partFile)
      if (actual === expectedSha256) return publishPart(partFile, target, expectedBytes, expectedSha256, label)
      const rejected = quarantine(partFile)
      logger('part-rejected', { label, rejected, reason: 'hash-mismatch', actualSha256: actual })
      pstat = null
    }
    let offset = pstat?.size || 0
    let controller = new AbortController()
    let idleTimer = null
    let timedOut = false
    const armIdle = () => { clearTimeout(idleTimer); idleTimer = setTimeout(() => { timedOut = true; controller.abort() }, idleTimeoutMs) }
    const onOuterAbort = () => controller.abort()
    if (signal) signal.addEventListener('abort', onOuterAbort, { once: true })
    let ws = null
    let reader = null
    try {
      const requestUrl = resolveUrl ? await resolveUrl({ offset, attempt: attempts, label }) : url
      const requestHeaders = { ...headers }
      // An explicit Range on a fresh mirror resolve gives a verifiable 206 for every resumed segment.
      if (offset > 0 || resolveUrl) requestHeaders.Range = `bytes=${offset}-`
      armIdle()
      const response = await fetchImpl(requestUrl, { headers: requestHeaders, redirect: 'follow', signal: controller.signal })
      if (!response.ok) {
        try { await response.body?.cancel() } catch {}
        if (response.status === 416 && offset === expectedBytes) continue
        throw Object.assign(new Error(`${label}：HTTP ${response.status}`), { transient: response.status >= 500 || response.status === 429 })
      }
      reader = response.body?.getReader()
      if (!reader) throw new Error(`${label}：响应没有正文`)
      let total = null
      if (response.status === 206) {
        const cr = response.headers.get('content-range') || ''
        const m = /^bytes (\d+)-(\d+)\/(\d+)$/i.exec(cr)
        if (!m || Number(m[1]) !== offset || Number(m[2]) !== expectedBytes - 1 || Number(m[3]) !== expectedBytes) throw Object.assign(new Error(`${label}：服务器的 Content-Range 与请求不一致（${cr || '缺失'}）`), { transient: false })
        total = Number(m[3])
      } else if (response.status === 200) {
        if (offset > 0) { logger('range-ignored', { label, offset }); offset = 0 }
        const cl = response.headers.get('content-length')
        if (cl !== null && Number(cl) !== expectedBytes) throw Object.assign(new Error(`${label}：Content-Length ${cl} 与预期 ${expectedBytes} 不符`), { transient: false })
      } else throw new Error(`${label}：意外的 HTTP ${response.status}`)
      ws = fs.createWriteStream(partFile, { flags: offset > 0 ? 'a' : 'w' })
      let received = 0
      let lastReport = 0
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        armIdle()
        if (offset + received + value.byteLength > expectedBytes) { try { await reader.cancel() } catch {} throw Object.assign(new Error(`${label}：响应超过预期大小 ${expectedBytes}`), { transient: false }) }
        received += value.byteLength
        if (!ws.write(value)) await streamWait(ws, 'drain')
        const now = Date.now()
        if (now - lastReport >= 1000) { lastReport = now; onProgress({ label, offset: offset + received, total: expectedBytes }) }
      }
      const finished = streamWait(ws, 'finish'); ws.end(); await finished; ws = null
      clearTimeout(idleTimer)
      const after = fileStat(partFile)
      if (!after || after.size !== expectedBytes) throw new Error(`${label}：下载结束但大小为 ${after?.size ?? 0}，预期 ${expectedBytes}`)
      onProgress({ label, offset: expectedBytes, total: expectedBytes })
      const actual = await sha256File(partFile)
      if (actual !== expectedSha256) {
        // A server ignoring Range may have appended bytes from zero; never publish or keep it as resumable.
        const rejected = quarantine(partFile)
        if (!restartedForHash) { restartedForHash = true; logger('part-rejected', { label, rejected, reason: 'final-hash-mismatch' }); continue }
        throw new ProvisionError('hash-mismatch', `${label}：SHA-256 校验失败，已隔离错误下载。`, { label, expectedSha256, actualSha256: actual, rejected })
      }
      return publishPart(partFile, target, expectedBytes, expectedSha256, label)
    } catch (error) {
      clearTimeout(idleTimer)
      try { await reader?.cancel() } catch {}
      if (ws) { try { ws.destroy() } catch {} }
      if (error instanceof ProvisionError) throw error
      const msg = timedOut ? `${label}：${idleTimeoutMs} ms 无数据，已中止本次连接（保留已下载片段）。` : `${label}：${error?.message || error}`
      logger('download-interrupted', { label, attempt: attempts, message: msg })
      if (signal?.aborted) throw new ProvisionError('cancelled', `${label}：已取消。`, { cause: msg })
      if (error?.transient === false) throw new ProvisionError('download-rejected', msg, { label })
      if (attempts >= maxAttempts) throw new ProvisionError('download-failed', `${label} 下载失败（已尝试 ${attempts} 次）：${msg}`, { label, attempts })
      await new Promise((r) => setTimeout(r, Math.min(8000, 500 * 2 ** (attempts - 1))))
    } finally {
      clearTimeout(idleTimer)
      if (signal) signal.removeEventListener('abort', onOuterAbort)
    }
  }
}

function publishPart(partFile, target, expectedBytes, expectedSha256, label) {
  try {
    fs.linkSync(partFile, target)
  } catch (error) {
    if (error && error.code === 'EEXIST') {
      const s = fileStat(target)
      if (s?.isFile() && s.size === expectedBytes && sha256FileSync(target) === expectedSha256) return { target, status: 'existing-verified', bytes: expectedBytes, sha256: expectedSha256 }
      throw new ProvisionError('target-conflict', `${label}：发布时发现目标已被占用，未覆盖。`, { target })
    }
    // FAT/exFAT or restrictive filesystems may lack hard links. COPYFILE_EXCL still refuses overwrite.
    try { fs.copyFileSync(partFile, target, fs.constants.COPYFILE_EXCL) } catch (e) { throw new ProvisionError('publish-failed', `${label}：无法发布已校验文件：${e.message}`, { target }) }
  }
  const finalStat = fileStat(target)
  if (!finalStat || finalStat.size !== expectedBytes || sha256FileSync(target) !== expectedSha256) throw new ProvisionError('publish-verify-failed', `${label}：发布后校验失败；保留目标供排查。`, { target })
  try { fs.unlinkSync(partFile) } catch {}
  return { target, status: 'downloaded-verified', bytes: expectedBytes, sha256: expectedSha256 }
}

export function resolveDshHome(flags = {}, env = process.env, home = os.homedir()) {
  return path.resolve(flags['dsh-home'] || env.DSH_HOME || path.join(home, '.dsh'))
}
export function stateFileFor(dshHome) { return path.join(dshHome, 'lu-comfy-setup.json') }
export function cacheDirFor(dshHome) { return path.join(dshHome, 'lu-comfy-setup-cache') }

export class SetupLock {
  constructor(dshHome) { this.file = path.join(dshHome, 'lu-comfy-setup.lock'); this.held = false; this.token = null }
  acquire() {
    fs.mkdirSync(path.dirname(this.file), { recursive: true })
    for (let i = 0; i < 2; i += 1) {
      try {
        const fd = fs.openSync(this.file, 'wx'); this.token = crypto.randomUUID(); fs.writeSync(fd, JSON.stringify({ pid: process.pid, at: Date.now(), token: this.token })); fs.closeSync(fd); this.held = true; return
      } catch (error) {
        if (error.code !== 'EEXIST') throw error
        let info = null
        try { info = JSON.parse(fs.readFileSync(this.file, 'utf8')) } catch {}
        if (!info || typeof info !== 'object' || !Number.isInteger(info.pid) || info.pid <= 0) {
          // Unreadable lock: only age proves abandonment. Never overwrite a fresh lock.
          let age = 0
          try { age = Date.now() - fs.statSync(this.file).mtimeMs } catch { continue }
          if (!(age > 6 * 60 * 60 * 1000)) throw new ProvisionError('busy', '配置锁内容无效但仍然新鲜；未抢占。请确认没有 setup 进程后手动移走锁文件。', { lock: this.file })
          try { fs.unlinkSync(this.file) } catch {}
          continue
        }
        let alive = false
        try { process.kill(info.pid, 0); alive = true } catch (e) { alive = e.code === 'EPERM' }
        // A live owner keeps its lock regardless of age or clock skew.
        if (alive) throw new ProvisionError('busy', `另一个配置进程（pid ${info.pid}）正在运行；未并发修改。`, { lock: this.file, pid: info.pid })
        try { fs.unlinkSync(this.file) } catch {}
      }
    }
    throw new ProvisionError('busy', '无法取得配置锁。', { lock: this.file })
  }
  release() {
    if (!this.held) return
    try { const info = JSON.parse(fs.readFileSync(this.file, 'utf8')); if (info.token === this.token && info.pid === process.pid) fs.unlinkSync(this.file) } catch {}
    this.held = false; this.token = null
  }
}

/** Read-only hardware hints. A missing probe never becomes a fake match. */
export function detectHardware({ platform = process.platform, arch = process.arch, probe = null } = {}) {
  if (probe) return probe
  let text = ''
  try {
    if (platform === 'win32') {
      const r = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', '(Get-CimInstance Win32_VideoController | Select-Object -ExpandProperty Name) -join "`n"'], { encoding: 'utf8', timeout: 12000, windowsHide: true })
      text = String(r.stdout || '')
    } else if (platform === 'darwin') {
      const r = spawnSync('system_profiler', ['SPDisplaysDataType'], { encoding: 'utf8', timeout: 12000 }); text = String(r.stdout || '')
    } else {
      const r = spawnSync('sh', ['-c', 'command -v nvidia-smi >/dev/null 2>&1 && nvidia-smi --query-gpu=name --format=csv,noheader || true'], { encoding: 'utf8', timeout: 6000 }); text = String(r.stdout || '')
    }
  } catch {}
  const lower = text.toLowerCase()
  const nvidia = /nvidia|geforce|\brtx\b|\bgtx\b|quadro/.test(lower)
  const amd = /amd|radeon|\brx\s?\d|firepro/.test(lower)
  const intel = /intel|arc\s+a|iris|uhd graphics/.test(lower)
  return { platform, arch, adapter: text.trim().split(/\r?\n/).filter(Boolean).slice(0, 4), nvidia, amd, intel, text }
}

/** Choose the official portable asset from the detected accelerator. Unknown stays a blocker. */
export function portableAssetFor(hardware, release = COMFY_RELEASE) {
  const p = hardware.platform || process.platform, arch = hardware.arch || process.arch
  if (p !== 'win32') return null
  let key = null
  if (arch === 'arm64' && hardware.nvidia) key = 'nvidia-arm64'
  else if (arch === 'x64') {
    if (hardware.nvidia) key = 'nvidia'
    else if (hardware.amd) key = 'amd'
    else if (hardware.intel) key = 'intel'
  }
  if (!key) return null
  const asset = PORTABLE_ASSETS[key]
  return asset ? { ...asset, key, url: release.downloadBase + asset.filename } : null
}

function pythonCandidates(comfyDir, flags, env, home) {
  const parent = path.dirname(comfyDir)
  const list = [
    flags.python, env.LU_COMFY_PYTHON, env.COMFYUI_PYTHON,
    path.join(comfyDir, '.venv', 'Scripts', 'python.exe'), path.join(comfyDir, 'venv', 'Scripts', 'python.exe'),
    path.join(comfyDir, '.venv', 'bin', 'python'), path.join(comfyDir, 'venv', 'bin', 'python'),
    path.join(parent, 'python_embeded', 'python.exe'), path.join(comfyDir, 'python_embeded', 'python.exe'),
  ].filter(Boolean).map((p) => path.resolve(p))
  const seen = new Set()
  return list.filter((p) => { const k = p.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true })
}

/** System interpreters are candidates for creating an isolated venv, never for global pip writes. */
export function systemPythons({ platform = process.platform, env = process.env, home = os.homedir(), flags = {} } = {}) {
  const result = []
  if (flags.python) result.push(path.resolve(flags.python))
  const probeNames = platform === 'win32' ? ['py', 'python', 'python3'] : ['python3', 'python']
  for (const name of probeNames) {
    try {
      if (name === 'py' && platform === 'win32') {
        const r = spawnSync('py', ['-0p'], { encoding: 'utf8', timeout: 6000, windowsHide: true })
        for (const line of String(r.stdout || '').split(/\r?\n/)) { const m = /([A-Za-z]:\\[^\r\n]+?python\.exe)/i.exec(line); if (m) result.push(m[1]) }
      } else {
        const r = spawnSync(platform === 'win32' ? 'where.exe' : 'which', [name], { encoding: 'utf8', timeout: 6000, windowsHide: true })
        for (const line of String(r.stdout || '').split(/\r?\n/)) if (line.trim() && exists(line.trim())) result.push(path.resolve(line.trim()))
      }
    } catch {}
  }
  for (const p of [env.LU_PYTHON, env.PYTHON, home && path.join(home, '.local', 'bin', 'python3')]) if (p && exists(p)) result.push(path.resolve(p))
  return [...new Set(result.filter((p) => exists(p) && fileStat(p)?.isFile()))]
}

function findMain(dir) { try { return fs.statSync(path.join(dir, 'main.py')).isFile() } catch { return false } }

/** Bounded discovery: explicit paths first, then state/config, running processes, known homes. */
export function discoverComfy({ flags = {}, env = process.env, home = os.homedir(), state = {}, previous = {}, platform = process.platform } = {}) {
  if (flags['comfy-dir']) { const p = path.resolve(flags['comfy-dir']); return { comfyDir: p, source: 'flag', exists: findMain(p) } }
  const explicit = [env.LU_COMFY_DIR, env.COMFYUI_DIR, previous.comfyDir].filter(Boolean).map((p) => path.resolve(p))
  for (const p of explicit) if (findMain(p)) return { comfyDir: p, source: p === previous.comfyDir ? 'config' : 'env', exists: true }
  const candidates = []
  if (state.portableRoot) candidates.push(path.join(state.portableRoot, 'ComfyUI'))
  if (state.comfyDir) candidates.push(state.comfyDir)
  if (platform === 'win32') {
    try {
      const r = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', "Get-CimInstance Win32_Process -Filter \"Name='python.exe' OR Name='pythonw.exe'\" | Where-Object { $_.CommandLine -match 'main\\.py' } | Select-Object -First 3 -ExpandProperty CommandLine"], { encoding: 'utf8', timeout: 8000, windowsHide: true })
      for (const line of String(r.stdout || '').split(/\r?\n/)) { const m = /(?:^|\s)"?([^"\r\n]+?main\.py)"?/i.exec(line.trim()); if (m && exists(m[1])) candidates.push(path.dirname(path.resolve(m[1]))) }
    } catch {}
  }
  for (const rel of ['ComfyUI', 'comfy/ComfyUI', 'Documents/ComfyUI', 'AI/ComfyUI', 'StableDiffusion/ComfyUI', 'AI/ComfyUI_windows_portable/ComfyUI', 'ComfyUI_windows_portable/ComfyUI']) candidates.push(path.join(home, rel))
  if (platform === 'win32') {
    const roots = []
    for (let c = 67; c <= 90; c += 1) roots.push(String.fromCharCode(c) + ':/')
    for (const d of ['E:/', 'D:/', 'C:/', 'F:/', 'G:/']) if (!roots.includes(d)) roots.push(d)
    for (const d of roots) for (const rel of ['ComfyUI', 'AI/ComfyUI', 'AI/ComfyUI_windows_portable/ComfyUI', 'StableDiffusion/ComfyUI', 'Tools/ComfyUI', 'Apps/ComfyUI', 'ComfyUI_windows_portable/ComfyUI']) candidates.push(d + rel)
  } else {
    for (const rel of ['Applications/ComfyUI.app/Contents/Resources/ComfyUI', 'Applications/ComfyUI.app/Contents/Resources/ComfyUI/ComfyUI', '/opt/ComfyUI', '/usr/local/ComfyUI']) candidates.push(path.isAbsolute(rel) ? rel : path.join(home, rel))
  }
  for (const c of candidates) if (findMain(c)) return { comfyDir: path.resolve(c), source: 'discovered', exists: true }
  const invalid = explicit[0] || null
  if (invalid) return { comfyDir: invalid, source: 'explicit-missing', exists: false }
  if (state.portableRoot) return { comfyDir: path.join(state.portableRoot, 'ComfyUI'), source: 'state-install', exists: false }
  return { comfyDir: null, source: 'absent', exists: false }
}

/** Pick a persistent target on a drive with enough measured free space. */
export function chooseInstallRoot({ platform = process.platform, arch = process.arch, hardware, env = process.env, home = os.homedir(), flags = {}, release = COMFY_RELEASE } = {}) {
  if (flags['install-dir']) return { root: path.resolve(flags['install-dir']), asset: platform === 'win32' ? portableAssetFor(hardware, release) : null, source: 'flag' }
  if (env.LU_COMFY_INSTALL_DIR) return { root: path.resolve(env.LU_COMFY_INSTALL_DIR), asset: platform === 'win32' ? portableAssetFor(hardware, release) : null, source: 'env' }
  if (platform === 'win32') {
    const asset = portableAssetFor(hardware, release)
    if (!asset) return { root: null, asset: null, source: 'unsupported-hardware' }
    const need = Math.ceil(asset.bytes * 2.5 + MODEL_TOTAL_BYTES + 2 * 1024 ** 3)
    const drives = []
    for (let c = 67; c <= 90; c += 1) {
      const d = String.fromCharCode(c) + ':/'
      const free = freeBytes(d)
      if (free > need) drives.push({ d, free })
    }
    drives.sort((a, b) => b.free - a.free)
    if (!drives.length) return { root: null, asset, source: 'insufficient-space', need }
    return { root: path.join(drives[0].d, 'AI', 'LuComfy', 'ComfyUI_windows_portable'), asset, source: 'largest-free-drive', free: drives[0].free, need }
  }
  if (platform === 'darwin') return { root: path.resolve(flags['install-dir'] || env.LU_COMFY_INSTALL_DIR || path.join(home, 'AI', 'LuComfy', 'ComfyUI')), asset: null, source: 'home' }
  const need = MODEL_TOTAL_BYTES + 2 * 1024 ** 3
  const base = path.join(home, 'AI', 'LuComfy', 'ComfyUI')
  return { root: path.resolve(base), asset: null, source: freeBytes(home) >= need ? 'home' : 'insufficient-space', need }
}

function readState(file) { const v = readJson(file, {}); return v && typeof v === 'object' && !Array.isArray(v) ? v : {} }
function tailFile(file, max = 2000) { try { const s = fs.statSync(file); const fd = fs.openSync(file, 'r'); const b = Buffer.alloc(Math.min(max, s.size)); fs.readSync(fd, b, 0, b.length, Math.max(0, s.size - b.length)); fs.closeSync(fd); return b.toString('utf8') } catch { return '' } }

export async function ensureSevenZip({ cacheDir, spec = SEVEN_ZIP, fetchImpl = fetch, logger = () => {}, owned = true } = {}) {
  if (process.platform !== 'win32') throw new ProvisionError('sevenzip-unsupported', '内置 7zr 仅用于 Windows portable。')
  fs.mkdirSync(cacheDir, { recursive: true })
  const exe = path.join(cacheDir, spec.filename)
  const st = fileStat(exe)
  if (st && st.isFile() && st.size === spec.bytes && await sha256File(exe) === spec.sha256) return exe
  if (st) { const rejected = quarantine(exe); logger('tool-rejected', { rejected, reason: 'size-or-hash' }) }
  const r = await resumableDownload({ url: spec.url, target: exe, expectedBytes: spec.bytes, expectedSha256: spec.sha256, label: '7zr.exe', fetchImpl, logger, owned, maxAttempts: 3 })
  logger('tool-ready', { path: exe, status: r.status })
  return exe
}

function readLines(file) { try { return fs.readFileSync(file, 'utf8').split(/\r?\n/).map((s) => s.trim()) } catch { return [] } }
/** requirements.txt distribution names only; VCS or direct URLs are rejected instead of guessed. */
export function requirementNames(requirementsFile) {
  const names = []
  for (const raw of readLines(requirementsFile)) {
    const line = raw.replace(/^\uFEFF/u, '').replace(/\s+#.*$/u, '').replace(/^#.*$/u, '').trim()
    if (!line || line.startsWith('-')) continue
    // PEP 508 direct references and URLs cannot be checked with importlib.metadata by name.
    // Reject them explicitly rather than deriving a plausible-looking name. Extras and
    // environment markers are harmless for our metadata-only check.
    const m = /^([A-Za-z0-9][A-Za-z0-9._-]*)(?:\[[^\]]*\])?\s*(?:(?:===?|~=|!=|<=|>=|<|>)\s*[^;\s]+(?:\s*,\s*(?:===?|~=|!=|<=|>=|<|>)\s*[^;\s]+)*)?\s*(?:;\s*[^#]+)?$/u.exec(line)
    if (!m) throw new ProvisionError('requirements-unsupported', `requirements.txt 含无法用发行包名验证的条目：${line}`)
    names.push(m[1])
  }
  return [...new Set(names)]
}

const PY_PROBE = [
  'import importlib.metadata as md, json, sys, platform',
  'want = json.loads(sys.argv[1])',
  'missing = []',
  'for n in want:',
  '    try: md.version(n)',
  '    except Exception: missing.append(n)',
  'out = {"version": platform.python_version(), "missing": missing, "torch": False, "torchVersion": None}',
  'try:',
  '    import torch',
  '    out["torch"] = True; out["torchVersion"] = getattr(torch, "__version__", None)',
  '    out["cudaAvailable"] = bool(torch.cuda.is_available())',
  'except Exception as e:',
  '    out["torchError"] = str(e)[:300]',
  'print("LU_PROBE=" + json.dumps(out))',
].join('\n')

export function probePython(python, names, { spawnImpl = spawnSync } = {}) {
  if (!python || !exists(python)) return { ok: false, code: 'python-missing', python: python || null, missing: names, message: '找不到 ComfyUI 的 Python 解释器。' }
  const r = spawnImpl(python, ['-c', PY_PROBE, JSON.stringify(names)], { encoding: 'utf8', timeout: 60000, windowsHide: true, maxBuffer: 2 * 1024 * 1024 })
  const line = String(r.stdout || '').split(/\r?\n/).reverse().find((s) => s.startsWith('LU_PROBE='))
  let info = null
  try { if (line) info = JSON.parse(line.slice(9)) } catch {}
  if (!info) return { ok: false, code: 'python-unusable', python, missing: names, message: `Python 无法运行依赖探测：${String(r.error?.message || r.stderr || r.stdout || '').trim().slice(0, 400)}` }
  const ok = info.missing.length === 0 && info.torch === true
  return { ok, code: ok ? 'ready' : (info.missing.includes('torch') || !info.torch ? 'torch-missing' : 'dependencies-missing'), python, ...info }
}

function killOwnedTree(child) {
  if (!child || !child.pid) return
  // Only ever called for a child this process spawned. detached children on POSIX
  // lead their own process group, so a negative pid reaches their helpers too.
  if (process.platform === 'win32') {
    try { spawnSync('taskkill.exe', ['/PID', String(child.pid), '/T', '/F'], { windowsHide: true, timeout: 10000, stdio: 'ignore' }) } catch {}
  } else {
    try { process.kill(-child.pid, 'SIGTERM') } catch { try { child.kill('SIGTERM') } catch {} }
    const hard = setTimeout(() => { try { process.kill(-child.pid, 'SIGKILL') } catch {} }, 2500)
    hard.unref?.()
  }
}
export async function runCommand(cmd, args, { cwd, env = process.env, logger = () => {}, onText = null, timeoutMs = 0, signal, spawnImpl = spawn } = {}) {
  logger('command', { cmd, args })
  if (signal?.aborted) throw new ProvisionError('cancelled', `已取消：${path.basename(cmd)}`)
  let child
  try {
    child = spawnImpl(cmd, args, { cwd, env, windowsHide: true, shell: false, detached: process.platform !== 'win32', stdio: ['ignore', 'pipe', 'pipe'] })
  } catch (error) { throw new ProvisionError('spawn-failed', `无法运行 ${path.basename(cmd)}：${error?.message || error}`, { cmd }) }
  let tail = ''
  const take = (chunk) => { const s = chunk.toString('utf8'); tail = (tail + s).slice(-12000); if (onText) onText(s) }
  child.stdout.on('data', take); child.stderr.on('data', take)
  let timer = null
  let timedOut = false, cancelled = false
  const onAbort = () => { cancelled = true; killOwnedTree(child) }
  if (signal) signal.addEventListener('abort', onAbort, { once: true })
  if (timeoutMs > 0) timer = setTimeout(() => { timedOut = true; killOwnedTree(child) }, timeoutMs)
  try {
    return await new Promise((resolve, reject) => {
      let settled = false
      const finish = (fn, value) => { if (settled) return; settled = true; fn(value) }
      child.once('error', (error) => finish(reject, new ProvisionError('spawn-failed', `无法运行 ${path.basename(cmd)}：${error?.message || error}`, { cmd, exitCode: null })))
      child.once('close', (code, sig) => {
        if (cancelled) return finish(reject, new ProvisionError('cancelled', `${path.basename(cmd)} 已取消。`, { cmd, exitCode: code, signal: sig }))
        if (timedOut) return finish(reject, new ProvisionError('command-timeout', `${path.basename(cmd)} 运行超时（${timeoutMs} ms）。`, { cmd, exitCode: code, signal: sig, timedOut: true }))
        if (code !== 0) return finish(reject, new ProvisionError('command-failed', `${path.basename(cmd)} ${args.slice(0, 2).join(' ')} 退出码 ${code ?? sig}：${tail.trim().slice(-1200)}`, { cmd, exitCode: code, signal: sig, cmdArgs: args.slice(0, 4) }))
        finish(resolve, tail)
      })
    })
  } finally { clearTimeout(timer); if (signal) signal.removeEventListener('abort', onAbort) }
}

function timeoutSignal(ms, outer) {
  const c = new AbortController()
  const t = setTimeout(() => c.abort(), ms)
  const forward = () => c.abort()
  if (outer) { if (outer.aborted) c.abort(); else outer.addEventListener('abort', forward, { once: true }) }
  return { signal: c.signal, done: () => { clearTimeout(t); if (outer) outer.removeEventListener('abort', forward) } }
}

async function getJson(url, fetchImpl, timeoutMs, outer) {
  const { signal, done } = timeoutSignal(timeoutMs, outer)
  try {
    const response = await fetchImpl(url, { signal, headers: { Accept: 'application/json' } })
    if (!response.ok) return { ok: false, status: response.status }
    const text = await response.text()
    let value = null
    try { value = JSON.parse(text) } catch {}
    return { ok: true, status: response.status, value, bytes: Buffer.byteLength(text) }
  } catch (error) {
    return { ok: false, error: error?.name === 'AbortError' ? 'timeout' : String(error?.message || error).slice(0, 300) }
  } finally { done() }
}

/** Distinguish an actual ComfyUI from any other listener; never infer health from a port alone. */
export async function probeBasic(url, { fetchImpl = fetch, timeoutMs = 2500, signal } = {}) {
  const base = String(url).replace(/\/+$/u, '')
  const r = await getJson(base + '/system_stats', fetchImpl, timeoutMs, signal)
  if (!r.ok) {
    if (r.status === 401 || r.status === 403) return { url: base, state: 'auth-required', httpStatus: r.status }
    if (r.status) return { url: base, state: 'not-comfy', httpStatus: r.status }
    return { url: base, state: 'unreachable', error: r.error || 'network error' }
  }
  if (!r.value || typeof r.value !== 'object' || !r.value.system || typeof r.value.system !== 'object' || !Array.isArray(r.value.devices)) return { url: base, state: 'not-comfy', error: 'system_stats shape mismatch' }
  return { url: base, state: 'up', system: r.value.system, devices: r.value.devices, comfyVersion: r.value.system.comfyui_version || r.value.system.version || null }
}

export function enumValues(nodeInfo, inputName) {
  const spec = nodeInfo?.input?.required?.[inputName] || nodeInfo?.input?.optional?.[inputName]
  const first = Array.isArray(spec) ? spec[0] : null
  if (Array.isArray(first)) return first
  if (first && typeof first === 'object') return Object.keys(first)
  return null
}

export function validateObjectInfo(info, { model, clip, vae } = {}) {
  const problems = []
  if (!info || typeof info !== 'object' || Array.isArray(info)) return { compatible: false, problems: ['object_info 不是节点对象'] }
  for (const node of REQUIRED_NODES) if (!info[node] || typeof info[node] !== 'object') problems.push(`缺少节点 ${node}`)
  const expect = [
    ['UNETLoader', 'unet_name', model, '扩散模型'],
    ['CLIPLoader', 'clip_name', clip, '文本编码器'],
    ['VAELoader', 'vae_name', vae, 'VAE'],
  ]
  for (const [node, field, wanted, title] of expect) {
    if (!info[node] || wanted == null) continue
    const values = enumValues(info[node], field)
    if (!values) problems.push(`${node}.${field} 没有可选值`)
    else if (!values.includes(wanted)) problems.push(`${node}.${field} 未列出${title} ${wanted}`)
  }
  if (info.CLIPLoader) {
    const types = enumValues(info.CLIPLoader, 'type')
    if (!types) problems.push('CLIPLoader.type 没有可选值')
    else if (!types.includes('stable_diffusion')) problems.push('CLIPLoader.type 不支持 stable_diffusion')
  }
  // Verify the exact values the bundled graph submits, not merely that nodes exist.
  const check = (node, field, value) => {
    const spec = info[node]?.input?.required?.[field] ?? info[node]?.input?.optional?.[field]
    if (!Array.isArray(spec) || spec.length === 0) { problems.push(`${node}.${field} 缺少输入定义`); return }
    const head = spec[0], opts = spec[1] && typeof spec[1] === 'object' ? spec[1] : {}
    if (Array.isArray(head)) {
      // The LoRA inventory is user data and changes independently of the graph. Require
      // a non-empty selector, but never require the placeholder probe name to be installed.
      if (node === 'LoraLoaderModelOnly' && field === 'lora_name') {
        if (head.length === 0 || typeof value !== 'string' || !value.endsWith('.safetensors')) problems.push(`${node}.${field} 没有可用的 LoRA 或名称无效`)
        return
      }
      if (!head.some((x) => x === value || String(x) === String(value))) problems.push(`${node}.${field} 不支持 ${String(value)}`)
    } else if (head === 'INT' || head === 'FLOAT') {
      if (typeof value !== 'number' || !Number.isFinite(value) || (head === 'INT' && !Number.isInteger(value))) { problems.push(`${node}.${field} 需要 ${head}`); return }
      if (typeof opts.min === 'number' && value < opts.min) problems.push(`${node}.${field}=${value} 小于最小值 ${opts.min}`)
      if (typeof opts.max === 'number' && value > opts.max) problems.push(`${node}.${field}=${value} 大于最大值 ${opts.max}`)
      if (head === 'INT' && typeof opts.step === 'number' && opts.step > 0 && value % opts.step !== 0) problems.push(`${node}.${field}=${value} 不符合步进 ${opts.step}`)
    } else if (head === 'STRING') { if (typeof value !== 'string') problems.push(`${node}.${field} 需要字符串`) }
    else if (head === 'BOOLEAN') { if (typeof value !== 'boolean') problems.push(`${node}.${field} 需要布尔值`) }
    else if (head !== 'COMBO' && typeof head === 'string') { /* link/socket types are handled by graph validation */ }
    if (Array.isArray(opts.options) && !opts.options.some((x) => x === value || String(x) === String(value))) problems.push(`${node}.${field} 不支持 ${String(value)}`)
  }
  const checks = [
    ['UNETLoader', { unet_name: model ?? ANIMA_BASE_MODEL, weight_dtype: 'default' }],
    ['CLIPLoader', { clip_name: clip ?? ANIMA_CLIP_MODEL, type: 'stable_diffusion', device: 'default' }],
    ['VAELoader', { vae_name: vae ?? ANIMA_VAE_MODEL }],
    ['EmptyLatentImage', { width: 832, height: 1216, batch_size: 1 }],
    ['CLIPTextEncode', { text: 'positive', clip: ['3', 0] }],
    ['KSampler', { model: ['1', 0], seed: 20260170, steps: 28, cfg: 5, sampler_name: 'euler_ancestral', scheduler: 'simple', positive: ['6', 0], negative: ['7', 0], latent_image: ['5', 0], denoise: 1 }],
    ['VAEDecode', { samples: ['9', 0], vae: ['4', 0] }],
    ['SaveImage', { images: ['10', 0], filename_prefix: 'Anima/LoraPicker_BaseCheck' }],
    ['LoraLoaderModelOnly', { model: ['1', 0], lora_name: 'example.safetensors', strength_model: 1 }],
  ]
  for (const [node, values] of checks) {
    if (!info[node] || typeof info[node] !== 'object') continue
    const required = info[node].input?.required || {}
    for (const field of Object.keys(required)) if (!(field in values)) problems.push(`${node}.${field} 是必需输入，但调用图未提供`)
    for (const [field, value] of Object.entries(values)) {
      if (Array.isArray(value)) { // graph edge: target must be a BROADCAST/NODE input, not a widget
        const spec = required[field]?.[0]
        if (!spec || typeof spec !== 'string' || ['INT', 'FLOAT', 'STRING', 'BOOLEAN', 'COMBO'].includes(spec) || Array.isArray(spec)) problems.push(`${node}.${field} 不是可连接的输入`)
      } else check(node, field, value)
    }
  }
  return { compatible: problems.length === 0, problems }
}

/** Ask the live server which node classes and exact model filenames it can execute. */
export async function inspectService(url, { model, clip, vae, fetchImpl = fetch, timeoutMs = 60000, signal } = {}) {
  const basic = await probeBasic(url, { fetchImpl, signal })
  if (basic.state !== 'up') return basic
  const r = await getJson(basic.url + '/object_info', fetchImpl, timeoutMs, signal)
  if (!r.ok) return { ...basic, state: r.status ? 'http-error' : 'unreachable', compatible: false, problems: [`读取 /object_info 失败：${r.error || `HTTP ${r.status}`}`] }
  const validation = validateObjectInfo(r.value, { model, clip, vae })
  return { ...basic, ...validation, state: 'up', objectInfoBytes: r.bytes }
}

export function isLoopbackUrl(url) {
  try { const u = new URL(url); return u.protocol === 'http:' && ['127.0.0.1', 'localhost', '[::1]', '::1'].includes(u.hostname) } catch { return false }
}
export function portFree(port, host = '127.0.0.1') {
  return new Promise((resolve) => {
    const s = net.createServer()
    s.unref()
    s.once('error', () => resolve(false))
    s.listen({ port, host, exclusive: true }, () => s.close(() => resolve(true)))
  })
}
async function freePort(host = '127.0.0.1') {
  return new Promise((resolve, reject) => {
    const s = net.createServer(); s.unref()
    s.once('error', reject)
    s.listen({ port: 0, host, exclusive: true }, () => { const p = s.address().port; s.close(() => resolve(p)) })
  })
}

/** Start only a verified local interpreter + main.py. Unknown listeners stay untouched. */
export async function startAndVerify({
  comfyDir, python, url, model, clip, vae, fetchImpl = fetch, logger = () => {}, startupTimeoutMs = 180000,
  pollMs = 1000, spawnImpl = spawn, env = process.env,
}) {
  if (!isLoopbackUrl(url)) throw new ProvisionError('non-loopback', `拒绝自动启动非本机 HTTP 地址：${url}`)
  if (!findMain(comfyDir)) throw new ProvisionError('comfy-missing', `ComfyUI 目录缺少 main.py：${comfyDir}`)
  if (!python || !exists(python)) throw new ProvisionError('python-missing', `找不到可启动的 Python：${python || '（无）'}`, { comfyDir })
  const u = new URL(url)
  const host = u.hostname.replace(/^\[|\]$/gu, '')
  const port = Number(u.port || 80)
  const args = ['main.py', '--listen', host, '--port', String(port), '--disable-auto-launch']
  try { if (fs.readFileSync(path.join(comfyDir, 'comfy', 'cli_args.py'), 'utf8').includes('--disable-pinned-memory')) args.push('--disable-pinned-memory') } catch {}
  const logPath = path.join(comfyDir, 'comfyui_auto.log')
  const fd = fs.openSync(logPath, 'a')
  let child
  try {
    child = spawnImpl(python, args, { cwd: comfyDir, env, detached: true, windowsHide: true, stdio: ['ignore', fd, fd] })
  } finally { fs.closeSync(fd) }
  let exited = null
  let spawnError = null
  child.once('error', (e) => { spawnError = e })
  child.once('exit', (code, signal) => { exited = { code, signal } })
  child.unref()
  logger('comfy-starting', { url, pid: child.pid || null, cwd: comfyDir, log: logPath })
  const startedAt = Date.now()
  const stopOwned = () => { if (child.pid && !exited) killOwnedTree(child) }
  while (Date.now() - startedAt < startupTimeoutMs) {
    if (spawnError) throw new ProvisionError('comfy-start-failed', `无法启动 ComfyUI：${spawnError.message}`, { log: logPath, tail: tailFile(logPath) })
    if (exited) throw new ProvisionError('comfy-start-failed', `ComfyUI 启动进程提前退出（code ${exited.code ?? exited.signal}）。日志：${logPath}\n${tailFile(logPath)}`, { log: logPath, tail: tailFile(logPath), exitCode: exited.code })
    try {
      const live = await inspectService(url, { model, clip, vae, fetchImpl, timeoutMs: 45000 })
      if (live.state === 'up' && live.compatible) return { url, state: 'started-verified', pid: child.pid, port, startedAt, live, log: logPath }
      if (live.state === 'up' && !live.compatible) {
        stopOwned()
        throw new ProvisionError('service-incompatible', `新启动的 ComfyUI 缺少所需节点/模型：${(live.problems || []).join('；')}`, { url, problems: live.problems, log: logPath, tail: tailFile(logPath) })
      }
    } catch (error) { if (error instanceof ProvisionError) throw error }
    await new Promise((r) => setTimeout(r, pollMs))
  }
  stopOwned()
  throw new ProvisionError('comfy-start-timeout', `等待 ComfyUI 就绪超时（${startupTimeoutMs} ms）。日志：${logPath}\n${tailFile(logPath, 1200)}`, { url, log: logPath, tail: tailFile(logPath), pid: child.pid })
}

export async function ensureService({ candidates = [], model, clip, vae, comfyDir, python, fetchImpl = fetch, logger = () => {}, startupTimeoutMs = 180000, pollMs = 1000, start = true } = {}) {
  const tried = []
  const urls = []
  for (const raw of candidates) {
    if (!raw) continue
    const u = String(raw).replace(/\/+$/u, '')
    if (!urls.includes(u)) urls.push(u)
  }
  if (!urls.length) urls.push('http://127.0.0.1:8188')
  if (!start) { const live = await inspectService(urls[0], { model, clip, vae, fetchImpl }); return { ...live, started: false, checked: live.state === 'up' && live.compatible } }
  // Existing compatible instances always win; never replace or restart a working service.
  for (const url of urls) {
    const live = await inspectService(url, { model, clip, vae, fetchImpl })
    tried.push({ url, loopback: isLoopbackUrl(url), state: live.state, compatible: live.compatible === true, problems: live.problems })
    if (live.state === 'up' && live.compatible) return { ...live, url, started: false, checked: true }
    if (live.state === 'up') logger('service-incompatible', { url, problems: live.problems })
    else if (live.state === 'auth-required') logger('service-auth-required', { url, httpStatus: live.httpStatus })
  }
  // A configured remote service is authoritative. Never mask its failure by launching
  // a different local server (or a fallback port) behind the user's back.
  if (urls.some((url) => !isLoopbackUrl(url))) {
    const remote = tried.filter((x) => !x.loopback)
    const error = new ProvisionError('service-unverified', `配置的远程 ComfyUI 未通过可用性/兼容性检查：${remote.map((x) => `${x.url} (${x.state})`).join('；') || '(无)'}。未自动启动本地服务。`, { url: remote[0]?.url || urls[0], tried, remote: true })
    throw error
  }
  // Try free ports, including alternatives if a foreign listener owns the configured port.
  const ports = []
  for (const url of urls) {
    if (!isLoopbackUrl(url)) continue
    const u = new URL(url)
    const base = Number(u.port || 80)
    for (let i = 0; i <= 20; i += 1) if (!ports.some((p) => p.host === u.hostname.replace(/^\[|\]$/gu, '') && p.port === base + i)) ports.push({ host: u.hostname.replace(/^\[|\]$/gu, ''), port: base + i })
  }
  if (!ports.length) ports.push({ host: '127.0.0.1', port: 8188 })
  let chosen = null
  for (const p of ports) {
    if (await portFree(p.port, p.host)) { chosen = p; break }
  }
  if (!chosen) { const port = await freePort('127.0.0.1'); chosen = { host: '127.0.0.1', port } }
  const url = `http://${chosen.host.includes(':') ? `[${chosen.host}]` : chosen.host}:${chosen.port}`
  try {
    const started = await startAndVerify({ comfyDir, python, url, model, clip, vae, fetchImpl, logger, startupTimeoutMs, pollMs })
    return { ...started.live, ...started, checked: true, tried }
  } catch (error) {
    if (error instanceof ProvisionError) error.details = { ...error.details, tried }
    throw error
  }
}

/** Publish the UI-format canonical graph without ever replacing a user's file. */
export function deployAnimaWorkflow({ comfyDir, model = ANIMA_BASE_MODEL, clip = ANIMA_CLIP_MODEL, vae = ANIMA_VAE_MODEL, width = 832, height = 1216, logger = () => {} } = {}) {
  if (!findMain(comfyDir)) throw new ProvisionError('comfy-missing', `无法部署工作流，ComfyUI 目录无效：${comfyDir}`)
  const dir = path.join(comfyDir, 'user', 'default', 'workflows')
  const bytes = Buffer.from(JSON.stringify(buildCanonicalBaseUi({ model, clip, vae, width, height }), null, 2) + '\n', 'utf8')
  const sha256 = crypto.createHash('sha256').update(bytes).digest('hex')
  try { fs.mkdirSync(dir, { recursive: true }) } catch (error) { throw new ProvisionError('workflow-dir-failed', `无法创建 ComfyUI 工作流目录：${error.message}`, { dir }) }
  const names = [`Lu_Anima_Base_v1.7.json`, `Lu_Anima_Base_v1.7_${sha256.slice(0, 8)}.json`]
  for (let i = 2; i < 10; i += 1) names.push(`Lu_Anima_Base_v1.7_${sha256.slice(0, 8)}_${i}.json`)
  for (const name of names) {
    const file = path.join(dir, name)
    try {
      const before = fs.readFileSync(file)
      if (before.equals(bytes)) return { dir, path: file, sha256, status: 'existing-identical', bytes: bytes.length, format: 'comfyui-ui' }
      logger('workflow-name-occupied', { path: file })
      continue
    } catch (error) { if (error.code !== 'ENOENT') throw new ProvisionError('workflow-read-failed', `无法检查已有工作流 ${file}：${error.message}`, { file }) }
    try {
      fs.writeFileSync(file, bytes, { flag: 'wx' })
      return { dir, path: file, sha256, status: 'created', bytes: bytes.length, format: 'comfyui-ui' }
    } catch (error) {
      if (error.code === 'EEXIST') continue
      throw new ProvisionError('workflow-write-failed', `无法写入工作流 ${file}：${error.message}`, { file })
    }
  }
  throw new ProvisionError('workflow-name-exhausted', `工作流目录已有多个同名但内容不同的文件；未覆盖：${dir}`, { dir })
}

export function mergePluginConfig(previous, result, flags = {}) {
  const prev = previous && typeof previous === 'object' && !Array.isArray(previous) ? previous : {}
  const next = { ...prev }
  const oldComfy = prev.comfyDir ? path.resolve(prev.comfyDir) : null
  const oldData = prev.dataDir ? path.resolve(prev.dataDir) : null
  const resolvePath = (flagValue, prevValue, fallback) => path.resolve(String(flagValue || prevValue || fallback))
  const migrated = (oldValue, oldDefault, newDefault) => oldValue ? (oldDefault && path.resolve(oldValue) === path.resolve(oldDefault) ? newDefault : path.resolve(oldValue)) : newDefault
  const loraDir = resolvePath(flags['lora-dir'], prev.loraDir, oldComfy && path.join(oldComfy, 'models', 'loras'))
  const dataDir = resolvePath(flags['data-dir'], prev.dataDir, path.join(result.dshHome || resolveDshHome({}, process.env, os.homedir()), 'LoraPicker_data'))
  const output = migrated(prev.comfyOutputDir, oldComfy && path.join(oldComfy, 'output'), path.join(result.comfyDir, 'output'))
  const output2 = flags['output-dir'] ? path.resolve(flags['output-dir']) : output
  const temp = flags['temp-dir'] ? path.resolve(flags['temp-dir']) : migrated(prev.comfyTempDir, oldComfy && path.join(oldComfy, 'temp'), path.join(result.comfyDir, 'temp'))
  const activeFile = migrated(prev.activeFile, oldData && path.join(oldData, 'lora_active.json'), path.join(dataDir, 'lora_active.json'))
  const lastResultFile = migrated(prev.lastResultFile, oldData && path.join(oldData, 'last_generation.json'), path.join(dataDir, 'last_generation.json'))
  const tagsFile = migrated(prev.tagsFile, oldData && path.join(oldData, 'tags.json'), path.join(dataDir, 'tags.json'))
  const number = (flag, old, fallback, min = 1) => { const n = Number(flag ?? old); return Number.isFinite(n) && n >= min ? Math.round(n) : fallback }
  Object.assign(next, {
    comfyDir: slash(result.comfyDir), comfyUrl: result.comfyUrl || prev.comfyUrl || 'http://127.0.0.1:8188',
    comfyPython: slash(result.python || prev.comfyPython || ''), comfyOutputDir: slash(output2), comfyTempDir: slash(temp),
    loraDir: slash(loraDir), dataDir: slash(dataDir), activeFile: slash(activeFile), lastResultFile: slash(lastResultFile), tagsFile: slash(tagsFile),
    model: result.model || prev.model || ANIMA_BASE_MODEL, clip: result.clip || prev.clip || ANIMA_CLIP_MODEL, vae: result.vae || prev.vae || ANIMA_VAE_MODEL,
    width: number(flags.width, prev.width, result.width || 832), height: number(flags.height, prev.height, result.height || 1216),
    mobileHost: String(flags.host ?? prev.mobileHost ?? '0.0.0.0'), mobilePort: number(flags.port, prev.mobilePort, 8787),
    mobileEnabled: flags['no-mobile'] ? false : prev.mobileEnabled !== false,
    autoStartComfy: flags['no-autostart'] ? false : prev.autoStartComfy !== false,
  })
  if (result.workflow?.path && !result.workflow.error) next.animaWorkflow = slash(result.workflow.path)
  if (prev.mobileToken && !next.mobileToken) next.mobileToken = prev.mobileToken
  if (prev.mobilePort === undefined && flags.port === undefined && prev.mobilePort) next.mobilePort = Number(prev.mobilePort)
  return next
}

/** Persist a merged plugin config atomically. The first original is never destroyed. */
export function savePluginConfig(file, config) {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  const backup = file + '.lu-backup'
  if (fs.existsSync(file) && !fs.existsSync(backup)) fs.copyFileSync(file, backup)
  atomicWrite(file, JSON.stringify(config, null, 2) + '\n')
  return { file, backup: fs.existsSync(backup) ? backup : null }
}

function findMainUnder(root, maxDepth = 4) {
  let best = null
  const queue = [{ dir: root, depth: 0 }]
  while (queue.length) {
    const { dir, depth } = queue.shift()
    if (best && depth >= best.depth) continue
    if (findMain(dir)) { best = { main: path.join(dir, 'main.py'), dir, depth }; continue }
    if (depth >= maxDepth) continue
    let entries = []
    try { entries = fs.readdirSync(dir, { withFileTypes: true }) } catch { continue }
    for (const e of entries) if (e.isDirectory() && !['.git', '__pycache__', '.venv', 'venv', 'models', 'output', 'temp', 'user'].includes(e.name)) queue.push({ dir: path.join(dir, e.name), depth: depth + 1 })
  }
  return best
}

export function managedPython(python, comfyDir) {
  const p = path.resolve(python), dir = path.resolve(comfyDir)
  // A portable distribution keeps its interpreter beside ComfyUI, not in the OS.
  if (path.dirname(dir) === path.dirname(path.dirname(p)) && path.basename(path.dirname(p)).toLowerCase() === 'python_embeded' && path.basename(p).toLowerCase() === 'python.exe') return true
  const rel = path.relative(dir, p)
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) return false
  const parts = rel.split(path.sep).map((s) => s.toLowerCase())
  // Only environments explicitly owned by this ComfyUI target are repairable.
  if (parts.length >= 2 && (parts[0] === '.venv' || parts[0] === 'venv')) return true
  return false
}

/** Verify requirements metadata and real torch import; repair only an isolated/owned runtime. */
export async function prepareRuntime({ comfyDir, flags = {}, env = process.env, home = os.homedir(), platform = process.platform, hardware = {}, logger = () => {}, spawnImpl = spawn } = {}) {
  const requirements = path.join(comfyDir, 'requirements.txt')
  if (!exists(requirements)) throw new ProvisionError('requirements-missing', `ComfyUI 缺少 requirements.txt：${requirements}`)
  const names = requirementNames(requirements)
  const candidates = pythonCandidates(comfyDir, flags, env, home)
  const checks = candidates.map((p) => ({ p, exists: exists(p) && Boolean(fileStat(p)?.isFile()) })).filter((x) => x.exists)
  let desired = null
  for (const { p } of checks) {
    const info = probePython(p, names)
    if (info.ok) return { python: p, info, status: 'existing', actions: [], requirements: names, spawnImpl }
    if (managedPython(p, comfyDir)) desired = p
  }
  let base = null
  if (!desired) {
    // A portable/venv interpreter that is present but unusable must not silently fall back to a global one.
    const expectedPortable = path.join(path.dirname(comfyDir), 'python_embeded', 'python.exe')
    if (exists(expectedPortable)) desired = expectedPortable
  }
  base = desired || systemPythons({ platform, env, home, flags })[0] || null
  if (!base) throw new ProvisionError('python-missing', '找不到可用于创建隔离环境的 Python 3.10+。Windows 可删除未完成的安装目录后重跑以恢复官方 portable；macOS/Linux 请先安装 git 与 python3（含 venv）。', { comfyDir })
  const actions = []
  if (!desired) {
    const plain = probePython(base, [])
    const version = String(plain.version || '')
    const m = /^(\d+)\.(\d+)/.exec(version)
    if (!m || Number(m[1]) < 3 || (Number(m[1]) === 3 && Number(m[2]) < 10)) throw new ProvisionError('python-too-old', `创建 ComfyUI 环境需要 Python 3.10+，检测到 ${version || '未知'}（${base}）。`, { python: base })
    const venvDir = path.join(comfyDir, '.venv')
    if (exists(venvDir)) throw new ProvisionError('venv-invalid', `已有 ${venvDir} 但其中没有可用解释器；未删除或覆盖已有目录。请检查该目录后重试。`, { venvDir })
    logger('venv-creating', { base, venvDir })
    await runCommand(base, ['-m', 'venv', venvDir], { env, logger, spawnImpl })
    actions.push('created .venv')
    desired = platform === 'win32' ? path.join(venvDir, 'Scripts', 'python.exe') : path.join(venvDir, 'bin', 'python')
    if (!exists(desired)) throw new ProvisionError('venv-create-failed', `venv 创建后找不到解释器：${desired}`)
  }
  let info = probePython(desired, names)
  if (!info.ok) {
    const missing = Array.isArray(info.missing) ? info.missing : []
    const torchBroken = info.missing?.includes('torch') || !info.torch
    const pipBase = ['-m', 'pip', 'install', '--disable-pip-version-check', '--no-input']
    if (torchBroken) {
      const torchArgs = [...pipBase, 'torch', 'torchvision', 'torchaudio']
      let index = flags['torch-index-url'] || env.LU_TORCH_INDEX_URL || ''
      if (!index && platform === 'linux' && hardware.nvidia) index = 'https://download.pytorch.org/whl/cu128'
      if (index) torchArgs.push('--index-url', /^https:\/\//.test(index) ? index : (() => { throw new ProvisionError('bad-torch-index', 'torch 安装源必须是 https URL。') })())
      if (!info.missing?.includes('torch') && info.torchError) torchArgs.push('--force-reinstall')
      logger('pip-torch', { python: desired, index: index || 'default' })
      await runCommand(desired, torchArgs, { env, logger, spawnImpl })
      actions.push('installed torch stack')
    }
    if (missing.some((n) => n.toLowerCase() !== 'torch') || torchBroken) {
      logger('pip-requirements', { python: desired, requirements })
      await runCommand(desired, [...pipBase, '-r', requirements], { env, logger, spawnImpl })
      actions.push('installed requirements.txt')
    }
    info = probePython(desired, names)
    if (!info.ok) throw new ProvisionError('dependencies-install-failed', `依赖补齐后仍无法使用：缺少 ${info.missing?.join(', ') || '(未知)'}；torch=${info.torch === true}${info.torchError ? `，${info.torchError}` : ''}`, { python: desired, missing: info.missing, torchError: info.torchError })
  }
  return { python: desired, info, status: 'repaired', actions, requirements: names, spawnImpl }
}

function portableChoice(hardware, flags) {
  const forced = flags.gpu
  if (forced) {
    const key = String(forced).toLowerCase()
    if (!PORTABLE_ASSETS[key]) throw new ProvisionError('bad-gpu', `--gpu 可选：${Object.keys(PORTABLE_ASSETS).join(', ')}`)
    if (hardware.platform !== 'win32') throw new ProvisionError('unsupported-os', '官方 portable 仅支持 Windows；此平台使用源码 + venv 安装。')
    if (key === 'nvidia-arm64' && hardware.arch !== 'arm64' || key !== 'nvidia-arm64' && hardware.arch !== 'x64') throw new ProvisionError('unsupported-arch', `显卡选项 ${key} 与 CPU 架构 ${hardware.arch} 不匹配。`)
    const a = PORTABLE_ASSETS[key]; return { ...a, key, url: COMFY_RELEASE.downloadBase + a.filename }
  }
  return portableAssetFor(hardware)
}

/**
 * Probe, repair and prepare. Expected environment blockers are returned as
 * {ok:false,error:{code,message,...}} (not thrown); unexpected I/O errors also become structured failures.
 */
export async function provisionComfy(options = {}) {
  const {
    flags = {}, env = process.env, home = os.homedir(), platform = process.platform, arch = process.arch,
    fetchImpl = fetch, logger = () => {}, previousConfig = {}, checkOnly = false, noStart = false,
    startupTimeoutMs = 180000, pollMs = 1000, models = ANIMA_MODELS, release = COMFY_RELEASE,
    spawnImpl = spawn, hardwareProbe = null, dryRun = false, signal,
  } = options
  const dshHome = resolveDshHome(flags, env, home)
  const stateFile = stateFileFor(dshHome), cacheDir = cacheDirFor(dshHome)
  const state = readState(stateFile)
  const hardware = { ...detectHardware({ platform, arch, probe: hardwareProbe }), platform, arch }
  let comfyDir = null, portableRoot = null
  const result = {
    ok: false, status: 'unchecked', setupVersion: SETUP_VERSION, platform, arch, dshHome, stateFile, cacheDir,
    actions: [], warnings: [], repairs: [], models: [], downloads: [], hardware: { platform, arch, adapter: hardware.adapter, nvidia: hardware.nvidia, amd: hardware.amd, intel: hardware.intel },
    releases: { comfyui: release.tag, animaRevision: ANIMA_REVISION, sevenZip: SEVEN_ZIP.version }, license: ANIMA_LICENSE_NOTE,
  }
  const log = (type, data = {}) => { try { logger(type, data) } catch {} }
  let lock = null
  const readOnly = checkOnly || dryRun
  if (dryRun) { result.dryRun = true; result.readOnly = true }
  try {
    if (!readOnly) { lock = new SetupLock(dshHome); lock.acquire() }
    const disc = discoverComfy({ flags, env, home, state, previous: previousConfig, platform })
    log('discovery', disc)
    result.discovery = { source: disc.source }
    let needsInstall = false
    if (disc.exists) { comfyDir = disc.comfyDir; portableRoot = state.portableRoot && findMain(path.join(state.portableRoot, 'ComfyUI')) ? state.portableRoot : null }
    else if (disc.source === 'explicit-missing') {
      throw new ProvisionError('explicit-comfy-missing', `指定的 ComfyUI 目录不存在或缺少 main.py：${disc.comfyDir}。未改为安装到其他位置。`, { comfyDir: disc.comfyDir })
    } else needsInstall = true

    if (needsInstall) {
      const planned = flags['comfy-dir'] ? path.resolve(flags['comfy-dir']) : null
      if (planned) throw new ProvisionError('explicit-comfy-missing', `指定的 ComfyUI 目录不存在或缺少 main.py：${planned}。请去掉 --comfy-dir 让安装器自动准备，或将该目录修复为完整 ComfyUI。`, { comfyDir: planned })
      if (readOnly) {
        result.status = checkOnly ? 'absent' : 'planned'; result.actions.push('需要下载并安装 ComfyUI'); result.comfyDir = state.portableRoot ? (platform === 'win32' ? path.join(state.portableRoot, 'ComfyUI') : state.comfyDir || null) : null
        return result
      }
      let root, payloadAsset = null
      if (platform === 'win32') {
        payloadAsset = portableChoice(hardware, flags)
        if (!payloadAsset) throw new ProvisionError('unsupported-hardware', `无法从显卡探测结果选择官方 portable（${hardware.adapter.join(' / ') || '未检测到受支持的 NVIDIA/AMD/Intel 显卡'}）。可安装驱动后重试，或显式传 --gpu nvidia|amd|intel|nvidia-arm64。`, { hardware: result.hardware })
        if (flags['install-dir'] || env.LU_COMFY_INSTALL_DIR) root = path.resolve(flags['install-dir'] || env.LU_COMFY_INSTALL_DIR)
        else if (state.portableRoot) root = path.resolve(state.portableRoot)
        else {
          const choice = chooseInstallRoot({ platform, arch, hardware, env, home, flags, release })
          if (!choice.root) throw new ProvisionError(choice.source === 'insufficient-space' ? 'insufficient-space' : 'unsupported-hardware', `没有找到足够空间的磁盘（预计需要 ${((choice.need || 0) / 1024 ** 3).toFixed(1)} GiB）；未开始下载。`, { need: choice.need })
          root = choice.root
        }
        if (flags['comfy-portable-asset']) {
          const local = path.resolve(flags['comfy-portable-asset'])
          if (!exists(local)) throw new ProvisionError('portable-asset-missing', `找不到 --comfy-portable-asset 指定的文件：${local}`)
          const size = fileStat(local).size
          const sha = String(flags['comfy-portable-sha256'] || '')
          if (!/^[a-f0-9]{64}$/i.test(sha)) throw new ProvisionError('portable-sha-required', '使用本地归档覆盖时必须同时给 --comfy-portable-sha256 <64位SHA-256>；不接受未校验归档。')
          payloadAsset = { key: 'local', filename: path.basename(local), bytes: size, sha256: sha.toLowerCase(), url: null, local }
        }
      } else {
        root = path.resolve(flags['install-dir'] || env.LU_COMFY_INSTALL_DIR || path.join(home, 'AI', 'LuComfy', 'ComfyUI'))
        const need = MODEL_TOTAL_BYTES + 2 * 1024 ** 3
        if (freeBytes(exists(path.dirname(root)) ? path.dirname(root) : home) < need) throw new ProvisionError('insufficient-space', `安装盘空间不足：至少需要 ${(need / 1024 ** 3).toFixed(1)} GiB 用于模型和源码环境。`)
      }
      portableRoot = root
      result.portableRoot = root
      result.asset = payloadAsset
      const expectedComfy = platform === 'win32' ? path.join(root, 'ComfyUI') : root
      result.plannedComfyDir = expectedComfy
      // Persist the chosen target before any large transfer, so a retry never switches drives.
      if (!state.portableRoot || path.resolve(state.portableRoot) !== root || state.asset !== payloadAsset?.filename) {
        atomicWrite(stateFile, JSON.stringify({ version: SETUP_VERSION, portableRoot: root, plannedComfyDir: expectedComfy, asset: payloadAsset?.filename || null, sha256: payloadAsset?.sha256 || null, startedAt: new Date().toISOString() }, null, 2) + '\n')
      }
      if (platform !== 'win32' || exists(root)) {
        const git = spawnSync('git', ['--version'], { encoding: 'utf8', windowsHide: true, timeout: 8000 })
        if (git.status !== 0) throw new ProvisionError('git-missing', `源码安装需要 git，但无法运行 git。${platform === 'win32' ? '可改用受支持的显卡让安装器使用官方 portable。' : '请先安装 git 后重试。'}`)
      }
      const parent = path.dirname(root)
      fs.mkdirSync(parent, { recursive: true })
      if (exists(root)) {
        const stale = findMainUnder(root)
        if (!stale) throw new ProvisionError('install-target-conflict', `安装目标已存在但不是可识别的 ComfyUI：${root}。未覆盖、未删除该目录；请换 --install-dir。`, { root })
        comfyDir = path.resolve(root, path.relative(root, stale.dir)); portableRoot = root
        result.actions.push('复用目标目录中已有的 ComfyUI 源码树')
      } else {
        const estimate = platform === 'win32' ? Math.ceil(payloadAsset.bytes * 2.5 + MODEL_TOTAL_BYTES + 1024 ** 3) : MODEL_TOTAL_BYTES + 2 * 1024 ** 3
        if (freeBytes(parent) < estimate) throw new ProvisionError('insufficient-space', `目标盘剩余空间不足以完成下载和解压（估算 ${(estimate / 1024 ** 3).toFixed(1)} GiB）。`, { root, need: estimate, free: freeBytes(parent) })
        let staging
        if (platform === 'win32') {
          result.downloads.push({ kind: 'comfyui-portable', ...payloadAsset })
          let archive
          if (payloadAsset.local) archive = payloadAsset.local
          else {
            fs.mkdirSync(cacheDir, { recursive: true })
            archive = path.join(cacheDir, payloadAsset.filename)
            const dl = await resumableDownload({ url: payloadAsset.url, target: archive, expectedBytes: payloadAsset.bytes, expectedSha256: payloadAsset.sha256, label: payloadAsset.filename, fetchImpl, logger: log, signal, owned: true, idleTimeoutMs: Number(flags['idle-timeout'] || 90000) })
            result.downloads[result.downloads.length - 1].status = dl.status
          }
          const exe = await ensureSevenZip({ cacheDir, spec: SEVEN_ZIP, fetchImpl, logger: log })
          result.releases.sevenZipSha256 = SEVEN_ZIP.sha256
          // Extraction needs space for unpacked files while the archive is still present.
          if (freeBytes(parent) < Math.ceil(payloadAsset.bytes * 2.5 + 512 * 1024 ** 2)) throw new ProvisionError('insufficient-space', '下载完成，但解压所需空间不足；归档保留，可在释放空间后重跑续传。', { root })
          staging = path.join(parent, `.${path.basename(root)}.lu-staging`)
          log('extracting', { archive, staging })
          let extractOut = ''
          try { extractOut = await runCommand(exe, ['x', archive, `-o${staging}`, '-y', '-bsp0'], { logger: log, timeoutMs: 45 * 60 * 1000 }) } catch (error) {
            if (error.code === 'command-failed' && /退出码 2/.test(error.message) && exists(path.join(staging, 'ComfyUI', 'main.py'))) { /* warnings can produce exit 2 with a complete tree */ } else throw new ProvisionError('extract-failed', `解压官方 portable 失败：${error.message}`, { staging, archive })
          }
          let entries = []
          try { entries = fs.readdirSync(staging, { withFileTypes: true }).filter((e) => !e.name.startsWith('.')) } catch { throw new ProvisionError('extract-failed', `解压后找不到 staging 目录：${staging}`) }
          // Collapse a single top-level wrapper folder (the usual portable layout).
          const payloadRoot = entries.length === 1 && entries[0].isDirectory() ? path.join(staging, entries[0].name) : staging
          const foundMain = findMainUnder(payloadRoot)
          if (!foundMain) throw new ProvisionError('extract-invalid', `官方归档解压后未找到 main.py：${staging}。保留 staging 以便诊断。`, { staging })
          const relComfy = path.relative(payloadRoot, foundMain.dir)
          try { fs.renameSync(payloadRoot, root) } catch (error) { throw new ProvisionError('install-publish-failed', `无法将解压结果移动到 ${root}：${error.message}。未覆盖已有目录。`, { root, staging }) }
          if (payloadRoot !== staging) { try { fs.rmSync(staging, { recursive: true, force: true }) } catch {} }
          comfyDir = path.resolve(root, relComfy)
          result.actions.push(`已安装官方 ComfyUI ${release.tag} portable`)
          log('installed', { root, comfyDir })
          try { fs.unlinkSync(archive) } catch {}
        } else {
          if (freeBytes(parent) < MODEL_TOTAL_BYTES + 1024 ** 3) throw new ProvisionError('insufficient-space', '下载模型前磁盘空间不足。', { root })
          const url = `https://github.com/${release.repository}.git`
          staging = path.join(parent, `.${path.basename(root)}.lu-staging-git`)
          try { fs.rmSync(staging, { recursive: true, force: true }) } catch {}
          result.downloads.push({ kind: 'comfyui-source', repository: release.repository, tag: release.tag, commit: release.commit, url })
          await runCommand('git', ['clone', '--depth', '1', '--branch', release.tag, url, staging], { env, logger: log })
          const head = spawnSync('git', ['-C', staging, 'rev-parse', 'HEAD'], { encoding: 'utf8', timeout: 15000 })
          if (head.status !== 0 || String(head.stdout).trim() !== release.commit) throw new ProvisionError('git-revision-mismatch', `上游 ${release.tag} 的提交与固定值不一致（实际 ${String(head.stdout || head.stderr).trim()}，预期 ${release.commit}）；未安装。`)
          if (!findMain(staging)) throw new ProvisionError('clone-invalid', '源码克隆完成但没有 main.py。')
          try { fs.renameSync(staging, root) } catch (error) { throw new ProvisionError('install-publish-failed', `无法发布克隆结果到 ${root}：${error.message}`, { root }) }
          comfyDir = root; result.downloads[result.downloads.length - 1].status = 'cloned-verified'
          result.actions.push(`已克隆 ComfyUI ${release.tag}`)
        }
      }
      result.portableRoot = portableRoot
      state.portableRoot = portableRoot; state.comfyDir = comfyDir; state.asset = payloadAsset?.filename || null; state.sha256 = payloadAsset?.sha256 || null; state.installedAt = new Date().toISOString(); state.version = SETUP_VERSION
      atomicWrite(stateFile, JSON.stringify(state, null, 2) + '\n')
    }

    result.comfyDir = comfyDir
    if (!findMain(comfyDir)) throw new ProvisionError('comfy-missing', `不是有效的 ComfyUI 目录（缺 main.py）：${comfyDir}`)
    log('static-check', { comfyDir })
    result.model = flags.model || previousConfig.model || models[0].filename
    result.clip = flags.clip || previousConfig.clip || models[1].filename
    result.vae = flags.vae || previousConfig.vae || models[2].filename
    const expectedNames = [result.model, result.clip, result.vae]
    // Static models first: if already verified, a check performs no writes and no network.
    for (let i = 0; i < models.length; i += 1) {
      const m = models[i]
      const desiredName = expectedNames[i] || m.filename
      const dir = path.join(comfyDir, 'models', m.folder)
      const target = path.join(dir, desiredName)
      const canonicalTarget = desiredName === m.filename
      const entry = { id: m.id, filename: desiredName, path: target, expectedBytes: m.bytes, expectedSha256: m.sha256 }
      result.models.push(entry)
      const st = fileStat(target)
      if (!canonicalTarget) {
        if (st?.isFile() && st.size > 0) { entry.status = 'custom-existing-unverified'; entry.actualBytes = st.size; result.warnings.push(`自定义 ${m.id} 文件 ${desiredName} 存在，但不在固定 Anima 清单中；未下载、未校验内容，运行时会按服务 /object_info 验证。`); continue }
        throw new ProvisionError('custom-model-missing', `配置的 ${m.id} 模型不存在或为空文件：${target}。可去掉自定义文件名让安装器准备官方 Anima base，或先将模型放到该路径。`, { target, id: m.id })
      }
      if (readOnly) {
        if (!st?.isFile()) { entry.status = 'missing'; result.ok = false; continue }
        if (st.size !== m.bytes) { entry.status = 'conflict-size'; entry.actualBytes = st.size; result.ok = false; continue }
        entry.actualBytes = st.size
        // Hash on every --check is deliberate: a size-identical corrupt file is not ready.
        entry.actualSha256 = await sha256File(target)
        entry.status = entry.actualSha256 === m.sha256 ? 'existing-verified' : 'conflict-hash'
        continue
      }
      if (st) {
        if (!st.isFile()) throw new ProvisionError('model-target-conflict', `模型目标不是普通文件：${target}；未覆盖。`, { target })
        if (st.size === 0) throw new ProvisionError('model-target-conflict', `模型目标已被零字节占位文件占用：${target}。为保护用户数据未覆盖；请手动移走该占位文件后重跑。`, { target })
        if (st.size !== m.bytes) throw new ProvisionError('model-target-conflict', `模型目标已有不同大小的文件：${target}（${st.size} 字节，预期 ${m.bytes}）。未覆盖；如确认是损坏的旧副本，请先自行备份并移走。`, { target, actualBytes: st.size, expectedBytes: m.bytes })
        const actual = await sha256File(target)
        if (actual !== m.sha256) throw new ProvisionError('model-target-conflict', `模型目标已有文件但 SHA-256 不符：${target}。未覆盖、未删除；请先备份并移走损坏副本。`, { target, actualSha256: actual, expectedSha256: m.sha256 })
        entry.actualBytes = st.size; entry.actualSha256 = actual; entry.status = 'existing-verified'
        continue
      }
      // Only our own .part is resumed; publish never overwrites. Space is checked for all remaining canonical models.
      const remaining = models.slice(i).filter((x) => !exists(path.join(comfyDir, 'models', x.folder, x.filename))).reduce((n, x) => n + x.bytes, 0)
      if (freeBytes(dir) < remaining + 256 * 1024 ** 2) throw new ProvisionError('insufficient-space', `下载模型所需空间不足：还需约 ${(remaining / 1024 ** 3).toFixed(2)} GiB（含 256 MiB 余量）。已完成的文件会保留。`, { target, remaining })
      entry.status = 'downloading'
      const url = modelUrl(m, env.LU_HF_ENDPOINT || 'https://hf-mirror.com')
      const dl = await resumableDownload({ url, target, expectedBytes: m.bytes, expectedSha256: m.sha256, label: m.filename, fetchImpl, logger: log, signal, idleTimeoutMs: Number(flags['idle-timeout'] || 90000), onProgress: (p) => { entry.downloadedBytes = p.offset; log('model-progress', p) } })
      Object.assign(entry, { status: dl.status, actualBytes: m.bytes, actualSha256: m.sha256 })
      result.downloads.push({ kind: 'anima-model', id: m.id, filename: m.filename, url, bytes: m.bytes, sha256: m.sha256, status: dl.status })
      result.actions.push(`${m.filename} 已校验（${dl.status === 'existing-verified' ? '已有文件复用' : '下载完成'}）`)
      log('model-verified', { id: m.id, path: target, sha256: m.sha256 })
    }
    if (readOnly) {
      const runtime = pythonCandidates(comfyDir, flags, env, home).find((p) => exists(p)) || null
      result.python = runtime
      if (!runtime) { result.status = 'incomplete'; return result }
      const reqFile = path.join(comfyDir, 'requirements.txt')
      if (!exists(reqFile)) { result.status = 'incomplete'; return result }
      const probe = probePython(runtime, requirementNames(reqFile))
      result.dependencies = probe
      if (!result.models.every((m) => ['existing-verified', 'custom-existing-unverified'].includes(m.status)) || !probe.ok) { result.status = 'incomplete'; return result }
      // --check is strictly read-only: it never deploys a workflow or starts a process.
      result.runtime = { python: runtime, dependencies: probe }
      result.comfyUrl = flags['comfy-url'] || env.LU_COMFY_URL || env.COMFYUI_URL || previousConfig.comfyUrl || 'http://127.0.0.1:8188'
      const live = await inspectService(result.comfyUrl, { model: result.model, clip: result.clip, vae: result.vae, fetchImpl })
      result.service = live
      if (live.state === 'up' && live.compatible) { result.ok = true; result.status = 'ready'; result.checkedAt = new Date().toISOString() }
      else { result.status = live.state === 'up' ? 'service-incompatible' : 'incomplete'; result.error = { code: live.state === 'up' ? 'service-incompatible' : 'service-unverified', message: live.state === 'up' ? `服务不兼容：${(live.problems || []).join('；')}` : `静态依赖已具备，但未验证到兼容的运行中服务（${live.state}）。运行 setup 可自动启动。` } }
      if (dryRun) result.actions.push('只读预演：未下载、未修改运行时、未部署工作流、未启动服务。')
      return result
    }

    // Runtime: probe metadata + torch import; install missing packages only into an isolated venv/portable.
    result.status = 'repairing-runtime'
    const rt = await prepareRuntime({ comfyDir, flags, env, home, platform, hardware, logger: log })
    result.python = rt.python; result.dependencies = rt.info
    if (rt.status === 'repaired') { result.repairs.push(...rt.actions); result.actions.push(...rt.actions) }
    if (portableRoot && exists(path.join(portableRoot, 'python_embeded', 'python.exe')) && path.resolve(rt.python) !== path.resolve(path.join(portableRoot, 'python_embeded', 'python.exe'))) result.warnings.push(`目标目录含嵌入式 Python，但当前使用 ${rt.python}；请在配置中核对 comfyPython。`)
    log('runtime-ready', { python: rt.python, torchVersion: rt.info.torchVersion, cudaAvailable: rt.info.cudaAvailable })

    // Deploy before service inspection so a fresh instance sees the exact files the panel will submit.
    result.status = 'deploying-workflow'
    try {
      result.workflow = deployAnimaWorkflow({ comfyDir, model: result.model, clip: result.clip, vae: result.vae, width: Number(flags.width) || 832, height: Number(flags.height) || 1216, logger: log })
      if (result.workflow.status === 'created') result.actions.push(`已部署工作流 ${result.workflow.path}`)
    } catch (error) {
      result.workflow = { error: { code: error.code || 'workflow-failed', message: error.message } }
      throw error
    }
    result.workflow.bundled = { api: 'workflows/anima-base.api.json', ui: 'workflows/anima-base.ui.json' }

    const urls = [flags['comfy-url'], env.LU_COMFY_URL, env.COMFYUI_URL, previousConfig.comfyUrl, 'http://127.0.0.1:8188'].filter(Boolean).map((u) => String(u).replace(/\/+$/u, ''))
    let svc
    result.status = 'starting-service'
    if (dryRun) {
      svc = await inspectService(urls[0], { model: result.model, clip: result.clip, vae: result.vae, fetchImpl })
      result.service = svc; result.comfyUrl = urls[0]
      result.ok = false; result.status = svc.state === 'up' && svc.compatible ? 'ready' : 'not-started-dry-run'
      result.error = result.ok ? undefined : { code: 'service-not-running', message: '未启动服务（--dry-run）。' }
    } else {
      try { svc = await ensureService({ candidates: urls, model: result.model, clip: result.clip, vae: result.vae, comfyDir, python: rt.python, fetchImpl, logger: log, startupTimeoutMs, pollMs, start: !noStart }) } catch (error) {
        if (error instanceof ProvisionError) {
          result.comfyUrl = urls[0]
          // A failed start on a fallback port should not be written as if it were serving.
          const m = /http:\/\/[^\s]+/.exec(error.message || ''); if (m) result.comfyUrl = m[0].replace(/[；。),]+$/u, '')
          result.error = { code: error.code, message: error.message, ...error.details }; result.status = 'service-failed'
          log('provision-error', result.error)
          return result
        }
        throw error
      }
      result.service = svc; result.comfyUrl = svc.url
      result.ok = svc.checked === true || (noStart && svc.state === 'up' && svc.compatible)
      if (result.ok) { result.status = 'ready'; result.checkedAt = new Date().toISOString() }
      else {
        result.status = 'service-unverified'
        result.error = { code: 'service-not-running', message: noStart ? `已跳过启动；当前 ${result.comfyUrl} 上没有验证到兼容服务。需要启动 ComfyUI。` : `服务未通过验证：${svc.state || 'unknown'}` }
      }
    }
    if (result.ok) {
      state.comfyDir = comfyDir; state.comfyUrl = result.comfyUrl; state.python = rt.python; state.verifiedAt = new Date().toISOString(); state.version = SETUP_VERSION
      atomicWrite(stateFile, JSON.stringify(state, null, 2) + '\n')
      result.actions.push(svc.started ? `已启动并验证 ComfyUI：${result.comfyUrl}` : `已验证已有 ComfyUI：${result.comfyUrl}`)
    }
    return result
  } catch (error) {
    if (error instanceof ProvisionError) {
      result.error = { code: error.code, message: error.message, ...error.details }
      result.status = result.status === 'unchecked' ? 'blocked' : result.status
    } else {
      result.error = { code: 'unexpected', message: String(error?.message || error) }
      result.status = 'error'
    }
    if (!result.comfyDir) result.comfyDir = state.plannedComfyDir || state.comfyDir || null
    log('provision-error', result.error)
    return result
  } finally {
    if (lock) lock.release()
  }
}
