import test from 'node:test'
import assert from 'node:assert/strict'
import os from 'node:os'
import path from 'node:path'
import { mkdir, mkdtemp, rm } from 'node:fs/promises'
import { ComfyGenerator, composeGeneration } from '../lib/generate.js'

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
const HETERO_TEXT = '1girl, 1boy, hetero, standing, hug, bedroom, warm lighting, long brown hair, amber eyes, fox ears, white dress, short black hair, dark eyes, masculine, flat chest, black jacket'

test('regional compose routes the character LoRA to the girl region only and keeps shared LoRAs global', () => {
  const active = { ...BASE_ACTIVE, accelerator: { filename: 'anima-turbo-lora-v0.2.safetensors', weight: 1 } }
  const plan = composeGeneration({ text: HETERO_TEXT, items: ITEMS, active, seed: 4242, regional: true })
  assert.equal(plan.regional, true)
  assert.equal(plan.heteroGuard, true)
  assert.equal(plan.turbo, true)
  assert.equal(plan.width, 768)
  assert.equal(plan.height, 1024)
  assert.equal(plan.steps, 10)
  assert.equal(plan.cfg, 1)
  assert.equal(plan.samplerName, 'euler')
  assert.equal(plan.scheduler, 'simple')
  assert.equal(plan.seed, 4242)
  assert.deepEqual(plan.loras.map((lora) => lora.slot), ['accelerator', 'character', 'style'])

  const g = plan.workflow
  const sampler = g['30']
  assert.equal(sampler.class_type, 'RSMultiCharacterProgressiveSampler')
  assert.equal(sampler.inputs.start_scale, 0.7)
  assert.equal(sampler.inputs.width, 768)
  assert.equal(sampler.inputs.height, 1024)
  assert.equal(sampler.inputs.autosave, false)
  assert.equal(sampler.inputs.layout_method, 'regional')
  assert.equal(sampler.inputs.initial_spatial_separation, 0.99)
  assert.equal(sampler.inputs.initial_character_gain, 2.0)
  assert.equal(sampler.inputs.region_feather, 0.02)
  assert.deepEqual(sampler.inputs.character_pipe, ['7', 0])
  assert.deepEqual(sampler.inputs.clip, ['3', 0])
  assert.deepEqual(sampler.inputs.vae, ['4', 0])
  assert.equal(g['31'].class_type, 'SaveImage')
  assert.deepEqual(g['31'].inputs.images, ['30', 0])

  const prompts = g['2']
  assert.equal(prompts.class_type, 'RSMultiCharacterPrompts')
  assert.equal(prompts.inputs.character_count, 2)
  assert.equal(prompts.inputs.character1_x, 0.66)
  assert.equal(prompts.inputs.character1_y, 0.55)
  assert.equal(prompts.inputs.character2_x, 0.34)
  assert.equal(prompts.inputs.character2_y, 0.5)
  assert.match(prompts.inputs.character1, /^1girl, char_trigger/)
  assert.ok(prompts.inputs.character1.includes('long brown hair'))
  assert.ok(prompts.inputs.character1.includes('white dress'))
  assert.ok(prompts.inputs.character1.includes('fox ears'))
  assert.ok(prompts.inputs.character1.includes('amber eyes'))
  assert.ok(!prompts.inputs.character1.includes('black jacket'))
  assert.match(prompts.inputs.character2, /^1boy, adult male/)
  assert.ok(prompts.inputs.character2.includes('short black hair'))
  assert.ok(prompts.inputs.character2.includes('original male character'))
  assert.ok(prompts.inputs.character2.includes('masculine'))
  assert.ok(prompts.inputs.character2.includes('flat chest'))
  assert.ok(!prompts.inputs.character2.includes('dress'))
  assert.equal(prompts.inputs.character3, '')
  assert.equal(prompts.inputs.character10_enable, true)

  // The shared scene prompt carries setting/actions/counts, never the girl trigger or her gendered tags.
  assert.ok(sampler.inputs.prompt.includes('bedroom'))
  assert.ok(sampler.inputs.prompt.includes('warm lighting'))
  assert.ok(sampler.inputs.prompt.includes('hug'))
  assert.ok(sampler.inputs.prompt.includes('only two people'))
  assert.ok(!sampler.inputs.prompt.includes('char_trigger'))
  assert.ok(!sampler.inputs.prompt.includes('white dress'))
  assert.ok(!sampler.inputs.prompt.includes('short black hair'))
  assert.ok(!sampler.inputs.prompt.includes('fox ears'))
  assert.ok(!sampler.inputs.prompt.includes('amber eyes'))
  assert.ok(plan.negative.includes('feminine male'))
  assert.ok(plan.negative.includes('multiple boys'))
  assert.ok(plan.negative.includes('partial figure'))
  assert.ok(!plan.negative.includes(',,'))

  const perChar = g['6']
  assert.equal(perChar.class_type, 'RSMultiCharacterLoRA')
  assert.equal(perChar.inputs.lora_application_mode, 'normal')
  assert.deepEqual(perChar.inputs.building_pipe, ['2', 0])
  assert.equal(perChar.inputs.character1_lora, 'char.safetensors')
  assert.equal(perChar.inputs.character1_lora_strength, 0.85)
  assert.equal(perChar.inputs.character1_lora_clip_strength, 0.85)
  assert.equal(perChar.inputs.character2_lora, 'None')
  assert.equal(g['7'].class_type, 'RSMultiCharacterFinalize')
  assert.deepEqual(g['7'].inputs.building_pipe, ['6', 0])

  // Character LoRA must NOT appear anywhere in the shared model chain; turbo then style stay global.
  const globalLoaders = Object.values(g).filter((node) => node.class_type === 'LoraLoaderModelOnly')
  assert.deepEqual(globalLoaders.map((node) => node.inputs.lora_name), ['anima-turbo-lora-v0.2.safetensors', 'style.safetensors'])
  assert.deepEqual(g['40'].inputs.model, ['1', 0])
  assert.deepEqual(g['41'].inputs.model, ['40', 0])
  assert.deepEqual(sampler.inputs.model, ['41', 0])
  assert.equal(g['1'].class_type, 'UNETLoader')
  assert.equal(g['5'], undefined, 'regional workflow must not create the legacy EmptyLatentImage/KSampler chain')
  assert.equal(g['9'], undefined)
})

test('regional mode is skipped when disabled, for solo scenes, or without a character LoRA', () => {
  const disabled = composeGeneration({ text: HETERO_TEXT, items: ITEMS, active: BASE_ACTIVE, seed: 1, regional: false })
  assert.ok(!disabled.regional)
  assert.equal(disabled.workflow['30'], undefined)
  assert.equal(disabled.workflow['9'].class_type, 'KSampler')
  assert.ok(disabled.workflow['20'].inputs.lora_name === 'char.safetensors', 'legacy mode keeps the global character LoRA')

  const solo = composeGeneration({ text: '1girl, solo, smile', items: ITEMS, active: BASE_ACTIVE, seed: 1, regional: true })
  assert.ok(!solo.regional)
  assert.equal(solo.workflow['30'], undefined)

  const noCharacter = composeGeneration({ text: HETERO_TEXT, items: ITEMS, active: { ...BASE_ACTIVE, character: null }, seed: 1, regional: true })
  assert.ok(!noCharacter.regional)
  assert.equal(noCharacter.workflow['30'], undefined)

  // Non-turbo regional keeps legacy sampling settings and uses a gentler progressive start scale.
  const slow = composeGeneration({ text: '1girl, 1boy, hetero, kiss', items: ITEMS, active: BASE_ACTIVE, seed: 1, regional: true })
  assert.equal(slow.regional, true)
  assert.equal(slow.turbo, false)
  assert.equal(slow.steps, 28)
  assert.equal(slow.cfg, 5)
  assert.equal(slow.samplerName, 'euler_ancestral')
  assert.equal(slow.workflow['30'].inputs.start_scale, 0.85)
})

test('ComfyGenerator uses the RS workflow when available and silently falls back to the classic workflow when missing', async (t) => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'lora-picker-regional-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const outputDir = path.join(dir, 'output')
  await mkdir(path.join(outputDir, 'Anima'), { recursive: true })
  const active = { ...BASE_ACTIVE, accelerator: { filename: 'anima-turbo-lora-v0.2.safetensors', weight: 1 } }
  const loraStore = { inventory: async () => ({ items: ITEMS, active }) }
  const optimizer = { optimizeGeneration: async () => ({ prompt: HETERO_TEXT, provider: 'mock', model: 'mock' }) }

  class StubGenerator extends ComfyGenerator {
    constructor(options) { super(options); this.workflows = []; this.objectInfoCalls = 0; this.rsAvailable = options.rsAvailable }
    async _request(endpoint, options = {}) {
      if (endpoint === '/object_info/RSMultiCharacterProgressiveSampler') {
        this.objectInfoCalls += 1
        return this.rsAvailable ? { RSMultiCharacterProgressiveSampler: { input: {} } } : {}
      }
      if (endpoint === '/prompt') {
        const workflow = JSON.parse(options.body).prompt
        this.workflows.push(workflow)
        return { prompt_id: 'prompt-' + this.workflows.length }
      }
      if (endpoint.startsWith('/history/')) {
        const promptId = endpoint.slice('/history/'.length)
        return { [promptId]: { status: { completed: true, status_str: 'success' }, outputs: { '31': { images: [{ filename: 'out.png', subfolder: 'Anima', type: 'output' }] } } } }
      }
      throw new Error('unexpected endpoint ' + endpoint)
    }
  }

  async function run(generator, text, options) {
    const jobId = await generator.start(text, options)
    let job = generator.getJob(jobId)
    for (let i = 0; i < 200 && job.status !== 'done' && job.status !== 'error'; i += 1) {
      await new Promise((resolve) => setTimeout(resolve, 15))
      job = generator.getJob(jobId)
    }
    return job
  }
  const base = { loraStore, optimizer, autoStartComfy: false, outputDir, tempDir: path.join(dir, 'temp'), lastResultFile: path.join(dir, 'last.json'), seed: 99 }

  // 1. RS installed -> regional workflow, job shows regional + 768x1024.
  const withRS = new StubGenerator({ ...base, rsAvailable: true })
  const jobRS = await run(withRS, '1girl, 1boy, hetero, hug', { regional: true })
  assert.equal(jobRS.status, 'done', JSON.stringify(jobRS.error))
  assert.equal(jobRS.regional, true)
  assert.equal(jobRS.width, 768)
  assert.equal(jobRS.height, 1024)
  const wf = withRS.workflows[0]
  assert.equal(wf['30'].class_type, 'RSMultiCharacterProgressiveSampler')
  assert.equal(wf['30'].inputs.seed, 99)
  assert.ok(wf['30'].inputs.prompt.includes('hug'))
  assert.match(jobRS.prompt, /^\[girl\] 1girl, char_trigger/)
  assert.match(jobRS.prompt, /\[boy\] 1boy, adult male/)
  assert.ok(!Object.values(wf).some((node) => node.class_type === 'LoraLoaderModelOnly' && node.inputs.lora_name === 'char.safetensors'))
  assert.equal(withRS.objectInfoCalls, 1)

  // 2. Forced classic mode never queries RS.
  const forced = new StubGenerator({ ...base, rsAvailable: true })
  const jobClassic = await run(forced, '1girl, 1boy, hetero, hug', { regional: false })
  assert.equal(jobClassic.regional, false)
  assert.equal(jobClassic.width, 832)
  assert.equal(forced.objectInfoCalls, 0)
  assert.equal(forced.workflows[0]['9'].class_type, 'KSampler')
  assert.ok(Object.values(forced.workflows[0]).some((node) => node.class_type === 'LoraLoaderModelOnly' && node.inputs.lora_name === 'char.safetensors'))

  // 3. RS not installed -> default auto mode falls back to classic KSampler workflow and reports regional=false.
  const withoutRS = new StubGenerator({ ...base, rsAvailable: false })
  const jobFallback = await run(withoutRS, '1girl, 1boy, hetero, hug')
  assert.equal(jobFallback.status, 'done', JSON.stringify(jobFallback.error))
  assert.equal(jobFallback.regional, false)
  assert.equal(jobFallback.width, 832)
  assert.equal(withoutRS.workflows[0]['9'].class_type, 'KSampler')
  assert.equal(withoutRS.workflows[0]['30'], undefined)
  assert.equal(withoutRS.objectInfoCalls, 1)
})
