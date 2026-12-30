import test from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { ComfyGenerator, composeEditGeneration, composeGeneration, translateEditInstruction } from '../lib/generate.js'
import { createLoraApiHandler } from '../lib/http.js'

const ITEMS = [
  { filename: 'char.safetensors', title: '测试角色', triggers: ['char_trigger, 1girl', 'alternate_form'], weight: 0.9 },
  { filename: 'style.safetensors', title: '测试画风', triggers: ['@style'], weight: 0.7 },
  { filename: 'anima-turbo-lora-v0.2.safetensors', title: 'Turbo', triggers: [], weight: 1 },
]
const BASE_ACTIVE = {
  character: { filename: 'char.safetensors', weight: 0.85 },
  style: { filename: 'style.safetensors', weight: 0.65 },
  accelerator: null,
}

test('composeGeneration builds a base Anima prompt, LoRA chain and no-turbo sampling settings', () => {
  const plan = composeGeneration({ text: 'neon city, looking at viewer', items: ITEMS, active: BASE_ACTIVE, seed: 1234 })
  assert.equal(plan.turbo, false)
  assert.equal(plan.steps, 28)
  assert.equal(plan.cfg, 5)
  assert.equal(plan.samplerName, 'euler_ancestral')
  assert.equal(plan.scheduler, 'simple')
  assert.equal(plan.seed, 1234)
  assert.match(plan.prompt, /^masterpiece, best quality, score_7, @style, char_trigger, 1girl, neon city, looking at viewer$/)
  assert.ok(plan.prompt.endsWith('neon city, looking at viewer'))
  assert.ok(!plan.prompt.includes('alternate_form'), 'only the primary trigger segment is auto-inserted')
  assert.deepEqual(plan.loras.map((lora) => [lora.slot, lora.weight]), [['character', 0.85], ['style', 0.65]])
  assert.equal(plan.workflow['20'].inputs.lora_name, 'char.safetensors')
  assert.deepEqual(plan.workflow['20'].inputs.model, ['1', 0])
  assert.equal(plan.workflow['21'].inputs.lora_name, 'style.safetensors')
  assert.deepEqual(plan.workflow['21'].inputs.model, ['20', 0])
  assert.deepEqual(plan.workflow['9'].inputs.model, ['21', 0])
  assert.equal(plan.workflow['3'].inputs.clip_name, 'qwen_3_06b_base.safetensors')
  assert.equal(plan.workflow['5'].inputs.width, 832)
  assert.equal(plan.workflow['5'].inputs.height, 1216)
})

test('turbo selection switches to 10 steps, CFG 1, plain euler, anime coloring and a first-position chain', () => {
  const active = { ...BASE_ACTIVE, accelerator: { filename: 'anima-turbo-lora-v0.2.safetensors', weight: 1 } }
  const plan = composeGeneration({ text: 'dancing', items: ITEMS, active, seed: 7 })
  assert.equal(plan.turbo, true)
  assert.equal(plan.steps, 10)
  assert.equal(plan.cfg, 1)
  assert.equal(plan.samplerName, 'euler')
  assert.ok(plan.prompt.startsWith('anime coloring, @style, char_trigger'))
  assert.ok(!plan.prompt.includes('masterpiece'))
  assert.deepEqual(plan.loras.map((lora) => lora.slot), ['accelerator', 'character', 'style'])
  assert.equal(plan.workflow['20'].inputs.lora_name, 'anima-turbo-lora-v0.2.safetensors')
  assert.equal(plan.workflow['22'].inputs.lora_name, 'style.safetensors')
  assert.deepEqual(plan.workflow['9'].inputs.model, ['22', 0])
})

test('empty request is rejected; missing selections are skipped and the request text still generates', () => {
  assert.throws(() => composeGeneration({ text: '  ', items: ITEMS, active: BASE_ACTIVE }), (error) => error.code === 'empty-request')
  const plan = composeGeneration({ text: 'solo portrait', items: ITEMS, active: { character: { filename: 'gone.safetensors', weight: 1 } }, seed: 1 })
  assert.deepEqual(plan.loras, [])
  assert.ok(plan.prompt.startsWith('masterpiece, best quality, score_7, solo portrait'))
})

test('ComfyGenerator runs a stubbed ComfyUI job, serves image bytes and records the last result', async (t) => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'lora-picker-generate-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const outputDir = path.join(dir, 'output')
  await mkdir(path.join(outputDir, 'Anima'), { recursive: true })
  const bytes = Buffer.from([0x89, 0x50, 0x4e, 0x47, 1, 2, 3, 4])
  await writeFile(path.join(outputDir, 'Anima', 'out.png'), bytes)
  const lastResultFile = path.join(dir, 'last_generation.json')
  const loraStore = { inventory: async () => ({ items: ITEMS, active: BASE_ACTIVE }) }
  const historyCalls = []
  const historyStore = { add: async (job) => { historyCalls.push(job) } }
  const optimizer = {
    optimizeGeneration: async (text) => ({ prompt: `optimized: ${text}`, provider: 'mock-provider', model: 'mock-model' }),
  }

  class StubGenerator extends ComfyGenerator {
    constructor(options) {
      super(options)
      this.workflow = null
    }
    async _request(endpoint, options) {
      if (endpoint === '/prompt') {
        this.workflow = JSON.parse(options.body).prompt
        return { prompt_id: 'prompt-1' }
      }
      if (endpoint === '/history/prompt-1') {
        return { 'prompt-1': { status: { completed: true, status_str: 'success' }, outputs: { 11: { images: [{ filename: 'out.png', subfolder: 'Anima', type: 'output' }] } } } }
      }
      throw new Error('unexpected endpoint ' + endpoint)
    }
  }

  const generator = new StubGenerator({ loraStore, historyStore, optimizer, autoStartComfy: false, outputDir, tempDir: path.join(dir, 'temp'), lastResultFile, seed: 42 })
  const jobId = await generator.start('test scene, window light')
  let job = generator.getJob(jobId)
  for (let i = 0; i < 100 && job.status !== 'done' && job.status !== 'error'; i += 1) {
    await new Promise((resolve) => setTimeout(resolve, 15))
    job = generator.getJob(jobId)
  }
  assert.equal(job.status, 'done')
  assert.equal(job.promptId, 'prompt-1')
  assert.equal(job.optimizedText, 'optimized: test scene, window light')
  assert.deepEqual(job.optimization, { provider: 'mock-provider', model: 'mock-model' })
  assert.ok(job.prompt.includes('optimized: test scene, window light'))
  assert.equal(generator.workflow['6'].inputs.text, job.prompt)
  assert.equal(job.images.length, 1)
  assert.match(job.images[0].url, /\/generated-image\?job=/)
  assert.equal(generator.workflow['9'].inputs.seed, 42)
  assert.equal(historyCalls.length, 1)
  assert.equal(historyCalls[0].id, jobId)
  assert.equal(historyCalls[0].optimizedText, 'optimized: test scene, window light')
  assert.equal(historyCalls[0].images[0].absolutePath, path.join(outputDir, 'Anima', 'out.png'))

  const image = await generator.image(jobId, 0)
  assert.equal(image.mime, 'image/png')
  assert.deepEqual(image.data, bytes)
  const record = JSON.parse(await readFile(lastResultFile, 'utf8'))
  assert.equal(record.status, 'done')
  assert.equal(record.savedFiles[0], path.join(outputDir, 'Anima', 'out.png'))
  await assert.rejects(() => generator.image(jobId, 2), (error) => error.code === 'not-found')
})

test('ComfyGenerator refuses to submit anything to ComfyUI when the prompt optimizer is missing or fails', async (t) => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'lora-picker-optimize-guard-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const loraStore = { inventory: async () => ({ items: ITEMS, active: BASE_ACTIVE }) }
  let submitted = 0
  class NeverGenerator extends ComfyGenerator {
    async _request() { submitted += 1; throw new Error('must not be called') }
  }
  const base = { loraStore, autoStartComfy: false, outputDir: path.join(dir, 'output'), tempDir: path.join(dir, 'temp'), lastResultFile: path.join(dir, 'last.json'), seed: 1 }
  const missing = new NeverGenerator(base)
  await assert.rejects(() => missing.start('1girl, solo'), (error) => error.code === 'optimizer-unavailable')
  const failing = new NeverGenerator({ ...base, optimizer: { optimizeGeneration: async () => { throw new Error('model down') } } })
  await assert.rejects(() => failing.start('1girl, solo'), (error) => error.code === 'prompt-optimize-failed' && /model down/u.test(error.message))
  const empty = new NeverGenerator({ ...base, optimizer: { optimizeGeneration: async () => ({ prompt: '   ' }) } })
  await assert.rejects(() => empty.start('1girl, solo'), (error) => error.code === 'optimizer-invalid')
  assert.equal(submitted, 0)
})

test('ComfyGenerator.startEdit runs the edit optimizer first, skips character LoRA and writes an img2img workflow', async (t) => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'lora-picker-edit-flow-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const outputDir = path.join(dir, 'output')
  await mkdir(path.join(outputDir, 'Anima'), { recursive: true })
  const outputBytes = Buffer.from([0x89, 0x50, 0x4e, 0x47, 7, 7])
  await writeFile(path.join(outputDir, 'Anima', 'edit.png'), outputBytes)
  let submittedWorkflow = null
  class StubEditGenerator extends ComfyGenerator {
    async _request(endpoint, options) {
      if (endpoint === '/prompt') {
        submittedWorkflow = JSON.parse(options.body).prompt
        return { prompt_id: 'prompt-edit' }
      }
      if (endpoint === '/history/prompt-edit') {
        return { 'prompt-edit': { status: { completed: true, status_str: 'success' }, outputs: { 11: { images: [{ filename: 'edit.png', subfolder: 'Anima', type: 'output' }] } } } }
      }
      throw new Error('unexpected endpoint ' + endpoint)
    }
  }
  const optimizerCalls = []
  const optimizer = {
    optimizeEdit: async (text, options) => {
      optimizerCalls.push({ text, options })
      return { prompt: 'girl wearing red dress, same character, same pose, same composition, keep original face', negative: 'watermark, text', provider: 'mock', model: 'mock-edit' }
    },
  }
  const loraStore = { inventory: async () => ({ items: ITEMS, active: BASE_ACTIVE }) }
  const generator = new StubEditGenerator({ loraStore, optimizer, autoStartComfy: false, outputDir, tempDir: path.join(dir, 'temp'), lastResultFile: path.join(dir, 'last.json'), seed: 55 })
  const jobId = await generator.startEdit({ inputData: Buffer.from('source-bytes'), inputExt: '.png', inputFilename: 'src.png', instruction: '把外套换成红裙子', strength: 0.5 })
  let job = generator.getJob(jobId)
  for (let i = 0; i < 100 && job.status !== 'done' && job.status !== 'error'; i += 1) {
    await new Promise((resolve) => setTimeout(resolve, 15))
    job = generator.getJob(jobId)
  }
  assert.equal(job.status, 'done')
  assert.equal(job.mode, 'edit')
  assert.equal(job.optimizedText, 'girl wearing red dress, same character, same pose, same composition, keep original face')
  assert.equal(job.optimizedNegative, 'watermark, text')
  assert.deepEqual(job.optimization, { provider: 'mock', model: 'mock-edit' })
  assert.ok(job.prompt.includes('girl wearing red dress'))
  assert.ok(!job.prompt.includes('char_trigger'))
  assert.equal(job.loras.some((lora) => lora.slot === 'character'), false)
  assert.equal(optimizerCalls.length, 1)
  assert.equal(optimizerCalls[0].text, '把外套换成红裙子')
  assert.equal(submittedWorkflow['12'].class_type, 'LoadImage')
  assert.ok(submittedWorkflow['12'].inputs.image.includes(jobId))
  assert.equal(submittedWorkflow['13'].class_type, 'VAEEncode')
  assert.equal(submittedWorkflow['9'].inputs.denoise, 0.5)
  assert.ok(submittedWorkflow['6'].inputs.text.includes('girl wearing red dress'))
  const written = await readFile(path.join(dir, 'input', submittedWorkflow['12'].inputs.image))
  assert.equal(written.toString(), 'source-bytes')
})

test('generation HTTP routes delegate to the generator and validate methods/payloads', async (t) => {
  const fakeGenerator = {
    start: async (text) => {
      assert.equal(text, 'hello')
      return 'job-1'
    },
    getJob: (id) => (id === 'job-1' ? { id: 'job-1', status: 'running', images: [] } : null),
    image: async (jobId, index) => ({ data: Buffer.from('PNGDATA'), mime: 'image/png', downloadName: 'Lu_20261227_120000_1.png' }),
  }
  const handler = createLoraApiHandler(null, { generator: fakeGenerator })
  const server = http.createServer((req, res) => handler(req, res))
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  t.after(() => new Promise((resolve) => server.close(resolve)))
  const base = `http://127.0.0.1:${server.address().port}/api/lora-picker-e96f84ac`

  let response = await fetch(`${base}/generate`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: 'hello' }) })
  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), { ok: true, jobId: 'job-1' })

  response = await fetch(`${base}/generate/status?id=job-1`)
  assert.equal(response.status, 200)
  assert.equal((await response.json()).job.status, 'running')
  response = await fetch(`${base}/generate/status?id=missing`)
  assert.equal(response.status, 404)
  response = await fetch(`${base}/generate`, { method: 'GET' })
  assert.equal(response.status, 405)
  assert.equal(response.headers.get('allow'), 'POST')

  response = await fetch(`${base}/generated-image?job=job-1&index=0`)
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('content-type'), 'image/png')
  assert.equal(await response.text(), 'PNGDATA')
  response = await fetch(`${base}/generated-image?job=job-1&index=0&download=1`)
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('content-disposition'), 'attachment; filename="Lu_20261227_120000_1.png"')
  response = await fetch(`${base}/generated-image?job=job-1&index=abc`)
  assert.equal(response.status, 400)
})

test('1girl+1boy scenes with a character LoRA get the separate-boy prompt structure and negatives', () => {
  const plan = composeGeneration({
    text: '1girl, 1boy, hetero, fellatio, blowjob, oral, kneeling, looking up',
    items: ITEMS,
    active: BASE_ACTIVE,
    seed: 7,
  })
  assert.equal(plan.heteroGuard, true)
  assert.equal(plan.turbo, false)
  assert.equal(plan.prompt, 'masterpiece, best quality, score_7, @style, 1girl, char_trigger, 1boy, original male character, adult male, human male, ordinary human, human ears, short black hair, dark eyes, masculine face, flat chest, toned male body, hetero, single scene, together, same room, only two people, fellatio, blowjob, oral, kneeling, looking up')
  assert.ok(plan.negative.includes('yaoi, futa, feminine male, cloned face, identical faces, animal ears on male, tail on male, split image, split screen'))
  assert.ok(!plan.negative.includes(',,'))
  assert.equal(plan.workflow['6'].inputs.text, plan.prompt)
  assert.equal(plan.workflow['7'].inputs.text, plan.negative)
  assert.ok(!plan.prompt.startsWith('masterpiece, best quality, score_7, @style, char_trigger'))

  const turboPlan = composeGeneration({
    text: '1girl, 1boy, hetero, cowgirl position, bouncing',
    items: ITEMS,
    active: { ...BASE_ACTIVE, style: null, accelerator: { filename: 'anima-turbo-lora-v0.2.safetensors', weight: 1 } },
    seed: 8,
  })
  assert.equal(turboPlan.heteroGuard, true)
  assert.equal(turboPlan.prompt, 'anime coloring, 1girl, char_trigger, 1boy, original male character, adult male, human male, ordinary human, human ears, short black hair, dark eyes, masculine face, flat chest, toned male body, hetero, single scene, together, same room, only two people, cowgirl position, bouncing')
})

test('hetero guard is skipped for solo scenes but always anchors the male in 1girl+1boy scenes', () => {
  const solo = composeGeneration({ text: '1girl, solo, smile', items: ITEMS, active: BASE_ACTIVE, seed: 9 })
  assert.equal(solo.heteroGuard, false)
  assert.ok(!solo.prompt.includes('\n\nboy: '))
  assert.ok(!solo.negative.includes('feminine male'))

  const noCharacter = composeGeneration({
    text: '1girl, 1boy, hetero, kiss',
    items: ITEMS,
    active: { ...BASE_ACTIVE, character: null },
    seed: 10,
  })
  assert.equal(noCharacter.heteroGuard, true)
  assert.ok(noCharacter.prompt.includes('1boy, original male character, adult male, human male, ordinary human, human ears, short black hair, dark eyes, masculine face, flat chest, toned male body, hetero, single scene, together, same room, only two people, kiss'))
  assert.ok(noCharacter.negative.includes('female face on male'))

  const custom = composeGeneration({
    text: '1girl, 1boy, hetero, kiss',
    items: ITEMS,
    active: { ...BASE_ACTIVE, character: null },
    seed: 10,
    boyAnchor: 'tall adult male, tanned skin, red eyes, short white hair, muscular',
  })
  assert.ok(custom.prompt.includes('1boy, tall adult male, tanned skin, red eyes, short white hair, muscular, hetero'))
  assert.ok(!custom.prompt.includes('short black hair'))
})

test('ComfyGenerator only accepts a loopback HTTP ComfyUI address', () => {
  assert.throws(() => new ComfyGenerator({ baseUrl: 'https://example.com', loraStore: null }), /loopback HTTP address/)
  assert.throws(() => new ComfyGenerator({ baseUrl: 'http://192.168.1.10:8188', loraStore: null }), /loopback HTTP address/)
  assert.doesNotThrow(() => new ComfyGenerator({ baseUrl: 'http://127.0.0.1:8188', loraStore: null }))
})

test('translateEditInstruction maps Chinese edit phrases to target tags, subject hints and negatives', () => {
  const outfit = translateEditInstruction('把她的外套换成白色宽松毛衣，背景换成樱花树下')
  assert.ok(outfit.tags.includes('girl wearing white loose sweater'))
  assert.ok(outfit.tags.includes('white loose sweater'))
  assert.ok(outfit.tags.includes('cherry blossom trees'))
  assert.ok(outfit.tags.includes('outdoors'))
  assert.ok(outfit.tags.includes('spring'))
  const retouch = translateEditInstruction('修图：让画面更清晰，去掉水印和文字，暖光')
  assert.ok(retouch.tags.some((tag) => tag.includes('sharp focus')))
  assert.ok(retouch.tags.includes('warm lighting'))
  assert.ok(retouch.negatives.includes('watermark'))
  assert.ok(retouch.negatives.includes('text'))
  const english = translateEditInstruction('make it brighter, snowy street')
  assert.ok(english.tags.includes('snow'))
  assert.ok(english.tags.includes('street'))
})

test('composeEditGeneration builds an Anima img2img workflow with denoise strength and skips the character LoRA', () => {
  const plan = composeEditGeneration({
    instruction: '把她的外套换成白色宽松毛衣，背景换成樱花树下',
    items: ITEMS,
    active: { ...BASE_ACTIVE, accelerator: { filename: 'anima-turbo-lora-v0.2.safetensors', weight: 1 } },
    seed: 42,
    strength: 0.62,
    inputFilename: 'lu_edit_x.png',
  })
  assert.equal(plan.mode, 'edit')
  assert.equal(plan.strength, 0.62)
  assert.equal(plan.turbo, true)
  assert.equal(plan.steps, 10)
  assert.equal(plan.cfg, 1)
  assert.equal(plan.workflow['12'].class_type, 'LoadImage')
  assert.equal(plan.workflow['12'].inputs.image, 'lu_edit_x.png')
  assert.equal(plan.workflow['14'].class_type, 'ImageScaleToMaxDimension')
  assert.equal(plan.workflow['14'].inputs.largest_size, 1216)
  assert.equal(plan.workflow['13'].class_type, 'VAEEncode')
  assert.deepEqual(plan.workflow['13'].inputs.pixels, ['14', 0])
  assert.equal(plan.workflow['9'].inputs.denoise, 0.62)
  assert.deepEqual(plan.workflow['9'].inputs.latent_image, ['13', 0])
  assert.equal(plan.loras.some((lora) => lora.slot === 'character'), false)
  assert.equal(plan.loras.some((lora) => lora.slot === 'style'), true)
  assert.ok(plan.prompt.includes('girl wearing white loose sweater'))
  assert.ok(plan.prompt.includes('same character, same pose, same composition, keep original face'))
  assert.ok(!plan.prompt.includes('char_trigger'))
  assert.ok(plan.workflow['6'].inputs.text.includes('girl wearing white loose sweater'))
  assert.equal(plan.workflow['11'].inputs.filename_prefix, 'Anima/LuEdit')
  const clamped = composeEditGeneration({ instruction: '修图', items: ITEMS, active: BASE_ACTIVE, seed: 42, strength: 99, inputFilename: 'x.png' })
  assert.equal(clamped.strength, 0.85)
  assert.equal(clamped.steps, 28)
  assert.equal(clamped.turbo, false)
  assert.throws(() => composeEditGeneration({ instruction: '   ', items: ITEMS, active: BASE_ACTIVE, inputFilename: 'x.png' }), (error) => error.code === 'empty-request')
})

test('composeEditGeneration uses LLM-optimized target prompt and negatives when provided', () => {
  const plan = composeEditGeneration({
    instruction: '把外套换成红裙子',
    items: ITEMS,
    active: BASE_ACTIVE,
    seed: 7,
    strength: 0.5,
    inputFilename: 'x.png',
    optimizedPrompt: 'girl wearing red dress, same character, same pose, same composition, keep original face',
    optimizedNegative: 'watermark, text, jacket',
  })
  assert.ok(plan.prompt.includes('girl wearing red dress'))
  assert.ok(plan.prompt.includes('same character, same pose, same composition, keep original face'))
  assert.ok(plan.negative.includes('watermark, text, jacket'))
  assert.ok(!plan.prompt.includes('char_trigger'))
})

test('runtime generator forwards configured model, VAE, CLIP and dimensions into classic and edit graphs', async () => {
  const generation = { model: 'custom-unet.safetensors', clip: 'custom-clip.safetensors', vae: 'custom-vae.safetensors', width: 1024, height: 768 }
  const plan = composeGeneration({ text: 'night street portrait', items: ITEMS, active: {}, seed: 5, generation })
  assert.deepEqual(plan.workflow['1'].inputs, { unet_name: 'custom-unet.safetensors', weight_dtype: 'default' })
  assert.equal(plan.workflow['3'].inputs.clip_name, 'custom-clip.safetensors')
  assert.equal(plan.workflow['4'].inputs.vae_name, 'custom-vae.safetensors')
  assert.equal(plan.workflow['5'].inputs.width, 1024); assert.equal(plan.workflow['5'].inputs.height, 768)
  const edit = composeEditGeneration({ instruction: '换成白色外套', items: ITEMS, active: {}, seed: 6, strength: 0.5, inputFilename: 'x.png', generation })
  assert.equal(edit.workflow['1'].inputs.unet_name, 'custom-unet.safetensors'); assert.equal(edit.workflow['3'].inputs.clip_name, 'custom-clip.safetensors'); assert.equal(edit.workflow['4'].inputs.vae_name, 'custom-vae.safetensors')
  assert.equal(edit.workflow['14'].inputs.largest_size, 1024)
  const dir = await mkdtemp(path.join(os.tmpdir(), 'lu-gen-'))
  const gen = new ComfyGenerator({ baseUrl: 'http://127.0.0.1:8199', loraStore: { inventory: async () => ({ items: ITEMS, active: {} }) }, launcher: { ensureRunning: async () => true }, optimizer: { optimizeGeneration: async () => ({ prompt: 'x' }) }, outputDir: dir, tempDir: dir, settings: generation, seed: 5 })
  let sent = null
  gen._run = (_job, wf) => { sent = wf }
  await gen.start('night street portrait')
  assert.equal(sent['1'].inputs.unet_name, 'custom-unet.safetensors'); assert.equal(sent['4'].inputs.vae_name, 'custom-vae.safetensors'); assert.equal(sent['5'].inputs.width, 1024); assert.equal(sent['5'].inputs.height, 768)
  await rm(dir, { recursive: true, force: true })
})
