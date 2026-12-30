import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

/** Folder that holds this package (index.js / lib/). */
export const PLUGIN_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

function firstExisting(candidates, fallback) {
  for (const candidate of candidates) {
    if (!candidate) continue
    try {
      if (fs.existsSync(candidate)) return path.resolve(candidate)
    } catch {}
  }
  return path.resolve(fallback)
}

function readJsonFile(file) {
  try {
    const text = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '')
    const parsed = JSON.parse(text)
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return { value: parsed, error: null }
    return { value: null, error: 'config must be a JSON object' }
  } catch (error) {
    if (error && error.code === 'ENOENT') return { value: null, error: null }
    return { value: null, error: String(error && error.message ? error.message : error) }
  }
}

function listSafetensors(dir, pattern) {
  try {
    return fs.readdirSync(dir).filter((name) => name.toLowerCase().endsWith('.safetensors') && pattern.test(name)).sort()
  } catch {
    return []
  }
}

/**
 * Load the portable plugin configuration. Values can come from (highest first):
 *   1. environment variables (LU_* / COMFYUI_*)
 *   2. a config file named by LU_CONFIG, or lu_config.json beside index.js
 *   3. auto-detection of the local ComfyUI / DSH folders
 */
export function loadConfig() {
  const home = os.homedir()
  const dshHome = process.env.DSH_HOME || path.join(home, '.dsh')
  const configCandidates = []
  if (process.env.LU_CONFIG) configCandidates.push(process.env.LU_CONFIG)
  configCandidates.push(path.join(PLUGIN_ROOT, 'lu_config.json'))
  let fileConfig = {}
  let configFile = null
  let configError = null
  for (const candidate of configCandidates) {
    const result = readJsonFile(candidate)
    if (result.error) { configError = `${candidate}: ${result.error}`; break }
    if (result.value) { fileConfig = result.value; configFile = path.resolve(candidate); break }
  }

  const comfyCandidates = [
    process.env.LU_COMFY_DIR,
    process.env.COMFYUI_DIR,
    fileConfig.comfyDir,
    'E:/AI/ComfyUI',
    path.join(home, 'ComfyUI'),
    path.join(home, 'Documents', 'ComfyUI'),
    path.join(home, 'comfy', 'ComfyUI'),
    path.join(home, 'Applications', 'ComfyUI.app', 'Contents', 'Resources', 'ComfyUI'),
    '/opt/ComfyUI',
    '/usr/local/ComfyUI',
    '/Applications/ComfyUI.app/Contents/Resources/ComfyUI',
    'C:/ComfyUI',
    'D:/ComfyUI',
    'D:/AI/ComfyUI',
    'E:/ComfyUI',
  ].filter(Boolean)
  let comfyDir = null
  for (const candidate of comfyCandidates) {
    try {
      if (fs.existsSync(path.join(candidate, 'main.py'))) { comfyDir = path.resolve(candidate); break }
    } catch {}
  }
  if (!comfyDir) comfyDir = path.resolve(fileConfig.comfyDir || process.env.LU_COMFY_DIR || process.env.COMFYUI_DIR || path.join(home, 'ComfyUI'))

  const pythonCandidates = [
    process.env.LU_COMFY_PYTHON,
    process.env.COMFYUI_PYTHON,
    fileConfig.comfyPython,
    path.join(comfyDir, '.venv', 'Scripts', 'python.exe'),
    path.join(comfyDir, 'venv', 'Scripts', 'python.exe'),
    path.join(comfyDir, '.venv', 'bin', 'python'),
    path.join(comfyDir, 'venv', 'bin', 'python'),
  ].filter(Boolean)
  const comfyPython = firstExisting(pythonCandidates, path.join(comfyDir, '.venv', 'Scripts', 'python.exe'))

  const comfyUrl = String(process.env.LU_COMFY_URL || process.env.COMFYUI_URL || fileConfig.comfyUrl || 'http://127.0.0.1:8188').replace(/\/+$/u, '')
  const comfyOutputDir = path.resolve(process.env.LU_COMFY_OUTPUT_DIR || fileConfig.comfyOutputDir || path.join(comfyDir, 'output'))
  const comfyTempDir = path.resolve(process.env.LU_COMFY_TEMP_DIR || fileConfig.comfyTempDir || path.join(comfyDir, 'temp'))
  const loraDir = path.resolve(process.env.LU_LORA_DIR || fileConfig.loraDir || path.join(comfyDir, 'models', 'loras'))
  const dataDir = path.resolve(process.env.LU_DATA_DIR || fileConfig.dataDir || path.join(dshHome, 'LoraPicker_data'))
  const activeFile = path.resolve(process.env.LU_ACTIVE_FILE || fileConfig.activeFile || path.join(dataDir, 'lora_active.json'))
  const lastResultFile = path.resolve(process.env.LU_LAST_RESULT_FILE || fileConfig.lastResultFile || path.join(dataDir, 'last_generation.json'))
  let tagsFile = path.resolve(fileConfig.tagsFile || path.join(dataDir, 'tags.json'))
  if (!fs.existsSync(tagsFile)) {
    const bundled = path.join(PLUGIN_ROOT, 'data', 'tags.json')
    if (fs.existsSync(bundled)) tagsFile = bundled
  }

  let model = process.env.LU_MODEL || fileConfig.model || ''
  let clip = process.env.LU_CLIP || fileConfig.clip || ''
  let vae = process.env.LU_VAE || fileConfig.vae || ''
  if (!model) {
    const found = listSafetensors(path.join(comfyDir, 'models', 'diffusion_models'), /^anima[-_ ].*base/i)
    model = found[0] || 'anima-base-v1.0.safetensors'
  }
  if (!clip) {
    const found = listSafetensors(path.join(comfyDir, 'models', 'text_encoders'), /^qwen_3[_-]?0?\.?6b/i)
    clip = found[0] || 'qwen_3_06b_base.safetensors'
  }
  if (!vae) {
    const found = listSafetensors(path.join(comfyDir, 'models', 'vae'), /^qwen.*vae/i)
    vae = found[0] || 'qwen_image_vae.safetensors'
  }

  const width = Number(process.env.LU_WIDTH || fileConfig.width || 832)
  const height = Number(process.env.LU_HEIGHT || fileConfig.height || 1216)
  const mobilePort = Number(process.env.LU_MOBILE_PORT || fileConfig.mobilePort || 8787)
  const mobileHost = String(process.env.LU_MOBILE_HOST || fileConfig.mobileHost || '0.0.0.0')
  const mobileEnabled = process.env.LU_MOBILE_ENABLED !== undefined ? process.env.LU_MOBILE_ENABLED !== '0' : fileConfig.mobileEnabled !== false
  const autoStartComfy = process.env.LU_AUTOSTART_COMFY !== undefined ? process.env.LU_AUTOSTART_COMFY !== '0' : fileConfig.autoStartComfy !== false
  const comfyPhases = [
    ['unet', path.join(comfyDir, 'models', 'diffusion_models')],
    ['clip', path.join(comfyDir, 'models', 'text_encoders')],
    ['vae', path.join(comfyDir, 'models', 'vae')],
    ['loras', loraDir],
  ].map(([id, dir]) => ({ id, dir, exists: fs.existsSync(dir) }))

  return {
    pluginRoot: PLUGIN_ROOT,
    configFile,
    configError,
    dshHome,
    comfyDir,
    comfyUrl,
    comfyPython,
    comfyOutputDir,
    comfyTempDir,
    loraDir,
    dataDir,
    activeFile,
    lastResultFile,
    tagsFile,
    model,
    clip,
    vae,
    width: Number.isFinite(width) && width > 0 ? Math.round(width) : 832,
    height: Number.isFinite(height) && height > 0 ? Math.round(height) : 1216,
    mobileHost,
    mobilePort: Number.isFinite(mobilePort) && mobilePort > 0 ? Math.round(mobilePort) : 8787,
    mobileEnabled,
    autoStartComfy,
    comfyPhases,
  }
}

let cached = null
/** Cached configuration for one process (the plugin can be restarted by DSH HMR). */
export function getConfig() {
  if (!cached) cached = loadConfig()
  return cached
}

/** Reset the cache (used by tests or after the installer writes a config). */
export function resetConfigCache() { cached = null }
