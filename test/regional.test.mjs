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

// v1.5.0 policy: RS regional sampling is no longer used for two-person (1girl + 1boy)
// scenes. RS solo rows dropped the pose; RS rows with shared action tags duplicated
// partners (3-4 people). All hetero scenes now use one-pass hetero guard: girl anchor,
// locked male anchor, then every action tag at the end.

test('hetero scenes with a character LoRA use one-pass hetero guard instead of RS regional sampling', () => {
  const active = { ...BASE_ACTIVE, accelerator: { filename: 'anima-turbo-lora-v0.2.safetensors', weight: 1 } }
  const plan = composeGeneration({ text: HETERO_TEXT, items: ITEMS, active, seed: 4242, regional: true })
  assert.notEqual(plan.regional, true)
  assert.equal(plan.heteroGuard, true)
  assert.equal(plan.turbo, true)
  assert.equal(plan.width, undefined, 'classic workflow reports the configured 832x1216 resolution')
  assert.equal(plan.steps, 10)
  assert.equal(plan.cfg, 1)
  assert.equal(plan.samplerName, 'euler')
  assert.equal(plan.scheduler, 'simple')
  assert.equal(plan.seed, 4242)
  assert.deepEqual(plan.loras.map((lora) => lora.slot), ['accelerator', 'character', 'style'])

  const g = plan.workflow
  assert.equal(g['9'].class_type, 'KSampler')
  assert.equal(g['11'].class_type, 'SaveImage')
  assert.ok(!Object.values(g).some((node) => String(node.class_type).startsWith('RSMultiCharacter')), 'no RS nodes in the workflow')
  assert.ok(!plan.prompt.includes('[girl]'))

  // girl anchors first, then the isolated male block, then counts/setting/actions last.
  assert.match(plan.prompt, /^anime coloring, @style, 1girl, char_trigger, 1boy, original male character, adult male, human male, ordinary human, human ears, short black hair, dark eyes, masculine face, flat chest, toned male body, hetero, single scene, together, same room, only two people, /)
  const tail = plan.prompt.split('only two people, ')[1]
  for (const tag of ['standing', 'hug', 'bedroom', 'warm lighting', 'long brown hair', 'amber eyes', 'fox ears', 'white dress', 'short black hair', 'masculine', 'flat chest', 'black jacket']) {
    assert.ok(tail.includes(tag), 'action/scene tags belong at the end: ' + tag)
  }
  assert.ok(plan.negative.includes('feminine male'))
  assert.ok(plan.negative.includes('multiple boys'))
  assert.ok(plan.negative.includes('extra people'))
  assert.ok(plan.negative.includes('female face on male'))
  assert.ok(!plan.negative.includes(',,'))

  const globalLoaders = Object.values(g).filter((node) => node.class_type === 'LoraLoaderModelOnly')
  assert.deepEqual(globalLoaders.map((node) => node.inputs.lora_name), ['anima-turbo-lora-v0.2.safetensors', 'char.safetensors', 'style.safetensors'])
})

test('regional flag is ignored: solo stays unguarded, hetero is always guarded even without a character LoRA', () => {
  const disabled = composeGeneration({ text: HETERO_TEXT, items: ITEMS, active: BASE_ACTIVE, seed: 1, regional: false })
  assert.ok(!disabled.regional)
  assert.equal(disabled.heteroGuard, true)
  assert.equal(disabled.workflow['9'].class_type, 'KSampler')

  const solo = composeGeneration({ text: '1girl, solo, smile', items: ITEMS, active: BASE_ACTIVE, seed: 1, regional: true })
  assert.ok(!solo.regional)
  assert.equal(solo.heteroGuard, false)
  assert.equal(solo.workflow['9'].class_type, 'KSampler')
  assert.ok(!solo.prompt.includes('original male character'))

  const noCharacter = composeGeneration({ text: HETERO_TEXT, items: ITEMS, active: { ...BASE_ACTIVE, character: null }, seed: 1, regional: true })
  assert.ok(!noCharacter.regional)
  assert.equal(noCharacter.heteroGuard, true)
  assert.ok(noCharacter.prompt.includes('1boy, original male character, adult male, human male'))
  assert.ok(Object.values(noCharacter.workflow).every((node) => !String(node.class_type).startsWith('RSMultiCharacter')))

  const slow = composeGeneration({ text: '1girl, 1boy, hetero, kiss', items: ITEMS, active: BASE_ACTIVE, seed: 1, regional: true })
  assert.ok(!slow.regional)
  assert.equal(slow.turbo, false)
  assert.equal(slow.steps, 28)
  assert.equal(slow.cfg, 5)
  assert.equal(slow.samplerName, 'euler_ancestral')
  assert.ok(slow.prompt.endsWith('only two people, kiss'))
})

test('ComfyGenerator never queries RS for hetero scenes and always runs the classic KSampler workflow', async (t) => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'lora-picker-regional-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const outputDir = path.join(dir, 'output')
  await mkdir(path.join(outputDir, 'Anima'), { recursive: true })
  const active = { ...BASE_ACTIVE, accelerator: { filename: 'anima-turbo-lora-v0.2.safetensors', weight: 1 } }
  const loraStore = { inventory: async () => ({ items: ITEMS, active }) }
  const optimizer = { optimizeGeneration: async () => ({ prompt: HETERO_TEXT, provider: 'mock', model: 'mock' }) }

  class StubGenerator extends ComfyGenerator {
    constructor(options) { super(options); this.workflows = []; this.objectInfoCalls = 0 }
    async _request(endpoint, options = {}) {
      if (endpoint.startsWith('/object_info/')) { this.objectInfoCalls += 1; return { RSMultiCharacterProgressiveSampler: { input: {} } } }
      if (endpoint === '/prompt') {
        const workflow = JSON.parse(options.body).prompt
        this.workflows.push(workflow)
        return { prompt_id: 'prompt-' + this.workflows.length }
      }
      if (endpoint.startsWith('/history/')) {
        const promptId = endpoint.slice('/history/'.length)
        return { [promptId]: { status: { completed: true, status_str: 'success' }, outputs: { '11': { images: [{ filename: 'out.png', subfolder: 'Anima', type: 'output' }] } } } }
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

  // 1. Default (regional requested) -> classic workflow, RS object_info is never probed.
  const withRS = new StubGenerator({ ...base })
  const job = await run(withRS, '1girl, 1boy, hetero, hug', { regional: true })
  assert.equal(job.status, 'done', JSON.stringify(job.error))
  assert.equal(job.regional, false)
  const wf = withRS.workflows[0]
  assert.equal(wf['9'].class_type, 'KSampler')
  assert.equal(wf['9'].inputs.seed, 99)
  assert.ok(wf['6'].inputs.text.includes('hug'))
  assert.equal(wf['30'], undefined)
  assert.ok(Object.values(wf).some((node) => node.class_type === 'LoraLoaderModelOnly' && node.inputs.lora_name === 'char.safetensors'))
  assert.equal(withRS.objectInfoCalls, 0)

  // 2. Forced classic behaves identically.
  const forced = new StubGenerator({ ...base })
  const jobClassic = await run(forced, '1girl, 1boy, hetero, hug', { regional: false })
  assert.equal(jobClassic.regional, false)
  assert.equal(forced.objectInfoCalls, 0)
  assert.equal(forced.workflows[0]['9'].class_type, 'KSampler')
  assert.equal(forced.workflows[0]['30'], undefined)
})
