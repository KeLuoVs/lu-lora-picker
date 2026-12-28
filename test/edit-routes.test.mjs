import test from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { mkdtemp, rm } from 'node:fs/promises'
import { createLoraApiHandler } from '../lib/http.js'

test('edit upload/input/edit routes validate images and support uploaded, job and history sources through the generator', async (t) => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'lu-edit-route-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3, 4])
  const calls = []
  const generator = {
    async image(id, index) {
      calls.push(['image', id, index])
      return { data: Buffer.from('source-bytes'), filename: 'src.png', mime: 'image/png' }
    },
    async startEdit(args) {
      calls.push(['startEdit', args])
      return 'job-edit-1'
    },
  }
  const handler = createLoraApiHandler(null, { generator, editDir: dir })
  const server = http.createServer((req, res) => handler(req, res))
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  t.after(() => new Promise((resolve) => server.close(resolve)))
  const base = `http://127.0.0.1:${server.address().port}/api/lora-picker-e96f84ac`

  let response = await fetch(`${base}/edit/upload`, { method: 'POST', headers: { 'Content-Type': 'image/png' }, body: png })
  assert.equal(response.status, 200)
  const uploaded = await response.json()
  assert.equal(uploaded.ok, true)
  assert.match(uploaded.url, /\/edit-input\?id=/)
  response = await fetch(`${base}/edit-input?id=${uploaded.id}`)
  assert.equal(response.status, 200)
  assert.deepEqual(Buffer.from(await response.arrayBuffer()), png)

  response = await fetch(`${base}/edit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ instruction: '修清晰一点，去掉水印', strength: 0.35, sourceInputId: uploaded.id }),
  })
  assert.equal(response.status, 200)
  assert.equal((await response.json()).jobId, 'job-edit-1')
  let last = calls.at(-1)
  assert.equal(last[0], 'startEdit')
  assert.equal(last[1].instruction, '修清晰一点，去掉水印')
  assert.equal(last[1].strength, 0.35)
  assert.equal(last[1].inputExt, '.png')
  assert.deepEqual(last[1].inputData, png)

  response = await fetch(`${base}/edit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ instruction: '背景换成樱花树下', strength: 0.6, sourceJobId: 'job-old' }),
  })
  assert.equal(response.status, 200)
  assert.ok(calls.some((call) => call[0] === 'image' && call[1] === 'job-old' && call[2] === 0))
  last = calls.at(-1)
  assert.equal(last[0], 'startEdit')
  assert.equal(Buffer.from(last[1].inputData).toString(), 'source-bytes')
  assert.equal(last[1].inputFilename, 'src.png')

  response = await fetch(`${base}/edit/upload`, { method: 'POST', headers: { 'Content-Type': 'image/png' }, body: Buffer.from('not an image') })
  assert.equal(response.status, 400)
  response = await fetch(`${base}/edit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ instruction: '   ', sourceJobId: 'job-old' }),
  })
  assert.equal(response.status, 400)
})
