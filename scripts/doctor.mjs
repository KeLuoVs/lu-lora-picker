#!/usr/bin/env node
/**
 * 鹿Lu 安装自检 / doctor.
 *
 *   node scripts/doctor.mjs
 *
 * Prints one line per check (OK / WARN / FAIL) so problems on a new machine are visible
 * without opening DSH. Exit code 0 when every hard requirement passes.
 */
import fs from 'node:fs'
import net from 'node:net'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const problems = []
function ok(msg) { console.log('  [OK]   ' + msg) }
function warn(msg) { console.log('  [WARN] ' + msg) }
function fail(msg) { console.log('  [FAIL] ' + msg); problems.push(msg) }
const exists = (p) => { try { return fs.existsSync(p) } catch { return false } }

console.log('鹿Lu doctor — ' + os.platform() + ' / Node ' + process.version)

let config = null
try {
  const mod = await import(new URL('../lib/config.js', import.meta.url).href)
  config = mod.getConfig()
} catch (error) {
  fail('无法读取配置：' + (error && error.message || error))
}
if (config) {
  console.log('配置')
  if (config.configFile) ok('配置文件 ' + config.configFile)
  else warn('没有 lu_config.json，使用自动探测/默认值')
  if (config.configError) fail('配置解析错误：' + config.configError)
  if (exists(path.join(config.comfyDir, 'main.py'))) ok('ComfyUI 目录 ' + config.comfyDir)
  else fail('ComfyUI 目录缺少 main.py：' + config.comfyDir + '（在 lu_config.json 设置 comfyDir，或重新运行安装脚本加 --comfy-dir）')
  if (exists(config.comfyPython)) ok('Python ' + config.comfyPython)
  else warn('找不到 Python：' + config.comfyPython + '（自动启动 ComfyUI 会失败；手动启动 ComfyUI 后仍可使用）')
  for (const [label, dir, file] of [['UNET', 'diffusion_models', config.model], ['CLIP', 'text_encoders', config.clip], ['VAE', 'vae', config.vae]]) {
    if (exists(path.join(config.comfyDir, 'models', dir, file))) ok(label + ' 模型存在：' + file)
    else fail(label + ' 模型缺失：' + path.join(config.comfyDir, 'models', dir, file))
  }
  if (exists(config.loraDir)) ok('LoRA 目录 ' + config.loraDir)
  else warn('LoRA 目录不存在（尚无模型）：' + config.loraDir)
  if (exists(config.dataDir)) ok('数据目录 ' + config.dataDir)
  else warn('数据目录尚未创建（首次写入时自动创建）：' + config.dataDir)
}

if (config) {
  console.log('ComfyUI 服务')
  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 2500)
    const response = await fetch(config.comfyUrl + '/system_stats', { signal: controller.signal })
    clearTimeout(timer)
    if (response.ok) ok('可连接 ' + config.comfyUrl + '（若当前没开，生成时会在支持的系统上尝试自动启动）')
    else warn('ComfyUI 返回 HTTP ' + response.status + '：' + config.comfyUrl)
  } catch {
    warn('当前连接不上 ' + config.comfyUrl + '（ComfyUI 未运行；生成时会尝试自动启动）')
  }
}

if (config) {
  console.log('LoRA 与元数据')
  try {
    const { LoraStore } = await import(new URL('../lib/store.js', import.meta.url).href)
    const store = new LoraStore({ loraDir: config.loraDir, dataDir: config.dataDir, activeFile: config.activeFile })
    const inventory = await store.inventory()
    const withMeta = inventory.items.filter((item) => item.metadataFound).length
    ok('发现 ' + inventory.total + ' 个 LoRA，其中 ' + withMeta + ' 个有标题/触发词元数据（内置包/SHA-256/模型头部自动解析或本地 lora_info.json）')
    if (inventory.total > 0 && withMeta === 0) warn('所有 LoRA 都缺少元数据；可在 dataDir/lora_info.json 手动补充')
  } catch (error) {
    warn('LoRA 扫描失败：' + (error && error.message || error))
  }
}

if (config) {
  console.log('角色库')
  try {
    const candidates = [path.join(config.dataDir, 'characters', 'catalog.json'), path.join(ROOT, 'data', 'characters', 'catalog.json')]
    const hit = candidates.find((p) => exists(p))
    if (hit) {
      const size = exists(path.join(ROOT, 'data', 'characters', 'thumbs')) ? fs.readdirSync(path.join(ROOT, 'data', 'characters', 'thumbs')).length : 0
      ok('角色目录可用：' + hit + '（内置缩略图 ' + size + ' 张）')
    } else warn('没有角色目录（角色库功能不可用，其余功能不受影响）')
  } catch (error) {
    warn('角色库检查失败：' + (error && error.message || error))
  }
}

if (config) {
  console.log('手机端端口')
  const port = Number(config.mobilePort) || 8787
  await new Promise((resolve) => {
    const tester = net.createServer()
    tester.once('error', (error) => {
      if (error && error.code === 'EADDRINUSE') ok('端口 ' + port + ' 已被占用，插件会自动改用 ' + (port + 1) + '…' + (port + 10) + ' 或系统分配的空闲端口')
      else warn('无法测试端口 ' + port + '：' + (error && error.message || error))
      resolve()
    })
    tester.once('listening', () => { tester.close(() => { ok('端口 ' + port + ' 空闲，可用') ; resolve() }) })
    tester.listen(port, config.mobileHost)
  })
}

console.log('DSH 注册')
const dshHome = process.env.DSH_HOME || path.join(os.homedir(), '.dsh')
const manifestPath = path.join(dshHome, 'profiles', 'desktop', 'package.json')
try {
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8').replace(/^\uFEFF/, ''))
  const dep = manifest.dependencies && manifest.dependencies['dsh-lu-lora-picker']
  const bundled = Array.isArray(manifest.dsh?.profile?.bundles) && manifest.dsh.profile.bundles.includes('dsh-lu-lora-picker')
  if (dep && bundled) ok('已注册到 ' + manifestPath)
  else warn('桌面 profile 尚未注册 dsh-lu-lora-picker（运行 node scripts/install.mjs，或确认是否用 --no-register 安装）')
} catch {
  warn('找不到桌面 profile：' + manifestPath + '（先启动一次 DeepSeek Harness 再运行安装脚本）')
}

console.log('')
if (problems.length > 0) {
  console.log('结果：' + problems.length + ' 项需要处理。')
  process.exitCode = 1
} else {
  console.log('结果：所有硬性检查通过。')
}
