import test from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import { resolveImageFolder } from '../lib/folders.js'
import { createLoraApiHandler } from '../lib/http.js'

test('image folder whitelist accepts only output or history', () => {
  assert.equal(resolveImageFolder('output').replaceAll('\\', '/').endsWith('output/Anima'), true)
  assert.equal(resolveImageFolder('history').replaceAll('\\', '/').endsWith('LoraPicker_data/history'), true)
  assert.throws(() => resolveImageFolder('C:/Windows'), (error) => error.code === 'invalid-request')
  assert.throws(() => resolveImageFolder(''), (error) => error.code === 'invalid-request')
})

test('open-folder route delegates whitelisted keys and rejects invalid requests', async (t) => {
  const calls = []
  const folderOpener = async (key) => {
    calls.push(key)
    return resolveImageFolder(key)
  }
  const handler = createLoraApiHandler(null, { folderOpener })
  const server = http.createServer((req, res) => handler(req, res))
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  t.after(() => new Promise((resolve) => server.close(resolve)))
  const base = `http://127.0.0.1:${server.address().port}/api/lora-picker-e96f84ac`

  let response = await fetch(`${base}/open-folder`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ folder: 'output' }) })
  assert.equal(response.status, 200)
  let data = await response.json()
  assert.equal(data.ok, true)
  assert.equal(data.folder, 'output')
  assert.equal(data.path.replaceAll('\\', '/').endsWith('output/Anima'), true)
  assert.deepEqual(calls, ['output'])
  response = await fetch(`${base}/open-folder`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ folder: 'C:/Windows' }) })
  assert.equal(response.status, 400)
  response = await fetch(`${base}/open-folder`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({}) })
  assert.equal(response.status, 400)
  response = await fetch(`${base}/open-folder`, { method: 'GET' })
  assert.equal(response.status, 405)
  assert.equal(response.headers.get('allow'), 'POST')
})
