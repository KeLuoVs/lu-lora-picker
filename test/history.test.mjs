import test from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { mkdtemp, readFile, rm, unlink, writeFile } from 'node:fs/promises'
import { HistoryStore, stripImageMetadata } from '../lib/history.js'
import { createLoraApiHandler } from '../lib/http.js'

async function setup(t, options = {}) {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'lu-history-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const sourceDir = path.join(dir, 'output')
  const indexFile = path.join(dir, 'LoraPicker_data', 'history.json')
  const historyDir = path.join(dir, 'LoraPicker_data', 'history')
  const { mkdir } = await import('node:fs/promises')
  await mkdir(sourceDir, { recursive: true })
  const bytesOne = Buffer.from([0x89, 0x50, 0x4e, 0x47, 1, 2, 3])
  const bytesTwo = Buffer.from([0x89, 0x50, 0x4e, 0x47, 9, 8, 7])
  await writeFile(path.join(sourceDir, 'first.png'), bytesOne)
  await writeFile(path.join(sourceDir, 'second.png'), bytesTwo)
  const store = new HistoryStore({ indexFile, historyDir, outputDir: sourceDir, ...options })
  const job = (id, filename, finishedAt, extra = {}) => ({
    id,
    createdAt: finishedAt,
    finishedAt,
    promptId: 'prompt-' + id,
    text: 'request ' + id,
    prompt: 'masterpiece, ' + id,
    negative: 'worst quality',
    seed: 100,
    steps: 28,
    cfg: 5,
    sampler: 'euler_ancestral',
    scheduler: 'simple',
    width: 832,
    height: 1216,
    turbo: false,
    loras: [{ slot: 'character', filename: 'char.safetensors', title: '角色', weight: 0.85 }],
    pose: { id: 'missionary', label: '正常位', group: '体位', prompt: 'missionary' },
    images: [{ filename, absolutePath: path.join(sourceDir, filename) }],
    ...extra,
  })
  return { dir, sourceDir, indexFile, historyDir, store, bytesOne, bytesTwo, job }
}

test('history add copies images, deduplicates, lists newest-first and survives source cleanup', async (t) => {
  const f = await setup(t)
  const first = await f.store.add(f.job('job-1', 'first.png', '2026-12-27T04:00:00.000Z'))
  assert.equal(first.id, 'job-1')
  assert.equal(first.images.length, 1)
  assert.match(first.images[0].url, /\/history-image\?id=job-1&index=0$/)
  assert.match(first.images[0].downloadUrl, /&download=1$/)
  assert.match(first.images[0].downloadName, /^Lu_\d{8}_\d{6}_1\.png$/)
  assert.equal(first.text, 'request job-1')
  assert.equal(first.pose.label, '正常位')

  await f.store.add(f.job('job-2', 'second.png', '2026-12-27T05:00:00.000Z'))
  await f.store.add(f.job('job-1', 'first.png', '2026-12-27T04:00:00.000Z'))
  await unlink(path.join(f.sourceDir, 'first.png'))
  await unlink(path.join(f.sourceDir, 'second.png'))

  const reopened = new HistoryStore({ indexFile: f.indexFile, historyDir: f.historyDir })
  const list = await reopened.list()
  assert.deepEqual(list.map((record) => record.id), ['job-2', 'job-1'])
  assert.equal(list[0].images[0].filename, 'second.png')
  assert.equal(list[1].loras[0].title, '角色')
  assert.equal(list[1].images[0].size, f.bytesOne.length)
  const image = await reopened.image('job-1', 0)
  assert.deepEqual(image.data, f.bytesOne)
  assert.equal(image.mime, 'image/png')
  assert.match(image.downloadName, /^Lu_\d{8}_\d{6}_1\.png$/)
  await assert.rejects(() => reopened.image('job-1', 1), (error) => error.code === 'not-found')

  const onDisk = JSON.parse(await readFile(f.indexFile, 'utf8'))
  assert.equal(onDisk.length, 2)
})

test('history store trims to maxRecords and removes files for dropped records', async (t) => {
  const f = await setup(t, { maxRecords: 1 })
  await f.store.add(f.job('old', 'first.png', '2026-12-27T04:00:00.000Z'))
  await f.store.add(f.job('new', 'second.png', '2026-12-27T05:00:00.000Z'))
  const list = await f.store.list()
  assert.deepEqual(list.map((record) => record.id), ['new'])
  await assert.rejects(() => readFile(path.join(f.historyDir, 'old-0.png')), (error) => error.code === 'ENOENT')
  assert.deepEqual(await readFile(path.join(f.historyDir, 'new-0.png')), f.bytesTwo)
})

test('history remove deletes one record and its copied images and reports missing ids', async (t) => {
  const f = await setup(t)
  await f.store.add(f.job('keep', 'first.png', '2026-12-27T04:00:00.000Z'))
  await f.store.add(f.job('drop', 'second.png', '2026-12-27T05:00:00.000Z'))
  const result = await f.store.remove('drop')
  assert.deepEqual(result, { removed: { id: 'drop', images: 1 }, remaining: 1 })

  const reopened = new HistoryStore({ indexFile: f.indexFile, historyDir: f.historyDir })
  assert.deepEqual((await reopened.list()).map((record) => record.id), ['keep'])
  await assert.rejects(() => readFile(path.join(f.historyDir, 'drop-0.png')), (error) => error.code === 'ENOENT')
  assert.deepEqual(await reopened.image('keep', 0).then((image) => image.data), f.bytesOne)
  await assert.rejects(() => reopened.remove('drop'), (error) => error.code === 'history-not-found' && error.status === 404)
})

test('history HTTP routes list, serve inline images and download attachments', async (t) => {
  const f = await setup(t)
  await f.store.add(f.job('job-1', 'first.png', '2026-12-27T04:00:00.000Z'))
  const handler = createLoraApiHandler(null, { historyStore: f.store })
  const server = http.createServer((req, res) => handler(req, res))
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  t.after(() => new Promise((resolve) => server.close(resolve)))
  const base = `http://127.0.0.1:${server.address().port}/api/lora-picker-e96f84ac`

  let response = await fetch(`${base}/history`)
  assert.equal(response.status, 200)
  let data = await response.json()
  assert.equal(data.total, 1)
  assert.equal(data.items[0].id, 'job-1')
  assert.match(data.items[0].images[0].url, /\/history-image\?id=job-1&index=0$/)

  response = await fetch(`${base}/history-image?id=job-1&index=0`)
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('content-type'), 'image/png')
  assert.deepEqual(Buffer.from(await response.arrayBuffer()), f.bytesOne)
  assert.equal(response.headers.get('content-disposition'), null)

  response = await fetch(`${base}/history-image?id=job-1&index=0&download=1`)
  assert.equal(response.status, 200)
  assert.match(response.headers.get('content-disposition') || '', /^attachment; filename="Lu_\d{8}_\d{6}_1\.png"$/)
  assert.deepEqual(Buffer.from(await response.arrayBuffer()), f.bytesOne)

  response = await fetch(`${base}/history-image?id=missing&index=0`)
  assert.equal(response.status, 404)
  response = await fetch(`${base}/history-image?id=job-1&index=bad`)
  assert.equal(response.status, 400)
  response = await fetch(`${base}/history`, { method: 'POST' })
  assert.equal(response.status, 405)
  assert.equal(response.headers.get('allow'), 'GET, DELETE')

  response = await fetch(`${base}/history?id=job-1`, { method: 'DELETE' })
  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), { ok: true, removed: { id: 'job-1', images: 1 }, remaining: 0 })
  response = await fetch(`${base}/history`)
  assert.equal((await response.json()).total, 0)
  response = await fetch(`${base}/history-image?id=job-1&index=0`)
  assert.equal(response.status, 404)
  response = await fetch(`${base}/history?id=job-1`, { method: 'DELETE' })
  assert.equal(response.status, 404)
  response = await fetch(`${base}/history`, { method: 'DELETE' })
  assert.equal(response.status, 400)
})

test('history store removeMany and zip handle batches', async (t) => {
  const f = await setup(t)
  await f.store.add(f.job('keep', 'first.png', '2026-12-27T04:00:00.000Z'))
  await f.store.add(f.job('drop-1', 'second.png', '2026-12-27T05:00:00.000Z'))
  await f.store.add(f.job('drop-2', 'first.png', '2026-12-27T06:00:00.000Z'))
  const archive = await f.store.zip(['keep', 'drop-1', 'missing'])
  assert.equal(archive.count, 2)
  assert.match(archive.filename, /^Lu_history_\d{8}_\d{6}\.zip$/)
  assert.equal(archive.data.subarray(0, 4).toString('hex'), '504b0304')
  assert.ok(archive.data.includes(f.bytesOne))
  assert.ok(archive.data.includes(f.bytesTwo))
  await assert.rejects(() => f.store.zip([]), (error) => error.code === 'invalid-request')
  await assert.rejects(() => f.store.zip(['missing']), (error) => error.code === 'history-not-found')

  const removed = await f.store.removeMany(['drop-1', 'drop-2', 'missing'])
  assert.equal(removed.removedCount, 2)
  assert.deepEqual(removed.removedIds.sort(), ['drop-1', 'drop-2'])
  assert.equal(removed.remaining, 1)
  assert.deepEqual((await f.store.list()).map((record) => record.id), ['keep'])
  await assert.rejects(() => readFile(path.join(f.historyDir, 'drop-1-0.png')), (error) => error.code === 'ENOENT')
  await assert.rejects(() => f.store.removeMany(['missing']), (error) => error.code === 'history-not-found')
})

test('history HTTP batch routes zip selected images and delete selected records', async (t) => {
  const f = await setup(t)
  await f.store.add(f.job('keep', 'first.png', '2026-12-27T04:00:00.000Z'))
  await f.store.add(f.job('drop', 'second.png', '2026-12-27T05:00:00.000Z'))
  const handler = createLoraApiHandler(null, { historyStore: f.store })
  const server = http.createServer((req, res) => handler(req, res))
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  t.after(() => new Promise((resolve) => server.close(resolve)))
  const base = `http://127.0.0.1:${server.address().port}/api/lora-picker-e96f84ac`

  let response = await fetch(`${base}/history/zip`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ids: ['keep', 'drop'] }),
  })
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('content-type'), 'application/zip')
  assert.match(response.headers.get('content-disposition') || '', /^attachment; filename="Lu_history_\d{8}_\d{6}\.zip"$/)
  const zipBytes = Buffer.from(await response.arrayBuffer())
  assert.equal(zipBytes.subarray(0, 4).toString('hex'), '504b0304')
  assert.ok(zipBytes.includes(f.bytesOne))
  assert.ok(zipBytes.includes(f.bytesTwo))

  response = await fetch(`${base}/history/zip`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ids: 'bad' }) })
  assert.equal(response.status, 400)
  response = await fetch(`${base}/history/zip`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ids: ['missing'] }) })
  assert.equal(response.status, 404)
  response = await fetch(`${base}/history/zip`, { method: 'GET' })
  assert.equal(response.status, 405)

  response = await fetch(`${base}/history/delete`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ids: ['drop'] }),
  })
  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), { ok: true, removedIds: ['drop'], removedCount: 1, remaining: 1 })
  response = await fetch(`${base}/history`)
  const data = await response.json()
  assert.deepEqual(data.items.map((record) => record.id), ['keep'])
  response = await fetch(`${base}/history/delete`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ids: ['drop'] }) })
  assert.equal(response.status, 404)
  response = await fetch(`${base}/history/delete`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ids: [] }) })
  assert.equal(response.status, 400)
})

test('stripImageMetadata removes PNG prompt/workflow text chunks without touching pixel chunks', () => {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  const chunk = (type, data) => {
    const length = Buffer.alloc(4)
    length.writeUInt32BE(data.length, 0)
    return Buffer.concat([length, Buffer.from(type, 'latin1'), data, Buffer.alloc(4)])
  }
  const ihdr = chunk('IHDR', Buffer.alloc(13, 1))
  const text = chunk('tEXt', Buffer.from('prompt\0{"secret":"workflow"}', 'latin1'))
  const idat = chunk('IDAT', Buffer.from([9, 8, 7, 6, 5]))
  const iend = chunk('IEND', Buffer.alloc(0))
  const png = Buffer.concat([signature, ihdr, text, idat, iend])
  const clean = stripImageMetadata(png)
  assert.equal(clean.includes('secret'), false)
  assert.equal(clean.includes('tEXt'), false)
  assert.deepEqual(clean, Buffer.concat([signature, ihdr, idat, iend]))
  const notPng = Buffer.from('not a png')
  assert.deepEqual(stripImageMetadata(notPng), notPng)
})

test('deleting a history record permanently removes its original output and leaves unrelated originals', async (t) => {
  const f = await setup(t)
  await f.store.add(f.job('keep', 'first.png', '2026-12-27T04:00:00.000Z'))
  await f.store.add(f.job('drop', 'second.png', '2026-12-27T05:00:00.000Z'))
  await f.store.remove('drop')
  await assert.rejects(() => readFile(path.join(f.sourceDir, 'second.png')), (error) => error.code === 'ENOENT')
  assert.deepEqual(await readFile(path.join(f.sourceDir, 'first.png')), f.bytesOne)
  const listed = await f.store.list()
  assert.deepEqual(listed.map((record) => record.id), ['keep'])
  assert.equal('sourceFile' in listed[0].images[0], false)
})
