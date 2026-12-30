import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import crypto from 'node:crypto'
import { Readable } from 'node:stream'
import { fileURLToPath } from 'node:url'
import {
  ANIMA_MODELS, MODEL_TOTAL_BYTES, PORTABLE_ASSETS, SETUP_VERSION, ProvisionError,
  requirementNames, validateObjectInfo, resumableDownload, SetupLock, managedPython,
  ensureService, prepareRuntime, deployAnimaWorkflow, mergePluginConfig, savePluginConfig,
  runCommand, startAndVerify, provisionComfy, isLoopbackUrl, enumValues,
} from '../lib/comfy-provision.js'
import { buildCanonicalBaseUi } from '../lib/anima-workflow.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'lu-fix-'))
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex')

function fakeInfo(over = null) {
  const info = {
    UNETLoader: { input: { required: { unet_name: [['anima-base-v1.0.safetensors']], weight_dtype: [['default', 'fp8_e4m3fn']] } } },
    CLIPLoader: { input: { required: { clip_name: [['qwen_3_06b_base.safetensors']], type: [['stable_diffusion', 'sd3']], device: [['default', 'cpu']] } } },
    VAELoader: { input: { required: { vae_name: [['qwen_image_vae.safetensors', 'pixel_space']] } } },
    EmptyLatentImage: { input: { required: { width: ['INT', { default: 1024, min: 16, max: 16384, step: 8 }], height: ['INT', { default: 1024, min: 16, max: 16384, step: 8 }], batch_size: ['INT', { default: 1, min: 1, max: 4096 }] } } },
    CLIPTextEncode: { input: { required: { text: ['STRING', {}], clip: ['CLIP', {}] } } },
    KSampler: { input: { required: {
      model: ['MODEL', {}], seed: ['INT', { default: 0, min: 0, max: 18446744073709552000 }], steps: ['INT', { default: 20, min: 1, max: 10000 }], cfg: ['FLOAT', { default: 8, min: 0, max: 100, step: 0.1 }],
      sampler_name: [['euler', 'euler_ancestral']], scheduler: [['simple', 'karras']], positive: ['CONDITIONING', {}], negative: ['CONDITIONING', {}], latent_image: ['LATENT', {}], denoise: ['FLOAT', { default: 1, min: 0, max: 1, step: 0.01 }],
    } } },
    VAEDecode: { input: { required: { samples: ['LATENT', {}], vae: ['VAE', {}] } } },
    SaveImage: { input: { required: { images: ['IMAGE', {}], filename_prefix: ['STRING', { default: 'ComfyUI' }] } } },
    LoraLoaderModelOnly: { input: { required: { model: ['MODEL', {}], lora_name: [['anything.safetensors']], strength_model: ['FLOAT', { default: 1, min: -100, max: 100, step: 0.01 }] } } },
  }
  return over ? over(structuredClone(info)) : info
}

test('v1.7 constants: upstream inventory is fixed and complete', () => {
  assert.equal(SETUP_VERSION, '1.7.0')
  assert.equal(ANIMA_MODELS.length, 3)
  assert.equal(MODEL_TOTAL_BYTES, 5628159670)
  assert.deepEqual(Object.keys(PORTABLE_ASSETS).sort(), ['amd', 'intel', 'nvidia', 'nvidia-arm64', 'nvidia-cu126'])
  for (const m of ANIMA_MODELS) assert.match(m.sha256, /^[a-f0-9]{64}$/)
})

test('requirementNames reads real ComfyUI requirements and rejects direct URLs', () => {
  const realReq = 'E:/AI/ComfyUI/requirements.txt'
  if (fs.existsSync(realReq)) {
    const names = requirementNames(realReq)
    assert.ok(names.length >= 30 && names.includes('torch') && names.includes('comfyui-frontend-package'))
  }
  const dir = tmp()
  const f = path.join(dir, 'requirements.txt')
  fs.writeFileSync(f, '\uFEFF# c\nnumpy>=1.25.0 # trailing\neinops ; python_version >= "3.10"\n--extra-index-url https://example.invalid\nPillow[extra]>=10.1.0\n')
  assert.deepEqual(requirementNames(f), ['numpy', 'einops', 'Pillow'])
  fs.writeFileSync(f, 'https://example.invalid/pkg.whl\n')
  assert.throws(() => requirementNames(f), (e) => e.code === 'requirements-unsupported')
  fs.writeFileSync(f, 'pkg @ https://example.invalid/pkg.whl\n')
  assert.throws(() => requirementNames(f), (e) => e.code === 'requirements-unsupported')
})

test('validateObjectInfo accepts a valid live shape and rejects missing nodes, fields and bad values', () => {
  assert.deepEqual(validateObjectInfo(fakeInfo()), { compatible: true, problems: [] })
  const noNode = fakeInfo((o) => { delete o.LoraLoaderModelOnly; return o })
  assert.equal(validateObjectInfo(noNode).compatible, false)
  const noModel = fakeInfo((o) => { o.UNETLoader.input.required.unet_name = [['other.safetensors']]; return o })
  assert.match(validateObjectInfo(noModel).problems.join(), /anima-base-v1\.0/)
  const wrongType = fakeInfo((o) => { o.KSampler.input.required.cfg = ['STRING', {}]; return o })
  assert.match(validateObjectInfo(wrongType).problems.join(), /KSampler\.cfg/)
  const range = fakeInfo((o) => { o.EmptyLatentImage.input.required.width[1].max = 512; return o })
  assert.match(validateObjectInfo(range).problems.join(), /width/)
  const notCombo = fakeInfo((o) => { o.KSampler.input.required.sampler_name = [['euler']]; return o })
  assert.match(validateObjectInfo(notCombo).problems.join(), /sampler_name/)
  const noDevice = fakeInfo((o) => { delete o.CLIPLoader.input.required.device; return o })
  assert.match(validateObjectInfo(noDevice).problems.join(), /device/)
  assert.equal(enumValues(fakeInfo().UNETLoader, 'unet_name').length, 1)
})

test('resumableDownload resumes a 206, verifies SHA and never overwrites', async () => {
  const dir = tmp(); const data = crypto.randomBytes(10000); const target = path.join(dir, 'm.bin'); const part = target + '.part'
  fs.writeFileSync(part, data.subarray(0, 4000))
  let ranges = []
  const fetchImpl = async (_url, { headers }) => {
    const m = /^bytes=(\d+)-$/.exec(headers.Range); const off = Number(m[1]); ranges.push(off)
    const body = data.subarray(off)
    return new Response(Readable.toWeb(Readable.from(body)), { status: 206, headers: { 'content-range': `bytes ${off}-${data.length - 1}/${data.length}` } })
  }
  const r = await resumableDownload({ url: 'https://x.invalid/m', target, expectedBytes: data.length, expectedSha256: sha(data), fetchImpl })
  assert.equal(r.status, 'downloaded-verified'); assert.deepEqual(ranges, [4000]); assert.deepEqual(fs.readFileSync(target), data)
  const again = await resumableDownload({ url: 'https://x.invalid/m', target, expectedBytes: data.length, expectedSha256: sha(data), fetchImpl: async () => { throw new Error('should not fetch') } })
  assert.equal(again.status, 'existing-verified')
  await assert.rejects(resumableDownload({ url: 'https://x.invalid/m', target, expectedBytes: data.length + 1, expectedSha256: sha(data), fetchImpl: async () => { throw new Error('should not fetch') } }), (e) => e.code === 'target-conflict')
})

test('resumableDownload rejects inconsistent Content-Range without publishing', async () => {
  const dir = tmp(); const data = Buffer.from('abcdefghij'); const target = path.join(dir, 'm.bin'); fs.writeFileSync(target + '.part', data.subarray(0, 3))
  const fetchImpl = async () => new Response(Readable.toWeb(Readable.from(data.subarray(3))), { status: 206, headers: { 'content-range': `bytes 3-5/${data.length}` } })
  await assert.rejects(resumableDownload({ url: 'https://x.invalid/m', target, expectedBytes: data.length, expectedSha256: sha(data), fetchImpl, maxAttempts: 1 }), (e) => e.code === 'download-rejected')
  assert.equal(fs.existsSync(target), false)
})

test('SetupLock is exclusive, honors live owners, reclaims dead owners and checks ownership on release', () => {
  const dir = tmp(); const a = new SetupLock(dir); a.acquire()
  assert.throws(() => new SetupLock(dir).acquire(), (e) => e.code === 'busy')
  fs.writeFileSync(a.file, JSON.stringify({ pid: process.pid, at: Date.now() - 10 * 24 * 3600 * 1000, token: 'foreign' }))
  const b = new SetupLock(dir); assert.throws(() => b.acquire(), (e) => e.code === 'busy')
  fs.writeFileSync(a.file, JSON.stringify({ pid: 999999, at: Date.now(), token: 'dead' }))
  const c = new SetupLock(dir); c.acquire()
  a.release() // must not delete c's lock
  assert.equal(fs.existsSync(a.file), true)
  c.release(); assert.equal(fs.existsSync(a.file), false)
  fs.writeFileSync(a.file, '{bad json'); assert.throws(() => new SetupLock(dir).acquire(), (e) => e.code === 'busy')
  const old = new Date(Date.now() - 7 * 3600 * 1000); fs.utimesSync(a.file, old, old); const d = new SetupLock(dir); d.acquire(); d.release()
})

test('managedPython only claims venvs inside this ComfyUI or its sibling embedded runtime', () => {
  assert.equal(managedPython('/x/ComfyUI/.venv/bin/python', '/x/ComfyUI'), true)
  assert.equal(managedPython('/x/portable/python_embeded/python.exe', '/x/portable/ComfyUI'), true)
  assert.equal(managedPython('/usr/bin/python3', '/x/ComfyUI'), false)
  assert.equal(managedPython('/other/venv/bin/python', '/x/ComfyUI'), false)
  assert.equal(managedPython('/x/ComfyUI/../other/python.exe', '/x/ComfyUI'), false)
})

test('ensureService refuses to mask an unverified remote service with a local launch', async () => {
  const fetchImpl = async () => { throw new Error('ECONNREFUSED') }
  await assert.rejects(ensureService({ candidates: ['https://gpu.example.invalid'], model: 'a', clip: 'b', vae: 'c', fetchImpl, start: true, logger: () => {} }), (e) => e.code === 'service-unverified' && e.details.remote === true)
  assert.equal(isLoopbackUrl('https://gpu.example.invalid'), false)
  assert.equal(isLoopbackUrl('http://127.0.0.1:8199'), true)
})

test('deployAnimaWorkflow creates once, is idempotent and never replaces a differing file', () => {
  const dir = tmp(); fs.writeFileSync(path.join(dir, 'main.py'), '# stub\n')
  const a = deployAnimaWorkflow({ comfyDir: dir })
  assert.equal(a.status, 'created'); assert.deepEqual(JSON.parse(fs.readFileSync(a.path, 'utf8')), buildCanonicalBaseUi())
  const b = deployAnimaWorkflow({ comfyDir: dir }); assert.equal(b.status, 'existing-identical')
  fs.writeFileSync(a.path, '{"mine":true}\n')
  const c = deployAnimaWorkflow({ comfyDir: dir }); assert.equal(c.status, 'created'); assert.notEqual(c.path, a.path)
  assert.equal(fs.readFileSync(a.path, 'utf8'), '{"mine":true}\n')
})

test('mergePluginConfig keeps unknown keys and savePluginConfig writes atomically with backup', () => {
  const prev = { mobileToken: 'secret', custom: { keep: true }, comfyDir: 'E:/Old/ComfyUI', comfyOutputDir: 'E:/Old/ComfyUI/output', comfyTempDir: 'E:/Old/ComfyUI/temp', loraDir: 'E:/MyLoras', dataDir: 'E:/MyData', width: 832, height: 1216 }
  const next = mergePluginConfig(prev, { comfyDir: 'E:/New/ComfyUI', comfyUrl: 'http://127.0.0.1:8199', python: 'E:/New/ComfyUI/.venv/bin/python', dshHome: 'E:/h' }, {})
  assert.deepEqual(next.custom, { keep: true }); assert.equal(next.mobileToken, 'secret'); assert.equal(next.loraDir, 'E:/MyLoras')
  assert.equal(next.comfyOutputDir, 'E:/New/ComfyUI/output'); assert.equal(next.comfyTempDir, 'E:/New/ComfyUI/temp')
  assert.equal(next.comfyDir, 'E:/New/ComfyUI'); assert.equal(next.comfyPython, 'E:/New/ComfyUI/.venv/bin/python')
  const dir = tmp(); const f = path.join(dir, 'lu_config.json'); fs.writeFileSync(f, '{"old":1}\n')
  savePluginConfig(f, next); savePluginConfig(f, { ...next, width: 1024 })
  assert.equal(JSON.parse(fs.readFileSync(f, 'utf8')).width, 1024)
  assert.equal(fs.readFileSync(f + '.lu-backup', 'utf8'), '{"old":1}\n')
})

test('startAndVerify never starts an unknown python or rejects a non-loopback url', async () => {
  await assert.rejects(startAndVerify({ comfyDir: tmp(), python: '/nope/python', url: 'https://gpu.example.invalid' }), (e) => e.code === 'non-loopback')
})

test('runCommand reports a missing executable as structured spawn-failed', async () => {
  await assert.rejects(runCommand('lu-no-such-binary-xyz', ['--version']), (e) => e.code === 'spawn-failed' && e.details.cmd === 'lu-no-such-binary-xyz')
})
