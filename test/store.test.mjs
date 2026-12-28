import test from 'node:test'
import assert from 'node:assert/strict'
import os from 'node:os'
import path from 'node:path'
import { access, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import {
  API_BASE,
  LoraStore,
  LoraStoreError,
  emptyActive,
  slotForCategory,
} from '../lib/store.js'

const ROLE = 'custom_role.safetensors'
const STYLE = 'custom_style.safetensors'
const TURBO = 'a_turbo.safetensors'
const UNKNOWN = 'aaa_unknown.safetensors'
const NESTED = 'nested/extra.safetensors'

function defaultInfo() {
  return {
    [ROLE]: {
      title: ' 角色甲 ',
      category: '角色 · 测试',
      base: 'Test Base',
      weight: 0.85,
      accent: '#ff5c8a',
      cover: 'role.jpg',
      triggers: ['alpha, beta', ' gamma '],
      note: '两段触发词。',
    },
    [STYLE]: {
      title: '画风甲',
      category: '画风 · 测试',
      weight: 0.65,
      accent: '#6ab7ff',
      cover: 'style.png',
      triggers: ['@style'],
      note: '',
    },
    [TURBO]: {
      title: '加速甲',
      category: '加速',
      weight: 1.0,
      accent: '#9ddcff',
      triggers: [],
      note: '加速出图。',
    },
  }
}

async function fixture(t, options = {}) {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'lora-picker-test-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const loraDir = path.join(dir, 'loras')
  const dataDir = path.join(dir, 'LoraPicker_data')
  const assetsDir = path.join(dataDir, 'assets')
  const activeFile = path.join(dir, 'ark-state', 'lora_active.json')
  await mkdir(loraDir, { recursive: true })
  await mkdir(path.join(loraDir, 'nested'), { recursive: true })
  await mkdir(assetsDir, { recursive: true })
  await mkdir(path.dirname(activeFile), { recursive: true })
  for (const name of [ROLE, STYLE, TURBO, UNKNOWN]) {
    await writeFile(path.join(loraDir, name), 'not real model weights')
  }
  await writeFile(path.join(loraDir, NESTED), 'nested model placeholder')
  await writeFile(path.join(loraDir, 'put_loras_here'), '')
  await writeFile(path.join(loraDir, 'notes.txt'), 'ignored')
  await mkdir(path.join(loraDir, 'folder.safetensors'), { recursive: true })
  if (options.writeInfo !== false) {
    await writeFile(path.join(dataDir, 'lora_info.json'), JSON.stringify(options.info ?? defaultInfo()))
  }
  await writeFile(path.join(assetsDir, 'role.jpg'), Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]))
  await writeFile(path.join(assetsDir, 'style.png'), Buffer.from([0x89, 0x50, 0x4e, 0x47, 4, 5]))
  if (options.active !== undefined) {
    await writeFile(activeFile, typeof options.active === 'string' ? options.active : JSON.stringify(options.active))
  }
  const store = new LoraStore({ loraDir, dataDir, activeFile, apiBase: API_BASE })
  return { dir, loraDir, dataDir, assetsDir, activeFile, store }
}

test('category mapping recognises only the three declared slot prefixes', () => {
  assert.equal(slotForCategory('角色 · 崩铁'), 'character')
  assert.equal(slotForCategory('画风 · 平涂可爱'), 'style')
  assert.equal(slotForCategory('加速'), 'accelerator')
  assert.equal(slotForCategory('加速 · 其他'), 'accelerator')
  assert.equal(slotForCategory('其他'), null)
  assert.equal(slotForCategory(null), null)
  assert.deepEqual(emptyActive(), { character: null, style: null, accelerator: null })
})

test('inventory scans recursively, keeps catalogue order, and joins metadata without inventing fields', async (t) => {
  const f = await fixture(t)
  const inventory = await f.store.inventory()
  assert.equal(inventory.ok, true)
  assert.equal(inventory.total, 5)
  assert.deepEqual(inventory.warnings, [])
  assert.deepEqual(inventory.active, emptyActive())
  // The two uncatalogued files sort after the three catalogue entries.
  assert.deepEqual(inventory.items.map((item) => item.filename), [ROLE, STYLE, TURBO, UNKNOWN, NESTED])
  const role = inventory.items.find((item) => item.filename === ROLE)
  assert.equal(role.name, ROLE)
  assert.equal(role.title, '角色甲')
  assert.equal(role.category, '角色 · 测试')
  assert.equal(role.slot, 'character')
  assert.equal(role.weight, 0.85)
  assert.equal(role.accent, '#ff5c8a')
  assert.equal(role.note, '两段触发词。')
  assert.deepEqual(role.triggers, ['alpha, beta', 'gamma'])
  assert.equal(role.metadataFound, true)
  assert.match(role.coverUrl, /^\/api\/lora-picker-e96f84ac\/cover\?file=custom_role\.safetensors&v=\d+-\d+$/)
  const style = inventory.items.find((item) => item.filename === STYLE)
  assert.equal(style.slot, 'style')
  assert.equal(style.note, null)
  assert.match(style.coverUrl, /cover\?file=custom_style\.safetensors/)
  const turbo = inventory.items.find((item) => item.filename === TURBO)
  assert.equal(turbo.slot, 'accelerator')
  assert.equal(turbo.coverUrl, null)
  assert.equal(turbo.metadataFound, true)
  assert.deepEqual(turbo.triggers, [])
  assert.equal(turbo.weight, 1)
  for (const name of [UNKNOWN, NESTED]) {
    const item = inventory.items.find((candidate) => candidate.filename === name)
    assert.equal(item.metadataFound, false)
    assert.equal(item.title, null)
    assert.equal(item.category, null)
    assert.equal(item.slot, null)
    assert.equal(item.weight, null)
    assert.equal(item.triggers, null)
    assert.equal(item.coverUrl, null)
  }
})

test('selection replaces one slot at a time and persists the documented document', async (t) => {
  const f = await fixture(t)
  const secondRole = 'second_role.safetensors'
  await writeFile(path.join(f.loraDir, secondRole), '')
  const info = defaultInfo()
  info[secondRole] = { title: '第二角色', category: '角色 · 测试', weight: 0.9, triggers: ['second'], accent: '#ffd166' }
  await writeFile(path.join(f.dataDir, 'lora_info.json'), JSON.stringify(info))

  const first = await f.store.select(ROLE)
  assert.deepEqual(first, {
    ok: true,
    active: {
      character: { filename: ROLE, weight: 0.85 },
      style: null,
      accelerator: null,
    },
    selected: { slot: 'character', filename: ROLE, weight: 0.85 },
  })
  let bytes = await readFile(f.activeFile, 'utf8')
  assert.ok(bytes.endsWith('\n'))
  assert.deepEqual(JSON.parse(bytes), first.active)
  assert.deepEqual(await readdir(path.dirname(f.activeFile)), ['lora_active.json'])

  const style = await f.store.select(STYLE)
  assert.equal(style.active.character.filename, ROLE)
  assert.deepEqual(style.active.style, { filename: STYLE, weight: 0.65 })
  assert.equal(style.active.accelerator, null)
  const turbo = await f.store.select(TURBO)
  assert.deepEqual(turbo.active.accelerator, { filename: TURBO, weight: 1 })
  assert.equal(turbo.active.character.filename, ROLE)

  const replacement = await f.store.select(secondRole)
  assert.deepEqual(replacement.active, {
    character: { filename: secondRole, weight: 0.9 },
    style: { filename: STYLE, weight: 0.65 },
    accelerator: { filename: TURBO, weight: 1 },
  })
  const onDisk = JSON.parse(await readFile(f.activeFile, 'utf8'))
  assert.deepEqual(onDisk, replacement.active)
  assert.deepEqual(await readdir(path.dirname(f.activeFile)), ['lora_active.json'])

  const reopened = new LoraStore({ loraDir: f.loraDir, dataDir: f.dataDir, activeFile: f.activeFile })
  const inventory = await reopened.inventory()
  assert.deepEqual(inventory.active, replacement.active)
  assert.deepEqual(inventory.warnings, [])
})

test('rapid selections are serialized and the last requested state wins', async (t) => {
  const f = await fixture(t)
  const [role, style, turbo] = await Promise.all([
    f.store.select(ROLE),
    f.store.select(STYLE),
    f.store.select(TURBO),
  ])
  assert.deepEqual(turbo.active, {
    character: { filename: ROLE, weight: 0.85 },
    style: { filename: STYLE, weight: 0.65 },
    accelerator: { filename: TURBO, weight: 1 },
  })
  assert.equal(role.active.accelerator, null)
  assert.deepEqual(JSON.parse(await readFile(f.activeFile, 'utf8')), turbo.active)
  // A failed queued call does not poison later writes.
  const failed = f.store.select('missing.safetensors')
  const later = f.store.select(STYLE)
  await assert.rejects(failed, (error) => error.code === 'not-found')
  const settled = await later
  assert.equal(settled.ok, true)
  assert.deepEqual(JSON.parse(await readFile(f.activeFile, 'utf8')), settled.active)
})

test('unknown, uncatalogued, unclassified, and weightless files are rejected without a write', async (t) => {
  const info = defaultInfo()
  info['odd.safetensors'] = { title: '其他', category: '其他 · 测试', weight: 0.5, triggers: [] }
  info['no_weight.safetensors'] = { title: '无权重', category: '角色 · 测试', triggers: [] }
  const f = await fixture(t, { info })
  for (const name of ['odd.safetensors', 'no_weight.safetensors']) {
    await writeFile(path.join(f.loraDir, name), '')
  }
  const before = await f.store.inventory()
  const odd = before.items.find((item) => item.filename === 'odd.safetensors')
  assert.equal(odd.metadataFound, true)
  assert.equal(odd.slot, null)
  assert.equal(odd.weight, 0.5)
  const weightless = before.items.find((item) => item.filename === 'no_weight.safetensors')
  assert.equal(weightless.slot, 'character')
  assert.equal(weightless.weight, null)

  const cases = [
    ['missing.safetensors', 'not-found', 404],
    [UNKNOWN, 'metadata-missing', 409],
    ['odd.safetensors', 'unclassified', 409],
    ['no_weight.safetensors', 'weight-missing', 409],
    ['', 'invalid-request', 400],
  ]
  for (const [filename, code, status] of cases) {
    await assert.rejects(
      f.store.select(filename),
      (error) => error instanceof LoraStoreError && error.code === code && error.status === status,
    )
  }
  await assert.rejects(access(f.activeFile), { code: 'ENOENT' })
})

test('invalid active data is ignored with a warning and a later selection rewrites a clean document', async (t) => {
  const f = await fixture(t, {
    active: {
      character: { filename: ROLE, weight: 0.85 },
      style: { filename: 42, weight: 'heavy' },
      irrelevant: 'ignored',
    },
  })
  let inventory = await f.store.inventory()
  assert.ok(inventory.warnings.includes('active-invalid'))
  assert.deepEqual(inventory.active.character, { filename: ROLE, weight: 0.85 })
  assert.equal(inventory.active.style, null)
  assert.equal(inventory.active.accelerator, null)
  const result = await f.store.select(STYLE)
  assert.deepEqual(result.active, {
    character: { filename: ROLE, weight: 0.85 },
    style: { filename: STYLE, weight: 0.65 },
    accelerator: null,
  })
  inventory = await f.store.inventory()
  assert.deepEqual(inventory.warnings, [])
  assert.deepEqual(inventory.active, result.active)

  await writeFile(f.activeFile, '{broken')
  inventory = await f.store.inventory()
  assert.deepEqual(inventory.warnings, ['active-invalid'])
  assert.deepEqual(inventory.active, emptyActive())
  await writeFile(f.activeFile, '[]')
  inventory = await f.store.inventory()
  assert.deepEqual(inventory.warnings, ['active-invalid'])
})

test('missing, malformed, and partially malformed metadata still lists every model file', async (t) => {
  const f = await fixture(t, { writeInfo: false })
  let inventory = await f.store.inventory()
  assert.deepEqual(inventory.warnings, ['metadata-missing'])
  assert.equal(inventory.total, 5)
  assert.ok(inventory.items.every((item) => item.metadataFound === false && item.title === null))
  await assert.rejects(f.store.select(ROLE), (error) => error.code === 'metadata-missing')

  await writeFile(path.join(f.dataDir, 'lora_info.json'), '{not json')
  inventory = await f.store.inventory()
  assert.deepEqual(inventory.warnings, ['metadata-invalid'])
  assert.equal(inventory.total, 5)

  await writeFile(path.join(f.dataDir, 'lora_info.json'), '[]')
  inventory = await f.store.inventory()
  assert.deepEqual(inventory.warnings, ['metadata-invalid'])

  const info = defaultInfo()
  info[ROLE] = 'bad entry'
  info[STYLE].triggers = ['ok', 12, '   ', null]
  info[TURBO].weight = '1.0'
  info[TURBO].accent = 'url(javascript:alert(1))'
  await writeFile(path.join(f.dataDir, 'lora_info.json'), '\uFEFF' + JSON.stringify(info))
  inventory = await f.store.inventory()
  assert.deepEqual(inventory.warnings, ['metadata-entry-invalid'])
  const role = inventory.items.find((item) => item.filename === ROLE)
  assert.equal(role.metadataFound, false)
  const style = inventory.items.find((item) => item.filename === STYLE)
  assert.deepEqual(style.triggers, ['ok'])
  const turbo = inventory.items.find((item) => item.filename === TURBO)
  assert.equal(turbo.weight, null)
  assert.equal(turbo.accent, null)
  await assert.rejects(f.store.select(TURBO), (error) => error.code === 'weight-missing')
})

test('cover serving stays inside assets, accepts only catalogued raster covers, and returns bytes and MIME', async (t) => {
  const info = defaultInfo()
  info['evil.safetensors'] = { title: '越界', category: '角色', weight: 0.5, cover: '../outside.jpg', triggers: [] }
  info['absolute.safetensors'] = { title: '绝对', category: '角色', weight: 0.5, cover: 'C:/Windows/win.ini', triggers: [] }
  info['vector.safetensors'] = { title: '矢量', category: '角色', weight: 0.5, cover: 'vector.svg', triggers: [] }
  info['missing.safetensors'] = { title: '缺图', category: '角色', weight: 0.5, cover: 'gone.jpg', triggers: [] }
  const f = await fixture(t, { info })
  for (const name of ['evil.safetensors', 'absolute.safetensors', 'vector.safetensors', 'missing.safetensors']) {
    await writeFile(path.join(f.loraDir, name), '')
  }
  await writeFile(path.join(f.dataDir, 'outside.jpg'), 'secret')
  await writeFile(path.join(f.assetsDir, 'vector.svg'), '<svg xmlns="http://www.w3.org/2000/svg"/>')
  const inventory = await f.store.inventory()
  for (const name of ['evil.safetensors', 'absolute.safetensors', 'vector.safetensors', 'missing.safetensors']) {
    assert.equal(inventory.items.find((item) => item.filename === name).coverUrl, null, name)
  }
  const jpeg = await f.store.readCover(ROLE)
  assert.equal(jpeg.mime, 'image/jpeg')
  assert.deepEqual(jpeg.data, Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]))
  const png = await f.store.readCover(STYLE)
  assert.equal(png.mime, 'image/png')
  for (const name of ['evil.safetensors', 'absolute.safetensors', 'vector.safetensors', 'missing.safetensors', TURBO, UNKNOWN, '../outside.jpg', '']) {
    await assert.rejects(f.store.readCover(name), (error) => error instanceof LoraStoreError && error.code === 'cover-not-found' && error.status === 404, name)
  }
})

test('an unavailable model root reports loras-unavailable', async (t) => {
  const f = await fixture(t)
  const missing = new LoraStore({
    loraDir: path.join(f.dir, 'not-there'),
    dataDir: f.dataDir,
    activeFile: f.activeFile,
  })
  await assert.rejects(missing.inventory(), (error) => error instanceof LoraStoreError && error.code === 'loras-unavailable' && error.status === 503)
  await assert.rejects(missing.readCover(ROLE), (error) => error.code === 'cover-not-found')
})

test('selecting the already active LoRA again toggles its slot off and leaves other slots intact', async (t) => {
  const f = await fixture(t)
  await f.store.select(ROLE)
  await f.store.select(STYLE)
  await f.store.select(TURBO)

  const cleared = await f.store.select(ROLE)
  assert.equal(cleared.deselected, true)
  assert.equal(cleared.selected, null)
  assert.equal(cleared.active.character, null)
  assert.deepEqual(cleared.active.style, { filename: STYLE, weight: 0.65 })
  assert.deepEqual(cleared.active.accelerator, { filename: TURBO, weight: 1 })
  assert.deepEqual(JSON.parse(await readFile(f.activeFile, 'utf8')), cleared.active)

  const pickedAgain = await f.store.select(ROLE)
  assert.equal(pickedAgain.deselected, undefined)
  assert.deepEqual(pickedAgain.active.character, { filename: ROLE, weight: 0.85 })
  assert.equal(pickedAgain.active.style.filename, STYLE)
  assert.equal(pickedAgain.active.accelerator.filename, TURBO)
})

test('setWeight updates an active slot, persists it and rejects empty slots or invalid values', async (t) => {
  const f = await fixture(t)
  await f.store.select(ROLE)
  const updated = await f.store.setWeight('character', 1.15)
  assert.equal(updated.weight, 1.15)
  assert.equal(updated.active.character.weight, 1.15)
  assert.equal(updated.active.character.filename, ROLE)
  assert.deepEqual(JSON.parse(await readFile(f.activeFile, 'utf8')), updated.active)

  await assert.rejects(() => f.store.setWeight('style', 0.8), (error) => error.code === 'slot-empty' && error.status === 409)
  await assert.rejects(() => f.store.setWeight('character', Number.NaN), (error) => error.code === 'invalid-request')
  await assert.rejects(() => f.store.setWeight('character', 2.5), (error) => error.code === 'invalid-request')
  await assert.rejects(() => f.store.setWeight('pose', 0.5), (error) => error.code === 'invalid-request')
})

test('delete permanently removes a regular LoRA file, its catalogue entry and active slot references', async (t) => {
  const f = await fixture(t)
  await f.store.select(ROLE)
  await f.store.select(STYLE)
  const result = await f.store.delete(ROLE)
  assert.equal(result.removed.filename, ROLE)
  assert.equal(result.removed.activeCleared, true)
  assert.equal(result.active.character, null)
  assert.deepEqual(result.active.style, { filename: STYLE, weight: 0.65 })
  await assert.rejects(() => access(path.join(f.loraDir, ROLE)), (error) => error.code === 'ENOENT')
  const info = JSON.parse(await readFile(path.join(f.dataDir, 'lora_info.json'), 'utf8'))
  assert.equal(Object.hasOwn(info, ROLE), false)
  assert.equal(Object.hasOwn(info, STYLE), true)
  const inventory = await f.store.inventory()
  assert.equal(inventory.items.some((item) => item.filename === ROLE), false)
  assert.equal(inventory.items.some((item) => item.filename === STYLE), true)
  assert.equal(inventory.active.character, null)
  await assert.rejects(() => f.store.delete(ROLE), (error) => error.code === 'not-found' && error.status === 404)
  await assert.rejects(() => f.store.delete('../escape.safetensors'), (error) => error.code === 'invalid-request')
  await assert.rejects(() => f.store.delete('notes.txt'), (error) => error.code === 'invalid-request')
  await f.store.delete(NESTED)
  await assert.rejects(() => access(path.join(f.loraDir, NESTED)), (error) => error.code === 'ENOENT')
})
