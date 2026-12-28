import test from 'node:test'
import assert from 'node:assert/strict'
import os from 'node:os'
import path from 'node:path'
import { mkdtemp, rm, mkdir, writeFile } from 'node:fs/promises'
import { spawnSync } from 'node:child_process'
import { fileURLToPath, pathToFileURL } from 'node:url'

const CONFIG_MODULE = pathToFileURL(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../lib/config.js')).href

function runConfig(env) {
  const result = spawnSync(process.execPath, ['--input-type=module', '-e', `import(${JSON.stringify(CONFIG_MODULE)}).then(m => process.stdout.write(JSON.stringify(m.loadConfig())))`], {
    encoding: 'utf8', env: { ...process.env, ...env }, timeout: 20000,
  })
  assert.equal(result.status, 0, result.stderr)
  return JSON.parse(result.stdout)
}

test('portable config reads lu_config.json, detects ComfyUI models and honours environment overrides', async (t) => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'lu-config-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const comfy = path.join(dir, 'Comfy')
  await mkdir(path.join(comfy, 'models', 'diffusion_models'), { recursive: true })
  await mkdir(path.join(comfy, 'models', 'text_encoders'), { recursive: true })
  await mkdir(path.join(comfy, 'models', 'vae'), { recursive: true })
  await mkdir(path.join(comfy, '.venv', 'Scripts'), { recursive: true })
  await writeFile(path.join(comfy, 'main.py'), '# stub')
  await writeFile(path.join(comfy, '.venv', 'Scripts', 'python.exe'), 'stub')
  await writeFile(path.join(comfy, 'models', 'diffusion_models', 'anima-base-v9.0.safetensors'), 'x')
  await writeFile(path.join(comfy, 'models', 'text_encoders', 'qwen_3_06b_custom.safetensors'), 'x')
  await writeFile(path.join(comfy, 'models', 'vae', 'qwen_image_vae_v2.safetensors'), 'x')
  const configFile = path.join(dir, 'my-config.json')
  const dataDir = path.join(dir, 'data')
  await writeFile(configFile, JSON.stringify({
    comfyDir: comfy.replaceAll('\\', '/'), dataDir: dataDir.replaceAll('\\', '/'), model: 'custom-anima.safetensors', width: 640, mobilePort: 9123, autoStartComfy: false,
  }))
  const loaded = runConfig({ LU_CONFIG: configFile, DSH_HOME: path.join(dir, 'dshhome'), LU_DATA_DIR: '', LU_COMFY_DIR: '', COMFYUI_DIR: '' })
  assert.equal(loaded.configFile, configFile)
  assert.equal(path.resolve(loaded.comfyDir), path.resolve(comfy))
  assert.equal(loaded.model, 'custom-anima.safetensors')
  assert.equal(loaded.clip, 'qwen_3_06b_custom.safetensors')
  assert.equal(loaded.vae, 'qwen_image_vae_v2.safetensors')
  assert.equal(loaded.width, 640)
  assert.equal(loaded.height, 1216)
  assert.equal(loaded.mobilePort, 9123)
  assert.equal(loaded.autoStartComfy, false)
  assert.equal(path.resolve(loaded.dataDir), path.resolve(dataDir))
  assert.equal(path.resolve(loaded.loraDir), path.resolve(comfy, 'models', 'loras'))
  assert.equal(path.basename(loaded.tagsFile), 'tags.json')
  assert.equal(loaded.mobileHost, '0.0.0.0')
  const overridden = runConfig({ LU_CONFIG: configFile, DSH_HOME: path.join(dir, 'dshhome'), LU_DATA_DIR: path.join(dir, 'envdata'), LU_MOBILE_PORT: '9555', LU_AUTOSTART_COMFY: '1', LU_WIDTH: '768', LU_MODEL: 'env-model.safetensors' })
  // Env overrides config file for dataDir/port/autostart/size/model; clip/vae are still auto-detected from the configured ComfyUI.
  assert.equal(path.resolve(overridden.dataDir), path.resolve(dir, 'envdata'))
  assert.equal(overridden.mobilePort, 9555)
  assert.equal(overridden.autoStartComfy, true)
  assert.equal(overridden.width, 768)
  assert.equal(overridden.model, 'env-model.safetensors')
})
