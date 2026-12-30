import test from 'node:test'
import assert from 'node:assert/strict'
import os from 'node:os'
import path from 'node:path'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { CharacterStore, applyAnchorGuard, buildAnchors } from '../lib/characters.js'
import { ComfyGenerator, composeGeneration } from '../lib/generate.js'

async function fixture(t) {
  const root = await mkdtemp(path.join(os.tmpdir(), 'lu-characters-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const src = path.join(root, 'v6', 'presets')
  const dataDir = path.join(root, 'data')
  await mkdir(path.join(src, 'thumbs'), { recursive: true })
  await writeFile(path.join(src, 'anima_v4_characters.json'), JSON.stringify({
    characters: [
      { tag: 'amiya_(arknights)', name: 'amiya (arknights)', zh: '阿米娅', work: 'arknights', trigger: 'amiya, arknights', pop: 7150, hair: 'brown', eyes: 'blue', tags: ['1girl', 'rabbit ears'], thumb: 'amiya_arknights' },
      { tag: 'test_hero', name: 'test hero', zh: '测试英雄', work: 'test work', trigger: 'test hero, test work', pop: 10, hair: 'black', eyes: 'red', tags: [], thumb: 'test_hero' },
    ],
    works: [{ id: 'arknights', zh: '明日方舟' }, { id: 'test work', zh: '测试作品' }],
  }))
  await writeFile(path.join(src, 'char_feat.json'), JSON.stringify({ feats: { 'amiya_(arknights)': { extras: ['rabbit ears'], drop: ['hair_acc'] } } }))
  await writeFile(path.join(src, 'char_hair_style.json'), JSON.stringify({ styles: { 'amiya_(arknights)': { hair_len: 'medium hair', hair_tie: 'none', hair_curl: 'straight hair', hair_acc: 'rabbit ears' } } }))
  await writeFile(path.join(src, 'char_level_cap.json'), JSON.stringify({ caps: { test_hero: 1 } }))
  await writeFile(path.join(src, 'thumbs', 'amiya_arknights.webp'), Buffer.from('RIFFxxxxWEBP-demo'))
  const inventory = {
    items: [
      { filename: 'amiya_arknights.safetensors', title: '阿米娅 Amiya', slot: 'character', weight: 0.85, triggers: ['amiya_arknights, 1girl'] },
      { filename: 'style.safetensors', title: '画风', slot: 'style', weight: 0.7, triggers: ['@style'] },
    ],
    active: { character: null, style: { filename: 'style.safetensors', weight: 0.7 }, accelerator: null },
  }
  const loraStore = { async inventory() { return inventory } }
  const store = new CharacterStore({ dataDir, sourceDirs: [src], apiBase: '/api/test', loraStore })
  return { root, src, dataDir, inventory, loraStore, store }
}

test('buildAnchors merges trigger, appearance, hair style and curated extras without duplicates', () => {
  const anchors = buildAnchors({ trigger: 'amiya, arknights', hair: 'brown', eyes: 'blue' },
    { extras: ['rabbit ears'], drop: ['hair_acc'] },
    { hair_len: 'medium hair', hair_tie: 'none', hair_curl: 'straight hair', hair_acc: 'rabbit ears' })
  assert.deepEqual(anchors.anchors, ['amiya', 'arknights', 'brown hair', 'blue eyes', 'medium hair', 'straight hair', 'rabbit ears'])
  assert.equal(anchors.strength, 'strong')
  assert.deepEqual(anchors.drop, ['hair_acc'])
})

test('CharacterStore imports a snapshot, copies thumbnails and keeps per-character candidates', async (t) => {
  const { store, dataDir } = await fixture(t)
  const catalog = await store.refresh()
  assert.equal(catalog.total, 2)
  assert.equal(catalog.stats.thumbsTotal, 1)
  const amiya = catalog.characters.find((c) => c.id === 'amiya_(arknights)')
  assert.deepEqual(amiya.anchors, ['amiya', 'arknights', 'brown hair', 'blue eyes', 'medium hair', 'straight hair', 'rabbit ears'])
  assert.equal(amiya.strength, 'strong')
  assert.equal(amiya.levelCap, null)
  assert.deepEqual(amiya.candidates.map((c) => c.filename), ['amiya_arknights.safetensors'])
  assert.equal(catalog.characters.find((c) => c.id === 'test_hero').levelCap, 1)
  assert.equal(catalog.works[0].count, 1)
  const thumb = await store.readThumb('amiya_arknights.webp')
  assert.equal(thumb.mime, 'image/webp')
  await assert.rejects(() => store.readThumb('../catalog.json'))

  const list = await store.list({ q: '阿米', pageSize: 1 })
  assert.equal(list.total, 1)
  assert.equal(list.items[0].hasLora, false, 'an unconfirmed candidate never makes hasLora true')
  assert.equal(list.items[0].candidateCount, 1)
  assert.equal(list.counts.withLora, 0)
  const byWork = await store.list({ work: 'arknights' })
  assert.equal(byWork.total, 1)
  const pending = await store.list({ lora: 'candidates' })
  assert.equal(pending.total, 1)
  assert.ok(await store.list({ pageSize: 1 }))
  void dataDir
})

test('identity resolution: manual LoRA > confirmed auto LoRA > anchors; prompt mode forces anchors', async (t) => {
  const { store, inventory } = await fixture(t)
  await store.refresh()
  await store.setIdentity({ mode: 'auto', characterId: 'amiya_(arknights)' })
  let resolved = await store.resolveIdentity({ inventory })
  assert.equal(resolved.kind, 'prompt')
  assert.equal(resolved.source, 'no-lora')
  assert.match(resolved.anchorText, /^amiya, arknights, brown hair, blue eyes/)

  const link = await store.linkAction({ characterId: 'amiya_(arknights)', filename: 'amiya_arknights.safetensors', action: 'confirm' })
  assert.equal(link.ok, true)
  assert.equal(link.weight, 0.85)
  resolved = await store.resolveIdentity({ inventory })
  assert.equal(resolved.kind, 'lora')
  assert.equal(resolved.source, 'auto')
  assert.equal(resolved.filename, 'amiya_arknights.safetensors')
  assert.equal(resolved.weight, 0.85)

  await store.setIdentity({ weight: 0.6 })
  resolved = await store.resolveIdentity({ inventory })
  assert.equal(resolved.weight, 0.6, 'auto weight overrides the catalogue default')

  await store.setIdentity({ mode: 'prompt' })
  resolved = await store.resolveIdentity({ inventory })
  assert.equal(resolved.kind, 'prompt')
  assert.equal(resolved.source, 'forced-prompt')

  await store.setIdentity({ mode: 'auto' })
  inventory.active = { ...inventory.active, character: { filename: 'amiya_arknights.safetensors', weight: 1.1 } }
  resolved = await store.resolveIdentity({ inventory })
  assert.equal(resolved.kind, 'lora')
  assert.equal(resolved.source, 'manual')
  assert.equal(resolved.weight, 1.1)

  inventory.active = { ...inventory.active, character: null }
  await store.setIdentity({ mode: 'off' })
  resolved = await store.resolveIdentity({ inventory })
  assert.equal(resolved.kind, 'none')
  assert.equal(resolved.mode, 'off')

  await store.setIdentity({ mode: 'auto' })
  await store.linkAction({ characterId: 'amiya_(arknights)', filename: 'amiya_arknights.safetensors', action: 'remove' })
  resolved = await store.resolveIdentity({ inventory })
  assert.equal(resolved.kind, 'prompt')
  const detail = await store.detail('amiya_(arknights)')
  assert.equal(detail.loras.length, 0)
  assert.equal(detail.candidates.length, 0, 'an explicitly rejected candidate is not offered again')
})

test('composeGeneration carries prompt anchors without a character LoRA node, while auto LoRA adds the chosen node', () => {
  const items = [
    { filename: 'char.safetensors', title: '别的角色', slot: 'character', triggers: ['other_trigger'], weight: 0.9 },
    { filename: 'style.safetensors', title: '画风', slot: 'style', triggers: ['@style'], weight: 0.7 },
  ]
  const active = { character: null, style: { filename: 'style.safetensors', weight: 0.7 }, accelerator: null }
  const promptIdentity = { kind: 'prompt', source: 'no-lora', displayName: '阿米娅', anchors: ['amiya', 'arknights', 'brown hair', 'blue eyes', 'rabbit ears'], anchorText: 'amiya, arknights, brown hair, blue eyes, rabbit ears' }
  const promptPlan = composeGeneration({ text: 'smiling, rooftop', items, active, seed: 5, regional: false, identity: promptIdentity })
  assert.equal(promptPlan.prompt, 'masterpiece, best quality, score_7, @style, amiya, arknights, brown hair, blue eyes, rabbit ears, smiling, rooftop')
  assert.deepEqual(promptPlan.loras.map((l) => l.slot), ['style'], 'no character LoRA node in prompt mode')
  assert.equal(promptPlan.identity.kind, 'prompt')

  const loraIdentity = { kind: 'lora', source: 'auto', filename: 'char.safetensors', weight: 0.6, displayName: '阿米娅' }
  const loraPlan = composeGeneration({ text: 'smiling', items, active, seed: 5, regional: false, identity: loraIdentity })
  assert.deepEqual(loraPlan.loras.map((l) => [l.slot, l.weight]), [['character', 0.6], ['style', 0.7]])
  assert.equal(loraPlan.workflow['20'].inputs.lora_name, 'char.safetensors')
  assert.equal(loraPlan.workflow['21'].inputs.lora_name, 'style.safetensors')
  assert.ok(loraPlan.prompt.includes('other_trigger'), 'character LoRA uses its trigger as before')
  assert.equal(loraPlan.identity.filename, 'char.safetensors')

  // Existing callers without identity keep the old character trigger exactly.
  const legacy = composeGeneration({ text: 'smiling', items, active: { ...active, character: { filename: 'char.safetensors', weight: 0.9 } }, seed: 5 })
  assert.equal(legacy.prompt, 'masterpiece, best quality, score_7, @style, other_trigger, smiling')
})

test('applyAnchorGuard strips contradictory LLM-added hair/eye/hair-length tags but keeps other tags', () => {
  const identity = { kind: 'prompt', anchors: ['amiya', 'arknights', 'brown hair', 'blue eyes', 'medium hair', 'straight hair', 'rabbit ears'] }
  const out = applyAnchorGuard('1girl, solo, blue hair, red eyes, very long hair, brown hair, smiling, rooftop, rabbit ears', identity)
  // Anchors are re-inserted by composeGeneration, so the guard removes duplicates too.
  assert.equal(out, '1girl, solo, smiling, rooftop')
  // nothing is altered when there is no identity or it is a LoRA identity
  assert.equal(applyAnchorGuard('blue hair, smiling', null), 'blue hair, smiling')
  assert.equal(applyAnchorGuard('blue hair, smiling', { kind: 'lora', anchors: ['brown hair'] }), 'blue hair, smiling')
})

test('ComfyGenerator injects prompt anchors, guards optimized text, records identity, and switches to the confirmed LoRA in auto mode', async (t) => {
  const { store, loraStore, inventory, dataDir } = await fixture(t)
  await store.refresh()
  await store.setIdentity({ mode: 'prompt', characterId: 'amiya_(arknights)' })
  await store.linkAction({ characterId: 'amiya_(arknights)', filename: 'amiya_arknights.safetensors', action: 'confirm' })
  const outputDir = path.join(dataDir, 'output')
  await mkdir(path.join(outputDir, 'Anima'), { recursive: true })
  await writeFile(path.join(outputDir, 'Anima', 'out.png'), Buffer.from([0x89, 0x50, 0x4e, 0x47, 1, 2, 3, 4]))
  const historyCalls = []
  const historyStore = { add: async (job) => { historyCalls.push(job) } }
  const optimizer = { optimizeGeneration: async () => ({ prompt: 'blue hair, red eyes, very long hair, smiling, rooftop', provider: 'mock', model: 'mock' }) }
  class StubGenerator extends ComfyGenerator {
    constructor(options) { super(options); this.workflow = null; this.counter = 0 }
    async _request(endpoint, options) {
      if (endpoint === '/prompt') { this.workflow = JSON.parse(options.body).prompt; this.counter += 1; return { prompt_id: `prompt-${this.counter}` } }
      if (endpoint.startsWith('/history/')) {
        const id = endpoint.slice('/history/'.length)
        const files = { 'prompt-1': 'out.png', 'prompt-2': 'out.png' }
        return { [id]: { status: { completed: true, status_str: 'success' }, outputs: { 11: { images: [{ filename: files[id], subfolder: 'Anima', type: 'output' }] } } } }
      }
      throw new Error('unexpected endpoint ' + endpoint)
    }
  }
  const generator = new StubGenerator({ loraStore, characterStore: store, historyStore, optimizer, autoStartComfy: false, outputDir, tempDir: path.join(dataDir, 'temp'), lastResultFile: path.join(dataDir, 'last.json'), seed: 7 })
  async function run() {
    const id = await generator.start('smiling on a rooftop')
    let job = generator.getJob(id)
    for (let i = 0; i < 200 && job.status !== 'done' && job.status !== 'error'; i += 1) { await new Promise((r) => setTimeout(r, 10)); job = generator.getJob(id) }
    return job
  }
  const first = await run()
  assert.equal(first.status, 'done')
  assert.equal(first.identity.kind, 'prompt')
  assert.equal(first.identity.source, 'forced-prompt')
  assert.equal(first.identity.displayName, '阿米娅')
  assert.ok(first.prompt.includes('amiya, arknights, brown hair, blue eyes, medium hair, straight hair, rabbit ears'))
  assert.ok(first.prompt.includes('smiling, rooftop'))
  assert.ok(!first.prompt.includes('blue hair'), 'LLM-invented hair colour is removed for the anchored character')
  assert.ok(!first.prompt.includes('red eyes'))
  assert.ok(!first.prompt.includes('very long hair'))
  assert.ok(!Object.values(generator.workflow).some((node) => node.class_type === 'LoraLoaderModelOnly' && node.inputs.lora_name === 'amiya_arknights.safetensors'))
  assert.equal(historyCalls[0].identity.kind, 'prompt')

  await store.setIdentity({ mode: 'auto' })
  const second = await run()
  assert.equal(second.status, 'done')
  assert.equal(second.identity.kind, 'lora')
  assert.equal(second.identity.source, 'auto')
  assert.equal(second.identity.filename, 'amiya_arknights.safetensors')
  assert.ok(Object.values(generator.workflow).some((node) => node.class_type === 'LoraLoaderModelOnly' && node.inputs.lora_name === 'amiya_arknights.safetensors' && node.inputs.strength_model === 0.85))
  assert.ok(second.prompt.includes('amiya_arknights'), 'the LoRA trigger is used on the auto LoRA path')
  assert.equal(historyCalls[1].identity.kind, 'lora')
  void inventory
})

test('getActiveJob exposes a running job so a remounted panel can resume polling', async (t) => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'lu-active-job-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const outputDir = path.join(dir, 'output')
  await mkdir(path.join(outputDir, 'Anima'), { recursive: true })
  await writeFile(path.join(outputDir, 'Anima', 'out.png'), Buffer.from([0x89, 0x50, 0x4e, 0x47, 1, 2, 3, 4]))
  const loraStore = { inventory: async () => ({ items: [], active: { character: null, style: null, accelerator: null } }) }
  const optimizer = { optimizeGeneration: async () => ({ prompt: 'smiling', provider: 'mock', model: 'mock' }) }
  let release
  const gate = new Promise((resolve) => { release = resolve })
  class GateGenerator extends ComfyGenerator {
    async _request(endpoint) {
      if (endpoint === '/prompt') { await gate; return { prompt_id: 'prompt-active' } }
      if (endpoint === '/history/prompt-active') {
        return { 'prompt-active': { status: { completed: true, status_str: 'success' }, outputs: { 11: { images: [{ filename: 'out.png', subfolder: 'Anima', type: 'output' }] } } } }
      }
      throw new Error('unexpected endpoint ' + endpoint)
    }
  }
  const generator = new GateGenerator({ loraStore, optimizer, autoStartComfy: false, outputDir, tempDir: path.join(dir, 'temp'), lastResultFile: path.join(dir, 'last.json'), seed: 3 })
  assert.equal(generator.getActiveJob(), null)
  const id = await generator.start('smiling')
  let active = generator.getActiveJob()
  for (let i = 0; i < 50 && (!active || active.id !== id); i += 1) { await new Promise((r) => setTimeout(r, 5)); active = generator.getActiveJob() }
  assert.ok(active, 'active job is discoverable while ComfyUI is still running it')
  assert.equal(active.id, id)
  assert.equal(active.status, 'running')
  release()
  for (let i = 0; i < 100 && generator.getJob(id).status !== 'done'; i += 1) await new Promise((r) => setTimeout(r, 5))
  assert.equal(generator.getJob(id).status, 'done')
  assert.equal(generator.getActiveJob(), null, 'no active job once it finished')
})

test('prompt-anchor identity ignores the regional toggle: single-pass hetero guard keeps girl anchors, a locked male block and the pose tags', () => {
  const items = [
    { filename: 'style.safetensors', title: '画风', slot: 'style', triggers: ['@style'], weight: 0.7 },
    { filename: 'anima-turbo-lora-v0.2.safetensors', title: 'Turbo', slot: 'accelerator', triggers: [], weight: 1 },
  ]
  const active = { character: null, style: { filename: 'style.safetensors', weight: 0.7 }, accelerator: { filename: 'anima-turbo-lora-v0.2.safetensors', weight: 1 } }
  const identity = { kind: 'prompt', source: 'no-lora', displayName: '琪露诺', anchors: ['cirno', 'touhou', 'blue hair', 'blue eyes', 'short hair'], anchorText: 'cirno, touhou, blue hair, blue eyes, short hair' }
  const text = '1girl, 1boy, hetero, missionary, vaginal sex, penis inside pussy, lying on back, spread legs, male on top, from above, crying, nude'
  const plan = composeGeneration({ text, items, active, seed: 11, regional: true, identity })
  assert.equal(plan.heteroGuard, true)
  assert.notEqual(plan.regional, true, 'prompt-anchor identity has no LoRA to isolate and must not use RS regional sampling')
  assert.equal(plan.workflow['9'].class_type, 'KSampler')
  assert.equal(plan.prompt, 'anime coloring, @style, 1girl, cirno, touhou, blue hair, blue eyes, short hair, 1boy, original male character, adult male, human male, ordinary human, human ears, short black hair, dark eyes, masculine face, flat chest, toned male body, hetero, single scene, together, same room, only two people, missionary, vaginal sex, penis inside pussy, lying on back, spread legs, male on top, from above, crying, nude')
  assert.ok(plan.negative.includes('multiple boys') && plan.negative.includes('extra people') && plan.negative.includes('female face on male'))
  assert.deepEqual(plan.loras.map((l) => l.slot), ['accelerator', 'style'], 'prompt identity must not add a character LoRA node')
  assert.ok(!Object.values(plan.workflow).some((node) => String(node.class_type).startsWith('RSMultiCharacter')), 'no RS sampler for a prompt-only identity')

  const custom = composeGeneration({ text, items, active, seed: 12, regional: true, identity, boyAnchor: 'tall adult male, tanned skin, red eyes, short white hair, muscular' })
  assert.ok(custom.prompt.includes('1boy, tall adult male, tanned skin, red eyes, short white hair, muscular, hetero, single scene, together, same room, only two people, missionary'))
  assert.ok(!custom.prompt.includes('short black hair'))
  assert.ok(custom.prompt.endsWith('from above, crying, nude'))
})

test('a real character LoRA in a hetero scene also uses single-pass hetero guard (RS regional is disabled for two-person scenes)', () => {
  const items = [
    { filename: 'char.safetensors', title: '角色', slot: 'character', triggers: ['alpha_trigger, 1girl'], weight: 0.85 },
    { filename: 'style.safetensors', title: '画风', slot: 'style', triggers: ['@style'], weight: 0.7 },
    { filename: 'anima-turbo-lora-v0.2.safetensors', title: 'Turbo', slot: 'accelerator', triggers: [], weight: 1 },
  ]
  const active = { character: { filename: 'char.safetensors', weight: 0.85 }, style: { filename: 'style.safetensors', weight: 0.7 }, accelerator: { filename: 'anima-turbo-lora-v0.2.safetensors', weight: 1 } }
  const identity = { kind: 'lora', source: 'auto', filename: 'char.safetensors', weight: 0.85 }
  const plan = composeGeneration({ text: '1girl, 1boy, hetero, standing sex, hugging, one leg up, vaginal sex, panting', items, active, seed: 13, regional: true, identity })
  assert.notEqual(plan.regional, true, 'hetero interaction scenes must not use RS regional sampling')
  assert.equal(plan.heteroGuard, true)
  assert.equal(plan.workflow['9'].class_type, 'KSampler')
  assert.ok(!Object.values(plan.workflow).some((node) => String(node.class_type).startsWith('RSMultiCharacter')))
  assert.ok(plan.prompt.includes('1girl, alpha_trigger, 1boy, original male character, adult male, human male, ordinary human, human ears, short black hair, dark eyes, masculine face, flat chest, toned male body, hetero, single scene, together, same room, only two people, standing sex, hugging, one leg up, vaginal sex, panting'))
  assert.ok(Object.values(plan.workflow).some((node) => node.class_type === 'LoraLoaderModelOnly' && node.inputs.lora_name === 'char.safetensors'))
})

test('prompt-anchor identity with regional mode disabled still binds subjects with the light hetero guard and keeps adult tags', () => {
  const items = [
    { filename: 'style.safetensors', title: '画风', slot: 'style', triggers: ['@style'], weight: 0.7 },
    { filename: 'anima-turbo-lora-v0.2.safetensors', title: 'Turbo', slot: 'accelerator', triggers: [], weight: 1 },
  ]
  const active = { character: null, style: { filename: 'style.safetensors', weight: 0.7 }, accelerator: { filename: 'anima-turbo-lora-v0.2.safetensors', weight: 1 } }
  const identity = { kind: 'prompt', source: 'no-lora', displayName: '琪露诺', anchors: ['cirno', 'touhou', 'blue hair', 'blue eyes', 'short hair'], anchorText: 'cirno, touhou, blue hair, blue eyes, short hair' }
  const text = '1girl, 1boy, hetero, missionary, vaginal sex, penis inside pussy, lying on back, spread legs, male on top, from above, crying, nude'
  const plan = composeGeneration({ text, items, active, seed: 11, regional: false, identity })
  assert.equal(plan.heteroGuard, true)
  assert.notEqual(plan.regional, true)
  assert.ok(plan.prompt.startsWith('anime coloring, @style, 1girl, cirno, touhou, blue hair, blue eyes, short hair, 1boy, original male character, adult male'))
  for (const tag of ['missionary', 'vaginal sex', 'penis inside pussy', 'lying on back', 'male on top', 'crying', 'nude']) assert.ok(plan.prompt.includes(tag))
  assert.ok(!plan.prompt.includes('[girl]'))
  assert.deepEqual(plan.loras.map((l) => l.slot), ['accelerator', 'style'], 'prompt identity must not add a character LoRA node')
  assert.ok(!Object.values(plan.workflow).some((node) => String(node.class_type).startsWith('RSMultiCharacter')), 'no regional sampler when regional is unchecked')
  assert.equal(plan.workflow['9'].class_type, 'KSampler')
})

test('real character LoRA still uses the hetero guard, preserving the original multi-subject isolation', () => {
  const items = [
    { filename: 'char.safetensors', title: '角色', slot: 'character', triggers: ['alpha_trigger, 1girl'], weight: 0.85 },
    { filename: 'style.safetensors', title: '画风', slot: 'style', triggers: ['@style'], weight: 0.7 },
  ]
  const active = { character: { filename: 'char.safetensors', weight: 0.85 }, style: { filename: 'style.safetensors', weight: 0.7 }, accelerator: null }
  const identity = { kind: 'lora', source: 'auto', filename: 'char.safetensors', weight: 0.85 }
  const plan = composeGeneration({ text: '1girl, 1boy, hetero, missionary, vaginal sex, smiling', items, active, seed: 9, regional: false, identity })
  assert.equal(plan.heteroGuard, true)
  assert.ok(plan.prompt.includes('1girl, alpha_trigger, 1boy, original male character'))
  assert.ok(plan.prompt.includes('missionary, vaginal sex, smiling'))
})
