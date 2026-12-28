import test from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { TagStore } from '../lib/tags.js'
import { createLoraApiHandler } from '../lib/http.js'

async function setup(t, doc) {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'lu-tags-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const tagsFile = path.join(dir, 'tags.json')
  if (doc !== undefined) await writeFile(tagsFile, typeof doc === 'string' ? doc : JSON.stringify(doc), 'utf8')
  return { tagsFile, store: new TagStore({ tagsFile }) }
}

test('TagStore lists bilingual tags in declared groups and rejects missing or malformed files', async (t) => {
  const f = await setup(t, {
    version: 1,
    groups: ['基础', '姿势'],
    tags: [
      { id: 'one', group: '基础', zh: '一男一女', prompt: '1girl, 1boy, hetero' },
      { id: 'two', group: '姿势', zh: '骑乘位', prompt: 'cowgirl position, girl on top' },
      { id: 'one', group: '基础', zh: '单人女性', prompt: '1girl, solo' },
      { id: 'bad', group: '基础', zh: '', prompt: 'x' },
    ],
  })
  const data = await f.store.list()
  assert.equal(data.total, 3)
  assert.deepEqual(data.groups, ['基础', '姿势'])
  assert.deepEqual(data.tags[0], { id: 'one', group: '基础', zh: '一男一女', prompt: '1girl, 1boy, hetero', en: '1girl, 1boy, hetero' })
  assert.equal(data.tags[2].id, 'one-2')
  assert.equal(data.tags[2].en, '1girl, solo')

  const missing = new TagStore({ tagsFile: path.join(path.dirname(f.tagsFile), 'missing.json') })
  await assert.rejects(() => missing.list(), (error) => error.code === 'tags-unavailable' && error.status === 503)
  const broken = await setup(t, '{oops')
  await assert.rejects(() => broken.store.list(), (error) => error.code === 'tags-invalid')
})

test('tag HTTP route serves the library and rejects unsupported methods', async (t) => {
  const f = await setup(t, { tags: [{ group: '基础', zh: '单人女性', prompt: '1girl, solo' }] })
  const handler = createLoraApiHandler(null, { tagStore: f.store })
  const server = http.createServer((req, res) => handler(req, res))
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  t.after(() => new Promise((resolve) => server.close(resolve)))
  const base = `http://127.0.0.1:${server.address().port}/api/lora-picker-e96f84ac`

  let response = await fetch(`${base}/tags`)
  assert.equal(response.status, 200)
  let data = await response.json()
  assert.equal(data.ok, true)
  assert.equal(data.total, 1)
  assert.deepEqual(data.groups, ['基础'])
  assert.equal(data.tags[0].prompt, '1girl, solo')

  response = await fetch(`${base}/tags`, { method: 'POST' })
  assert.equal(response.status, 405)
  assert.equal(response.headers.get('allow'), 'GET')
})
