import test from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { API_BASE, LoraStore } from '../lib/store.js'
import { createLoraApiHandler } from '../lib/http.js'

async function serve(t) {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'lora-picker-http-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const loraDir = path.join(dir, 'loras')
  const dataDir = path.join(dir, 'LoraPicker_data')
  const assetsDir = path.join(dataDir, 'assets')
  const activeFile = path.join(dir, 'lora_active.json')
  await mkdir(loraDir, { recursive: true })
  await mkdir(assetsDir, { recursive: true })
  await writeFile(path.join(loraDir, 'role.safetensors'), '')
  await writeFile(path.join(loraDir, 'style.safetensors'), '')
  await writeFile(path.join(loraDir, 'new.safetensors'), '')
  await writeFile(path.join(assetsDir, 'role.jpg'), Buffer.from([0xff, 0xd8, 0xff, 0x00, 9, 8, 7]))
  await writeFile(path.join(dataDir, 'lora_info.json'), JSON.stringify({
    'role.safetensors': { title: '角色', category: '角色 · 测试', weight: 0.85, cover: 'role.jpg', triggers: ['alpha'] },
    'style.safetensors': { title: '画风', category: '画风 · 测试', weight: 0.65, triggers: ['@style'] },
  }))
  const store = new LoraStore({ loraDir, dataDir, activeFile })
  const handler = createLoraApiHandler(store)
  const server = http.createServer((req, res) => {
    handler(req, res)
  })
  await new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', resolve)
  })
  t.after(() => new Promise((resolve) => server.close(resolve)))
  const address = server.address()
  return {
    base: `http://127.0.0.1:${address.port}${API_BASE}`,
    loraDir,
    dataDir,
    activeFile,
  }
}

async function json(response) {
  assert.match(response.headers.get('content-type') ?? '', /^application\/json/)
  return response.json()
}

test('local API handler serves inventory, serialized selection, covers, and explicit failures', async (t) => {
  const f = await serve(t)

  let response = await fetch(`${f.base}/inventory`)
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('cache-control'), 'no-store')
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff')
  let data = await json(response)
  assert.equal(data.ok, true)
  assert.equal(data.total, 3)
  assert.deepEqual(data.items.map((item) => item.filename), ['role.safetensors', 'style.safetensors', 'new.safetensors'])
  assert.deepEqual(data.active, { character: null, style: null, accelerator: null })

  response = await fetch(`${f.base}/select`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ filename: 'role.safetensors' }),
  })
  assert.equal(response.status, 200)
  data = await json(response)
  assert.deepEqual(data.active.character, { filename: 'role.safetensors', weight: 0.85 })
  assert.deepEqual(JSON.parse(await readFile(f.activeFile, 'utf8')), data.active)

  response = await fetch(`${f.base}/inventory`)
  data = await json(response)
  assert.deepEqual(data.active.character, { filename: 'role.safetensors', weight: 0.85 })

  response = await fetch(`${f.base}/select`, { method: 'GET' })
  assert.equal(response.status, 405)
  assert.equal(response.headers.get('allow'), 'POST')
  assert.equal((await json(response)).error.code, 'method-not-allowed')
  response = await fetch(`${f.base}/inventory`, { method: 'POST' })
  assert.equal(response.status, 405)
  assert.equal(response.headers.get('allow'), 'GET')

  response = await fetch(`${f.base}/select`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{oops' })
  assert.equal(response.status, 400)
  assert.equal((await json(response)).error.code, 'invalid-json')
  response = await fetch(`${f.base}/select`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '[]' })
  assert.equal(response.status, 400)
  assert.equal((await json(response)).error.code, 'invalid-request')
  response = await fetch(`${f.base}/select`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"filename":12}' })
  assert.equal(response.status, 400)
  assert.equal((await json(response)).error.code, 'invalid-request')

  response = await fetch(`${f.base}/select`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ filename: 'new.safetensors' }),
  })
  assert.equal(response.status, 409)
  assert.equal((await json(response)).error.code, 'metadata-missing')
  response = await fetch(`${f.base}/select`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ filename: 'gone.safetensors' }),
  })
  assert.equal(response.status, 404)
  assert.equal((await json(response)).error.code, 'not-found')

  response = await fetch(`${f.base}/select`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ filename: 'x'.repeat(17 * 1024) }),
  })
  assert.equal(response.status, 413)
  assert.equal((await json(response)).error.code, 'payload-too-large')

  response = await fetch(`${f.base}/cover?file=role.safetensors`)
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('content-type'), 'image/jpeg')
  assert.equal(response.headers.get('cache-control'), 'no-store')
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff')
  assert.deepEqual(Buffer.from(await response.arrayBuffer()), Buffer.from([0xff, 0xd8, 0xff, 0x00, 9, 8, 7]))

  for (const query of ['file=style.safetensors', 'file=missing.safetensors', 'file=../lora_active.json', '']) {
    response = await fetch(`${f.base}/cover?${query}`)
    assert.equal(response.status, 404, query)
    assert.equal((await json(response)).error.code, 'cover-not-found')
  }
  response = await fetch(`${f.base}/cover?file=role.safetensors`, { method: 'POST' })
  assert.equal(response.status, 405)
  assert.equal(response.headers.get('allow'), 'GET')

  response = await fetch(`${f.base}/unknown`)
  assert.equal(response.status, 404)
  assert.equal((await json(response)).error.code, 'not-found')

  // Refresh through the API discovers a newly added model and the catalogue entry written after startup.
  await writeFile(path.join(f.loraDir, 'later.safetensors'), '')
  response = await fetch(`${f.base}/inventory`)
  data = await json(response)
  assert.equal(data.total, 4)
  assert.equal(data.items.some((item) => item.filename === 'later.safetensors' && item.metadataFound === false), true)
})
