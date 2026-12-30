#!/usr/bin/env node
/**
 * LuLu (鹿Lu) one-command installer for DeepSeek Harness.
 *
 *   node scripts/install.mjs [--comfy-dir E:/AI/ComfyUI] [--profile desktop] ...
 *
 * What it does:
 *   1. copies this package to a stable folder under the DSH home
 *   2. locates ComfyUI / its Python / LoRA folder and writes lu_config.json
 *   3. copies the bundled bilingual tag library into the data folder
 *   4. installs the bundle into the DSH profile with `dsh plugin add link:<folder>`
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'
import { provisionComfy, mergePluginConfig, savePluginConfig, SETUP_VERSION } from '../lib/comfy-provision.js'

const SOURCE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const PACKAGE_NAME = 'dsh-lu-lora-picker'
const args = process.argv.slice(2)
const flags = {}
for (let i = 0; i < args.length; i += 1) {
  const a = args[i]
  if (!a.startsWith('--')) continue
  const key = a.slice(2)
if (['no-register', 'help', 'no-mobile', 'no-autostart', 'no-provision', 'dry-run', 'no-write-config'].includes(key)) { flags[key] = true; continue }
  const value = args[i + 1]
  if (value === undefined || value.startsWith('--')) { flags[key] = true; continue }
  flags[key] = value
  i += 1
}
if (flags.help) {
  console.log('Usage: node scripts/install.mjs [--comfy-dir PATH] [--python PATH] [--lora-dir PATH] [--data-dir PATH] [--dsh-home PATH] [--profile desktop] [--target PATH] [--port 8787] [--model FILE --clip FILE --vae FILE] [--no-mobile] [--no-autostart] [--no-register] [--no-provision] [--dry-run] [--no-write-config]')
  console.log('  v1.7: without --no-provision the installer can prepare ComfyUI (portable/source + verified Anima models), repair only its own isolated Python environment, deploy the canonical workflow and verify the service.')
  console.log('  --dry-run = read-only plan (no download, no pip, no workflow/config writes). --no-provision = legacy config-only install using an existing ComfyUI.')
  process.exit(0)
}

const say = (msg) => console.log(`[鹿Lu installer] ${msg}`)
const exists = (p) => { try { return fs.existsSync(p) } catch { return false } }
const slash = (p) => p.replaceAll('\\', '/')
const home = os.homedir()
const dshHome = path.resolve(flags['dsh-home'] || process.env.DSH_HOME || path.join(home, '.dsh'))
const profile = String(flags.profile || process.env.DSH_PROFILE || 'desktop')
const target = path.resolve(flags.target || path.join(dshHome, 'plugins', PACKAGE_NAME))

function ps(command) {
  if (process.platform !== 'win32') return ''
  try {
    return String(spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', command], { encoding: 'utf8', timeout: 15000, windowsHide: true }).stdout || '').trim()
  } catch { return '' }
}

function sh(command) {
  if (process.platform === 'win32') return ''
  try {
    return String(spawnSync('sh', ['-c', command], { encoding: 'utf8', timeout: 15000 }).stdout || '').trim()
  } catch { return '' }
}

function findComfy() {
  const candidates = []
  if (flags['comfy-dir']) candidates.push(flags['comfy-dir'])
  if (process.env.LU_COMFY_DIR) candidates.push(process.env.LU_COMFY_DIR)
  if (process.env.COMFYUI_DIR) candidates.push(process.env.COMFYUI_DIR)
  // A running ComfyUI tells us exactly where it lives.
  if (process.platform === 'win32') {
    const running = ps("Get-CimInstance Win32_Process -Filter \"Name='python.exe' OR Name='pythonw.exe'\" | Where-Object { $_.CommandLine -match 'main\\.py' } | Select-Object -First 1 -ExpandProperty ExecutablePath")
    if (running && exists(running)) {
      const dir = path.dirname(running)
      candidates.push(path.resolve(dir, '..', '..'), path.dirname(dir))
    }
  } else {
    // macOS / Linux: ask ps for the command line of a running ComfyUI and read the script path.
    const line = sh("ps -axo command= | grep -E 'main\\.py' | grep -v grep | head -n 3").split('\n').map((s) => s.trim()).filter(Boolean)[0] || ''
    const match = /(?:^|\s)(\S*main\.py)(?:\s|$)/.exec(line)
    if (match && match[1] && match[1].startsWith('/')) candidates.push(path.dirname(match[1]))
  }
  const homeDirs = ['ComfyUI', 'comfy/ComfyUI', 'Documents/ComfyUI', 'AI/ComfyUI', 'StableDiffusion/ComfyUI', 'AppData/Local/Programs/ComfyUI', 'ComfyUI_windows_portable/ComfyUI']
  for (const rel of homeDirs) candidates.push(path.join(home, rel))
  if (process.platform === 'win32') {
    const drives = []
    for (let c = 67; c <= 90; c += 1) drives.push(String.fromCharCode(c) + ':/')
    for (const d of ['E:/', 'D:/', 'C:/', 'F:/', 'G:/']) if (!drives.includes(d)) drives.push(d)
    for (const d of drives) {
      for (const rel of ['ComfyUI', 'AI/ComfyUI', 'AI/ComfyUI_windows_portable/ComfyUI', 'StableDiffusion/ComfyUI', 'Tools/ComfyUI', 'Apps/ComfyUI', 'ComfyUI_windows_portable/ComfyUI']) candidates.push(d + rel)
    }
  } else {
    for (const rel of ['Applications/ComfyUI.app/Contents/Resources/ComfyUI', 'Applications/ComfyUI.app/Contents/Resources/ComfyUI/ComfyUI', 'ComfyUI_windows_portable/ComfyUI']) candidates.push(path.join(home, rel))
    for (const rel of ['/opt/ComfyUI', '/usr/local/ComfyUI', '/opt/ComfyUI/ComfyUI', '/Applications/ComfyUI.app/Contents/Resources/ComfyUI']) candidates.push(rel)
  }
  for (const c of candidates) {
    if (!c) continue
    try {
      if (fs.statSync(path.join(c, 'main.py')).isFile()) return path.resolve(c)
    } catch {}
  }
  return null
}

function findPython(comfyDir) {
  const candidates = [
    flags.python, process.env.LU_COMFY_PYTHON, process.env.COMFYUI_PYTHON,
    path.join(comfyDir, '.venv', 'Scripts', 'python.exe'),
    path.join(comfyDir, 'venv', 'Scripts', 'python.exe'),
    path.join(comfyDir, '.venv', 'bin', 'python'),
    path.join(comfyDir, 'venv', 'bin', 'python'),
  ].filter(Boolean)
  for (const c of candidates) if (exists(c)) return path.resolve(c)
  const which = spawnSync(process.platform === 'win32' ? 'where.exe' : 'which', [process.platform === 'win32' ? 'python' : 'python3'], { encoding: 'utf8' })
  const first = String(which.stdout || '').split(/\r?\n/).map((s) => s.trim()).filter(Boolean).find((p) => exists(p))
  if (!first && process.platform !== 'win32') {
    const which2 = spawnSync('sh', ['-c', 'command -v python || true'], { encoding: 'utf8' })
    const alt = String(which2.stdout || '').trim()
    if (alt && exists(alt)) return path.resolve(alt)
  }
  return first ? path.resolve(first) : candidates[0]
}

function listModels(dir, re) {
  try { return fs.readdirSync(dir).filter((n) => n.toLowerCase().endsWith('.safetensors') && re.test(n)).sort() } catch { return [] }
}

function findDshCli() {
  const candidates = []
  if (flags['dsh-cli']) candidates.push(path.resolve(flags['dsh-cli']))
  if (process.env.DSH_CLI) candidates.push(path.resolve(process.env.DSH_CLI))
  const roots = []
  const exe = ps("Get-CimInstance Win32_Process -Filter \"Name='DeepSeek Harness.exe'\" | Select-Object -First 1 -ExpandProperty ExecutablePath")
  if (exe) roots.push(path.dirname(exe))
  if (process.env.DSH_ROOT) roots.push(path.resolve(process.env.DSH_ROOT))
  roots.push(path.join(process.env.LOCALAPPDATA || '', 'Programs', 'DeepSeek Harness'), path.join(process.env.LOCALAPPDATA || '', 'Programs', 'deepseek-harness'), 'C:/Program Files/DeepSeek Harness', 'D:/dsh', 'C:/dsh', path.join(home, 'DeepSeek Harness'))
  for (const r of roots) {
    if (!r) continue
    candidates.push(path.join(r, 'resources', 'app', 'dsh', 'node_modules', '@deepseek-ai', 'dsh', 'lib', 'bin.js'))
    // `--dsh-cli` may be the executable itself or the app root.
    candidates.push(path.join(r, 'node_modules', '@deepseek-ai', 'dsh', 'lib', 'bin.js'))
  }
  const explicit = candidates.find((p) => p.endsWith('.js') && exists(p))
  if (explicit) return { cmd: process.execPath, prefix: [explicit], label: explicit }
  // Fall back to a `dsh` executable on PATH.
  const where = spawnSync(process.platform === 'win32' ? 'where.exe' : 'which', ['dsh'], { encoding: 'utf8' })
  const exeOnPath = String(where.stdout || '').split(/\r?\n/).map((s) => s.trim()).filter(Boolean)[0]
  if (exeOnPath) return { cmd: exeOnPath, prefix: [], label: exeOnPath }
  return null
}

/**
 * The Electron desktop profile is owned by the running app: `dsh plugin`
 * refuses to touch it. Register the bundle the same way a linked local plugin
 * is registered: manifest dependency + bundle selection + node_modules link.
 */
function registerDesktopProfile() {
  const profileDir = path.join(dshHome, 'profiles', profile)
  const manifestPath = path.join(profileDir, 'package.json')
  if (!exists(manifestPath)) {
    throw new Error(`没有找到 DSH 桌面 profile（${manifestPath}）。请先打开一次 DeepSeek Harness，再重新运行安装命令。`)
  }
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8').replace(/^\uFEFF/, ''))
  manifest.dependencies = manifest.dependencies && typeof manifest.dependencies === 'object' ? manifest.dependencies : {}
  manifest.dependencies[PACKAGE_NAME] = `link:${slash(target)}`
  manifest.dsh = manifest.dsh && typeof manifest.dsh === 'object' ? manifest.dsh : {}
  manifest.dsh.profile = manifest.dsh.profile && typeof manifest.dsh.profile === 'object' ? manifest.dsh.profile : {}
  const bundles = Array.isArray(manifest.dsh.profile.bundles) ? manifest.dsh.profile.bundles : []
  if (!bundles.includes(PACKAGE_NAME)) bundles.push(PACKAGE_NAME)
  manifest.dsh.profile.bundles = bundles
  const backup = manifestPath + '.lu-backup'
  if (!exists(backup)) fs.copyFileSync(manifestPath, backup)
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8')
  const nodeModules = path.join(profileDir, 'node_modules')
  fs.mkdirSync(nodeModules, { recursive: true })
  const linkPath = path.join(nodeModules, PACKAGE_NAME)
  try {
    const existing = fs.lstatSync(linkPath)
    if (existing.isSymbolicLink() || existing.isDirectory()) {
      let pointsHere = false
      try { pointsHere = path.resolve(fs.realpathSync(linkPath)) === path.resolve(target) } catch {}
      if (!pointsHere) {
        if (existing.isSymbolicLink()) fs.unlinkSync(linkPath)
        else fs.rmSync(linkPath, { recursive: true, force: true })
      }
    }
  } catch {}
  if (!exists(linkPath)) fs.symlinkSync(target, linkPath, process.platform === 'win32' ? 'junction' : 'dir')
  return { manifestPath, profileDir }
}

function copyTree(from, to) {
  fs.cpSync(from, to, {
    recursive: true,
    force: true,
    filter: (src) => !/(^|[\\/])(__pycache__|node_modules|\.git)([\\/]|$)/.test(src) && !src.endsWith('.pyc'),
  })
}

// 1. Copy package to a stable folder (unless installing in place already).
const copyPackage = () => {
  if (path.resolve(SOURCE) === path.resolve(target)) {
    say(`已在安装目录内运行: ${target}`)
    return
  }
  say(`安装目录: ${target}`)
  fs.mkdirSync(target, { recursive: true })
  for (const item of ['package.json', 'index.js', 'client.js', 'cordis.patch.yml', 'icon.svg', 'README.md', 'AGENTS.md', 'LICENSE', 'LICENSES.md'].filter((n) => exists(path.join(SOURCE, n)))) {
    fs.copyFileSync(path.join(SOURCE, item), path.join(target, item))
  }
  for (const dir of ['lib', 'data', 'locale', 'scripts', 'workflows']) {
    if (exists(path.join(SOURCE, dir))) copyTree(path.join(SOURCE, dir), path.join(target, dir))
  }
}

// 2. Read the previous plugin config so user choices survive the upgrade.
const configFile = path.join(target, 'lu_config.json')
let previousConfig = {}
try { previousConfig = JSON.parse(fs.readFileSync(configFile, 'utf8').replace(/^\uFEFF/, '')) } catch {}
if (!previousConfig || typeof previousConfig !== 'object' || Array.isArray(previousConfig)) previousConfig = {}

const log = (type, data) => { const extra = data && Object.keys(data).length ? ` ${JSON.stringify(data).slice(0, 300)}` : ''; try { console.error(`[鹿Lu setup] ${type}${extra}`) } catch {} }
if (flags['dry-run']) {
  const plan = await provisionComfy({ flags, previousConfig, dryRun: true, logger: log })
  say(`只读预演: ${plan.status}；ComfyUI=${plan.comfyDir || '(未安装)'}；${plan.error?.message || '无需变更'}`)
  say('--dry-run 未复制文件、未下载、未修复环境、未写配置、未注册 profile。')
  process.exit(0)
}
copyPackage()
let prepared = null
if (!flags['no-provision']) {
  say(`准备 ComfyUI（setup ${SETUP_VERSION}）……`)
  prepared = await provisionComfy({ flags, previousConfig, logger: log })
  if (!prepared.ok) {
    console.error(`[鹿Lu installer] 环境准备未完成（${prepared.status}）：${prepared.error?.message || '未知错误'}`)
    if (prepared.error?.code) console.error(`  错误代码: ${prepared.error.code}`)
    console.error('  可先运行 node scripts/setup-comfy.mjs --check 查看只读诊断，或修复后重跑。')
    process.exit(2)
  }
}

let config
if (prepared) {
  config = mergePluginConfig(previousConfig, { ...prepared, dshHome }, flags)
  // Legacy macOS/Linux config keys the panel reads.
  const tagsTarget = config.tagsFile
  if (!exists(tagsTarget) && exists(path.join(target, 'data', 'tags.json'))) {
    try { fs.mkdirSync(path.dirname(tagsTarget), { recursive: true }); fs.copyFileSync(path.join(target, 'data', 'tags.json'), tagsTarget, fs.constants.COPYFILE_EXCL) } catch {}
  }
} else {
  const comfyDir = findComfy()
  if (!comfyDir || !exists(path.join(comfyDir, 'main.py'))) {
    console.error('[鹿Lu installer] 找不到 ComfyUI（没有找到含 main.py 的文件夹）。')
    console.error('请重新运行本命令准备环境，或指定已有 ComfyUI：node scripts/install.mjs --comfy-dir "D:/你的路径/ComfyUI"')
    process.exit(2)
  }
  const python = findPython(comfyDir)
  const model = flags.model || previousConfig.model || listModels(path.join(comfyDir, 'models', 'diffusion_models'), /^anima[-_ ].*base/i)[0] || 'anima-base-v1.0.safetensors'
  const clip = flags.clip || previousConfig.clip || listModels(path.join(comfyDir, 'models', 'text_encoders'), /^qwen_3[_-]?0?\.?6b/i)[0] || 'qwen_3_06b_base.safetensors'
  const vae = flags.vae || previousConfig.vae || listModels(path.join(comfyDir, 'models', 'vae'), /^qwen.*vae/i)[0] || 'qwen_image_vae.safetensors'
  config = mergePluginConfig(previousConfig, { comfyDir, python: python ? path.resolve(python) : '', comfyUrl: flags['comfy-url'] || previousConfig.comfyUrl || 'http://127.0.0.1:8188', dshHome, model, clip, vae }, flags)
  if (!exists(config.tagsFile) && exists(path.join(target, 'data', 'tags.json'))) {
    try { fs.mkdirSync(path.dirname(config.tagsFile), { recursive: true }); fs.copyFileSync(path.join(target, 'data', 'tags.json'), config.tagsFile, fs.constants.COPYFILE_EXCL) } catch {}
  }
  if (!prepared) say('已跳过 ComfyUI 下载/修复/服务验证（--no-provision）：仅完成源码复制与配置。')
}
if (!flags['dry-run'] && !flags['no-write-config']) {
  try {
    const saved = savePluginConfig(configFile, config)
    say(`已写入配置: ${saved.file}${saved.backup ? `（原始备份 ${saved.backup}）` : ''}`)
  } catch (error) {
    console.error(`[鹿Lu installer] 写入配置失败：${error.message}`)
    process.exit(2)
  }
} else if (!flags['dry-run']) {
  say('已跳过配置写入（--no-write-config）。')
}
say(`  ComfyUI: ${config.comfyDir}`)
say(`  模型: ${config.model}  |  CLIP: ${config.clip}  |  VAE: ${config.vae}`)
say(`  Python: ${config.comfyPython || '(未探测到)'}`)
say(`  LoRA 目录: ${config.loraDir}（未改动其中的任何模型）`)
say(`  数据目录: ${config.dataDir}`)
say(`  手机端: ${config.mobileEnabled ? `${config.mobileHost}:${config.mobilePort}` : '已关闭'}`)

// 3. Register the bundle in the DSH profile.
if (flags['no-register']) {
  say('已跳过 DSH 注册（--no-register）。')
  process.exit(0)
}
const dshCli = findDshCli()
let registered = false
if (profile === 'desktop') {
  try {
    const r = registerDesktopProfile()
    say(`已注册到 DSH 桌面 profile: ${r.manifestPath}`)
    registered = true
  } catch (error) {
    console.error(`[鹿Lu installer] ${error.message}`)
    process.exit(3)
  }
} else {
  if (!dshCli) {
    console.error('[鹿Lu installer] 没找到 DeepSeek Harness 安装目录。请先启动一次 DSH，或重新运行并加 --dsh-cli "D:/dsh/DeepSeek Harness.exe"')
    process.exit(3)
  }
  say(`注册到 DSH: profile=${profile}  (${dshCli.label})`)
  const result = spawnSync(dshCli.cmd, [...dshCli.prefix, 'plugin', '--profile', profile, 'add', `link:${slash(target)}`], {
    encoding: 'utf8', timeout: 240000, windowsHide: true, env: { ...process.env, DSH_HOME: dshHome },
  })
  const output = `${result.stdout || ''}\n${result.stderr || ''}`.trim()
  if (output) console.log(output.split(/\r?\n/).slice(-14).join('\n'))
  try {
    const manifest = JSON.parse(fs.readFileSync(path.join(dshHome, 'profiles', profile, 'package.json'), 'utf8'))
    registered = Boolean(manifest.dependencies?.[PACKAGE_NAME]) && Array.isArray(manifest.dsh?.profile?.bundles) && manifest.dsh.profile.bundles.includes(PACKAGE_NAME)
  } catch {}
  if (result.status !== 0) registered = false
}
const manifestPath = path.join(dshHome, 'profiles', profile, 'package.json')
if (!registered) {
  console.error('[鹿Lu installer] DSH 注册没有完成。可先完全退出 DSH，再重新运行本命令。')
  process.exit(4)
}
say('安装完成。')
console.log('')
console.log('下一步：')
console.log('  1. 重启 DeepSeek Harness（或等热重载完成），左侧栏出现「鹿Lu」即可使用。')
console.log('  2. 生成前 DSH 需要选中一个可用模型（用于强制优化提示词）。')
console.log('  3. 首次生成/改图时如果 ComfyUI 没开，插件会自动启动它（Windows）。')
console.log('  4. 手机端地址/口令在鹿Lu面板底部「📱 手机端」查看；如不用手机端，可在 lu_config.json 设 "mobileEnabled": false。')
