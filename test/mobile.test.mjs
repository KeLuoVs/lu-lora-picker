import test from 'node:test'
import assert from 'node:assert/strict'
import os from 'node:os'
import path from 'node:path'
import { mkdtemp, rm } from 'node:fs/promises'
import { MobileServer } from '../lib/mobile.js'

test('mobile companion serves a token-gated phone page and relays generation/results to the desktop generator', async (t) => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'lu-mobile-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const calls = []
  const store = {
    async inventory() {
      return {
        total: 3,
        items: [
          { filename: 'char.safetensors', title: '角色甲', name: 'char', category: '角色 · 测试', slot: 'character', weight: 0.85, triggers: ['alpha_trigger'], coverUrl: '/api/lora-picker-e96f84ac/cover?file=char.safetensors&v=1' },
          { filename: 'style.safetensors', title: '画风乙' },
          { filename: 'turbo.safetensors', title: 'Turbo' },
        ],
        active: {
          character: { filename: 'char.safetensors', weight: 0.85 },
          style: { filename: 'style.safetensors', weight: 0.65 },
          accelerator: { filename: 'turbo.safetensors', weight: 1 },
        },
      }
    },
    async readCover(file) {
      calls.push(['cover', file])
      return { data: Buffer.from('cover-bytes'), mime: 'image/jpeg' }
    },
    async select(filename) {
      calls.push(['select', filename])
      return { active: { character: { filename, weight: 0.85 }, style: { filename: 'style.safetensors', weight: 0.65 }, accelerator: { filename: 'turbo.safetensors', weight: 1 } }, selected: { slot: 'character', filename, weight: 0.85 } }
    },
    async setWeight(slot, weight) {
      calls.push(['setWeight', slot, weight])
      return { active: { character: { filename: 'char.safetensors', weight }, style: { filename: 'style.safetensors', weight: 0.65 }, accelerator: { filename: 'turbo.safetensors', weight: 1 } }, slot, weight }
    },
  }
  const generator = {
    async start(text) { calls.push(['start', text]); return 'job-mobile-1' },
    async startEdit(args) { calls.push(['startEdit', args]); return 'job-edit-1' },
    getJob(id) {
      if (id === 'job-edit-1') return { id, status: 'done', phase: '生成完成', mode: 'edit', error: null, seed: 43, steps: 10, images: [{ filename: 'edit.png' }] }
      if (id !== 'job-mobile-1') return null
      return { id, status: 'done', phase: '生成完成', mode: 'generate', error: null, seed: 42, steps: 10, images: [{ filename: 'out.png' }] }
    },
    async image(id, index) {
      if (id === 'job-edit-1') return { data: Buffer.from('edited-bytes'), mime: 'image/png', filename: 'edit.png' }
      assert.equal(id, 'job-mobile-1')
      assert.equal(index, 0)
      return { data: Buffer.from('generated-bytes'), mime: 'image/png', downloadName: 'Lu_test_1.png' }
    },
  }
  const historyStore = {
    async list() {
      return [{
        id: 'hist-1', createdAt: '2026-12-27T08:00:00.000Z', finishedAt: '2026-12-27T08:00:01.000Z',
        mode: 'edit', text: '把外套换成红裙子', images: [{ filename: 'hist.png' }],
      }]
    },
    async image(id, index) {
      assert.equal(id, 'hist-1')
      assert.equal(index, 0)
      return { data: Buffer.from('history-bytes'), mime: 'image/png', downloadName: 'Lu_hist_1.png' }
    },
  }
  const tagStore = {
    async list() {
      return { groups: ['基础'], tags: [{ id: 'pair', group: '基础', zh: '一男一女', prompt: '1girl, 1boy, hetero', en: '1girl, 1boy, hetero' }], total: 1 }
    },
  }
  const editDir = path.join(dir, 'edit_inputs')
  const server = new MobileServer({ store, generator, historyStore, tagStore, editDir, port: 0, host: '127.0.0.1', tokenFile: path.join(dir, 'mobile_token.txt') })
  await server.start()
  t.after(() => server.stop())
  const info = server.info()
  assert.equal(info.running, true)
  assert.ok(info.token.length >= 16)
  const base = `http://127.0.0.1:${info.port}`

  let response = await fetch(`${base}/`)
  assert.equal(response.status, 200)
  const html = await response.text()
  assert.match(html, /鹿Lu · 手机端/u)
  assert.match(html, /当前 LoRA 槽位/u)
  assert.equal(html.includes(info.token), false)

  response = await fetch(`${base}/api/state`)
  assert.equal(response.status, 401)
  response = await fetch(`${base}/api/state`, { headers: { 'X-Lu-Token': 'wrong-token' } })
  assert.equal(response.status, 401)

  const authHeaders = { 'X-Lu-Token': info.token }
  response = await fetch(`${base}/api/state`, { headers: authHeaders })
  assert.equal(response.status, 200)
  const state = await response.json()
  assert.equal(state.ok, true)
  assert.equal(state.total, 3)
  assert.equal(state.active.character.title, '角色甲')
  assert.equal(state.active.character.weight, 0.85)
  assert.equal(state.history.length, 1)
  assert.equal(state.history[0].mode, 'edit')
  assert.match(state.history[0].image, /\/api\/history-image\?id=hist-1&index=0/)

  response = await fetch(`${base}/api/generate`, { method: 'POST', headers: { ...authHeaders, 'Content-Type': 'application/json' }, body: JSON.stringify({ text: '樱花树下的女孩' }) })
  assert.equal(response.status, 200)
  const submitted = await response.json()
  assert.equal(submitted.jobId, 'job-mobile-1')
  assert.deepEqual(calls.at(-1), ['start', '樱花树下的女孩'])

  response = await fetch(`${base}/api/loras`, { headers: authHeaders })
  assert.equal(response.status, 200)
  const loras = await response.json()
  assert.equal(loras.items.length, 3)
  assert.equal(loras.items[0].title, '角色甲')
  assert.equal(loras.items[0].trigger, 'alpha_trigger')
  assert.equal(loras.items[0].coverUrl, '/api/cover?file=char.safetensors&v=1')
  response = await fetch(`${base}/api/cover?file=char.safetensors&token=${encodeURIComponent(info.token)}`)
  assert.equal(response.status, 200)
  assert.equal(Buffer.from(await response.arrayBuffer()).toString(), 'cover-bytes')
  response = await fetch(`${base}/api/select`, { method: 'POST', headers: { ...authHeaders, 'Content-Type': 'application/json' }, body: JSON.stringify({ filename: 'char.safetensors' }) })
  assert.equal(response.status, 200)
  assert.equal((await response.json()).active.character.filename, 'char.safetensors')
  response = await fetch(`${base}/api/weight`, { method: 'POST', headers: { ...authHeaders, 'Content-Type': 'application/json' }, body: JSON.stringify({ slot: 'character', weight: 0.7 }) })
  assert.equal(response.status, 200)
  assert.equal((await response.json()).weight, 0.7)
  assert.ok(calls.some((call) => call[0] === 'select' && call[1] === 'char.safetensors'))
  assert.ok(calls.some((call) => call[0] === 'setWeight' && call[1] === 'character' && call[2] === 0.7))
  response = await fetch(`${base}/api/select`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ filename: 'char.safetensors' }) })
  assert.equal(response.status, 401)

  response = await fetch(`${base}/api/tags`, { headers: authHeaders })
  assert.equal(response.status, 200)
  const tags = await response.json()
  assert.equal(tags.total, 1)
  assert.equal(tags.tags[0].zh, '一男一女')

  const uploadPng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 5, 6, 7, 8])
  response = await fetch(`${base}/api/edit/upload`, { method: 'POST', headers: { ...authHeaders, 'Content-Type': 'image/png' }, body: uploadPng })
  assert.equal(response.status, 200)
  const uploaded = await response.json()
  assert.match(uploaded.url, /^\/api\/edit-input\?id=/)
  response = await fetch(`${base}/api/edit-input?id=${uploaded.id}&token=${encodeURIComponent(info.token)}`)
  assert.equal(response.status, 200)
  assert.deepEqual(Buffer.from(await response.arrayBuffer()), uploadPng)
  response = await fetch(`${base}/api/edit`, { method: 'POST', headers: { ...authHeaders, 'Content-Type': 'application/json' }, body: JSON.stringify({ instruction: '把外套换成红裙子', strength: 0.5, sourceHistoryId: 'hist-1' }) })
  assert.equal(response.status, 200)
  assert.equal((await response.json()).jobId, 'job-edit-1')
  let editCall = calls.filter((call) => call[0] === 'startEdit').at(-1)[1]
  assert.equal(editCall.instruction, '把外套换成红裙子')
  assert.equal(editCall.strength, 0.5)
  assert.equal(Buffer.from(editCall.inputData).toString(), 'history-bytes')
  response = await fetch(`${base}/api/edit`, { method: 'POST', headers: { ...authHeaders, 'Content-Type': 'application/json' }, body: JSON.stringify({ instruction: '修清晰一点', strength: 0.3, sourceInputId: uploaded.id }) })
  assert.equal(response.status, 200)
  editCall = calls.filter((call) => call[0] === 'startEdit').at(-1)[1]
  assert.deepEqual(editCall.inputData, uploadPng)
  response = await fetch(`${base}/api/job?id=job-edit-1`, { headers: authHeaders })
  assert.equal(response.status, 200)
  const editJob = await response.json()
  assert.equal(editJob.job.mode, 'edit')
  assert.equal(editJob.job.images[0].url, '/api/image?job=job-edit-1&index=0')
  response = await fetch(`${base}/api/image?job=job-edit-1&index=0&token=${encodeURIComponent(info.token)}`)
  assert.equal(response.status, 200)
  assert.equal(Buffer.from(await response.arrayBuffer()).toString(), 'edited-bytes')
  response = await fetch(`${base}/api/edit/upload`, { method: 'POST', headers: { ...authHeaders, 'Content-Type': 'image/png' }, body: Buffer.from('not-image') })
  assert.equal(response.status, 400)
  response = await fetch(`${base}/api/edit`, { method: 'POST', headers: { ...authHeaders, 'Content-Type': 'application/json' }, body: JSON.stringify({ instruction: '改一下' }) })
  assert.equal(response.status, 400)

  response = await fetch(`${base}/api/job?id=job-mobile-1`, { headers: authHeaders })
  assert.equal(response.status, 200)
  const job = await response.json()
  assert.equal(job.job.status, 'done')
  assert.equal(job.job.images[0].url, '/api/image?job=job-mobile-1&index=0')
  assert.equal(job.job.images[0].downloadUrl, '/api/image?job=job-mobile-1&index=0&download=1')

  response = await fetch(`${base}/api/image?job=job-mobile-1&index=0&token=${encodeURIComponent(info.token)}`)
  assert.equal(response.status, 200)
  assert.equal(Buffer.from(await response.arrayBuffer()).toString(), 'generated-bytes')
  response = await fetch(`${base}/api/image?job=job-mobile-1&index=0&download=1`, { headers: authHeaders })
  assert.equal(response.headers.get('content-disposition'), 'attachment; filename="Lu_test_1.png"')
  response = await fetch(`${base}/api/history-image?id=hist-1&index=0&token=${encodeURIComponent(info.token)}`)
  assert.equal(response.status, 200)
  assert.equal(Buffer.from(await response.arrayBuffer()).toString(), 'history-bytes')

  response = await fetch(`${base}/api/generate`, { method: 'POST', headers: { ...authHeaders, 'Content-Type': 'application/json' }, body: JSON.stringify({ text: '   ' }) })
  assert.equal(response.status, 400)
  response = await fetch(`${base}/api/nope`, { headers: authHeaders })
  assert.equal(response.status, 404)
  await server.stop()
  assert.equal(server.info().running, false)
})
