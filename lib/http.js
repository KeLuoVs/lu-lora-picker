import { API_BASE, LoraStoreError } from './store.js'
import { getConfig } from './config.js'
import { promises as fs } from 'node:fs'
import path from 'node:path'
import { randomBytes } from 'node:crypto'

const MAX_BODY_BYTES = 16 * 1024
const MAX_UPLOAD_BYTES = 25 * 1024 * 1024
const EDIT_INPUT_ID = /^[A-Za-z0-9_-]{6,80}$/u

function sendJson(res, status, payload, extraHeaders = {}) {
  if (res.writableEnded || res.destroyed) return
  const body = Buffer.from(JSON.stringify(payload), 'utf8')
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': body.length,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    ...extraHeaders,
  })
  res.end(body)
}

function sendError(res, error) {
  if (error instanceof LoraStoreError) {
    sendJson(res, error.status, { ok: false, error: { code: error.code, message: error.message } })
    return
  }
  sendJson(res, 500, { ok: false, error: { code: 'internal-error', message: 'Unexpected server error' } })
}

function methodNotAllowed(res, allowed) {
  sendJson(res, 405, { ok: false, error: { code: 'method-not-allowed', message: `Use ${allowed}` } }, { Allow: allowed })
}

function attachmentHeader(filename) {
  const safe = String(filename || 'Lu_image.png').replace(/[^A-Za-z0-9._-]/gu, '_')
  return `attachment; filename="${safe}"`
}

async function readJson(req) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > MAX_BODY_BYTES) {
      throw new LoraStoreError('payload-too-large', 413, 'Request body is too large')
    }
    chunks.push(chunk)
  }
  let parsed
  try {
    parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    throw new LoraStoreError('invalid-json', 400, 'Request body must be valid JSON')
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new LoraStoreError('invalid-request', 400, 'Request body must be a JSON object')
  }
  return parsed
}

async function readBinary(req, maxBytes = MAX_UPLOAD_BYTES) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > maxBytes) throw new LoraStoreError('payload-too-large', 413, 'Image file is too large (max 25 MB)')
    chunks.push(chunk)
  }
  return Buffer.concat(chunks)
}

function detectImageBytes(buffer) {
  if (buffer.length >= 8 && buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) return { ext: '.png', mime: 'image/png' }
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return { ext: '.jpg', mime: 'image/jpeg' }
  if (buffer.length >= 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') return { ext: '.webp', mime: 'image/webp' }
  return null
}

/**
 * One authenticated prefix-route handler for the panel's inventory, selection,
 * and cover endpoints. The web server owns admission before this runs.
 */
export function createLoraApiHandler(store, { apiBase = API_BASE, tagStore = null, generator = null, historyStore = null, folderOpener = null, mobileInfo = null, characterStore = null, editDir = path.join(getConfig().dataDir, 'edit_inputs') } = {}) {
  return async function handleLoraApi(req, res) {
    try {
      const url = new URL(req.url ?? '/', 'http://lora-picker.local')
      if (!url.pathname.startsWith(apiBase)) {
        throw new LoraStoreError('not-found', 404, 'Unknown endpoint')
      }
      const endpoint = url.pathname.slice(apiBase.length) || '/'
      if (endpoint === '/inventory') {
        if (req.method !== 'GET') return methodNotAllowed(res, 'GET')
        return sendJson(res, 200, await store.inventory())
      }
      if (endpoint === '/characters') {
        if (req.method !== 'GET') return methodNotAllowed(res, 'GET')
        if (characterStore === null) throw new LoraStoreError('characters-unavailable', 503, '角色库尚未就绪。')
        return sendJson(res, 200, await characterStore.list({
          q: url.searchParams.get('q') || '',
          work: url.searchParams.get('work') || '',
          lora: url.searchParams.get('lora') || 'all',
          page: url.searchParams.get('page') || 1,
          pageSize: url.searchParams.get('pageSize') || 60,
          sort: url.searchParams.get('sort') || 'pop',
        }))
      }
      if (endpoint === '/characters/detail') {
        if (req.method !== 'GET') return methodNotAllowed(res, 'GET')
        if (characterStore === null) throw new LoraStoreError('characters-unavailable', 503, '角色库尚未就绪。')
        return sendJson(res, 200, await characterStore.detail(url.searchParams.get('id') || ''))
      }
      if (endpoint === '/characters/refresh') {
        if (req.method !== 'POST') return methodNotAllowed(res, 'POST')
        if (characterStore === null) throw new LoraStoreError('characters-unavailable', 503, '角色库尚未就绪。')
        const catalog = await characterStore.refresh()
        return sendJson(res, 200, { ok: true, total: catalog.total, stats: catalog.stats, source: catalog.source })
      }
      if (endpoint === '/characters/links') {
        if (req.method !== 'POST') return methodNotAllowed(res, 'POST')
        if (characterStore === null) throw new LoraStoreError('characters-unavailable', 503, '角色库尚未就绪。')
        const body = await readJson(req)
        const result = await characterStore.linkAction({ characterId: body.characterId, filename: body.filename, action: body.action, weight: body.weight })
        const detail = typeof body.characterId === 'string' ? await characterStore.detail(body.characterId) : null
        return sendJson(res, 200, { ...result, detail })
      }
      if (endpoint === '/character-thumb') {
        if (req.method !== 'GET') return methodNotAllowed(res, 'GET')
        if (characterStore === null) throw new LoraStoreError('characters-unavailable', 503, '角色库尚未就绪。')
        const thumb = await characterStore.readThumb(url.searchParams.get('file') || '')
        if (res.writableEnded || res.destroyed) return
        res.writeHead(200, { 'Content-Type': thumb.mime, 'Content-Length': thumb.data.length, 'Cache-Control': 'private, max-age=86400', 'X-Content-Type-Options': 'nosniff' })
        return res.end(thumb.data)
      }
      if (endpoint === '/identity' && req.method === 'GET') {
        if (characterStore === null) throw new LoraStoreError('characters-unavailable', 503, '角色库尚未就绪。')
        return sendJson(res, 200, { ok: true, identity: await characterStore.getIdentity(), resolved: await characterStore.resolveIdentity() })
      }
      if (endpoint === '/identity' && req.method === 'POST') {
        if (characterStore === null) throw new LoraStoreError('characters-unavailable', 503, '角色库尚未就绪。')
        const body = await readJson(req)
        const saved = await characterStore.setIdentity({ mode: body.mode, characterId: body.characterId, weight: body.weight })
        return sendJson(res, 200, { ...saved, resolved: await characterStore.resolveIdentity() })
      }
      if (endpoint === '/select') {
        if (req.method !== 'POST') return methodNotAllowed(res, 'POST')
        const body = await readJson(req)
        if (typeof body.filename !== 'string') {
          throw new LoraStoreError('invalid-request', 400, 'filename must be a string')
        }
        return sendJson(res, 200, await store.select(body.filename))
      }
      if (endpoint === '/weight') {
        if (req.method !== 'POST') return methodNotAllowed(res, 'POST')
        const body = await readJson(req)
        if (typeof body.slot !== 'string' || typeof body.weight !== 'number') {
          throw new LoraStoreError('invalid-request', 400, 'slot and numeric weight are required')
        }
        return sendJson(res, 200, await store.setWeight(body.slot, body.weight))
      }
      if (endpoint === '/delete-lora') {
        if (req.method !== 'POST') return methodNotAllowed(res, 'POST')
        const body = await readJson(req)
        if (typeof body.filename !== 'string') {
          throw new LoraStoreError('invalid-request', 400, 'filename must be a string')
        }
        return sendJson(res, 200, await store.delete(body.filename))
      }
      if (endpoint === '/cover') {
        if (req.method !== 'GET') return methodNotAllowed(res, 'GET')
        const cover = await store.readCover(url.searchParams.get('file'))
        if (res.writableEnded || res.destroyed) return
        res.writeHead(200, {
          'Content-Type': cover.mime,
          'Content-Length': cover.data.length,
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff',
        })
        return res.end(cover.data)
      }
      if (endpoint === '/tags') {
        if (req.method !== 'GET') return methodNotAllowed(res, 'GET')
        if (tagStore === null) return sendJson(res, 200, { ok: true, groups: [], tags: [], total: 0 })
        return sendJson(res, 200, { ok: true, ...(await tagStore.list()) })
      }
      if (endpoint === '/edit/upload') {
        if (req.method !== 'POST') return methodNotAllowed(res, 'POST')
        const data = await readBinary(req)
        const kind = detectImageBytes(data)
        if (kind === null) throw new LoraStoreError('invalid-request', 400, 'Only PNG, JPEG or WebP images can be uploaded')
        await fs.mkdir(editDir, { recursive: true })
        const id = randomBytes(12).toString('hex')
        await fs.writeFile(path.join(editDir, id + kind.ext), data)
        return sendJson(res, 200, { ok: true, id, url: `${apiBase}/edit-input?id=${id}`, filename: 'upload' + kind.ext, size: data.length })
      }
      if (endpoint === '/edit-input') {
        if (req.method !== 'GET') return methodNotAllowed(res, 'GET')
        const id = url.searchParams.get('id') || ''
        if (!EDIT_INPUT_ID.test(id)) throw new LoraStoreError('invalid-request', 400, 'Invalid edit input id')
        let found = null
        for (const ext of ['.png', '.jpg', '.jpeg', '.webp']) {
          try {
            const data = await fs.readFile(path.join(editDir, id + ext))
            found = { data, ext }
            break
          } catch (error) {
            if (error?.code !== 'ENOENT') throw error
          }
        }
        if (found === null) throw new LoraStoreError('not-found', 404, 'Edit input image not found')
        const mime = found.ext === '.png' ? 'image/png' : (found.ext === '.webp' ? 'image/webp' : 'image/jpeg')
        if (res.writableEnded || res.destroyed) return
        res.writeHead(200, {
          'Content-Type': mime,
          'Content-Length': found.data.length,
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff',
        })
        return res.end(found.data)
      }
      if (endpoint === '/edit') {
        if (req.method !== 'POST') return methodNotAllowed(res, 'POST')
        if (generator === null) throw new LoraStoreError('not-found', 404, 'Generation is unavailable')
        const body = await readJson(req)
        if (typeof body.instruction !== 'string' || body.instruction.trim() === '') {
          throw new LoraStoreError('empty-request', 400, '请先写一句话说明想怎么改图，再点开始改图。')
        }
        const level = typeof body.strength === 'number' && Number.isFinite(body.strength) ? body.strength : 0.55
        let inputData = null
        let inputExt = '.png'
        let inputFilename = 'source'
        if (typeof body.sourceJobId === 'string' && body.sourceJobId !== '') {
          const img = await generator.image(body.sourceJobId, 0)
          inputData = img.data
          inputFilename = img.filename || 'generated'
          inputExt = img.mime === 'image/jpeg' ? '.jpg' : (img.mime === 'image/webp' ? '.webp' : '.png')
        } else if (typeof body.sourceHistoryId === 'string' && body.sourceHistoryId !== '') {
          if (historyStore === null) throw new LoraStoreError('not-found', 404, 'History is unavailable')
          const img = await historyStore.image(body.sourceHistoryId, 0)
          inputData = img.data
          inputFilename = img.filename || 'history'
          inputExt = img.mime === 'image/jpeg' ? '.jpg' : (img.mime === 'image/webp' ? '.webp' : '.png')
        } else if (typeof body.sourceInputId === 'string' && body.sourceInputId !== '') {
          const id = body.sourceInputId
          if (!EDIT_INPUT_ID.test(id)) throw new LoraStoreError('invalid-request', 400, 'Invalid edit input id')
          for (const ext of ['.png', '.jpg', '.jpeg', '.webp']) {
            try {
              inputData = await fs.readFile(path.join(editDir, id + ext))
              inputExt = ext
              inputFilename = 'upload' + ext
              break
            } catch (error) {
              if (error?.code !== 'ENOENT') throw error
            }
          }
          if (inputData === null) throw new LoraStoreError('not-found', 404, 'Uploaded edit image not found')
        } else {
          throw new LoraStoreError('invalid-request', 400, 'sourceHistoryId or sourceInputId is required')
        }
        const jobId = await generator.startEdit({ inputData, inputExt, inputFilename, instruction: body.instruction, strength: level })
        return sendJson(res, 200, { ok: true, jobId })
      }
      if (endpoint === '/generate') {
        if (req.method !== 'POST') return methodNotAllowed(res, 'POST')
        if (generator === null) throw new LoraStoreError('not-found', 404, 'Generation is unavailable')
        const body = await readJson(req)
        if (typeof body.text !== 'string') {
          throw new LoraStoreError('invalid-request', 400, 'text must be a string')
        }
        const jobId = await generator.start(body.text, { regional: body.regional !== false, boyAnchor: typeof body.boyAnchor === 'string' ? body.boyAnchor : '' })
        return sendJson(res, 200, { ok: true, jobId })
      }
      if (endpoint === '/generate/status') {
        if (req.method !== 'GET') return methodNotAllowed(res, 'GET')
        if (generator === null) throw new LoraStoreError('not-found', 404, 'Generation is unavailable')
        const job = generator.getJob(url.searchParams.get('id') || '')
        if (job === null) throw new LoraStoreError('not-found', 404, 'Generation job not found')
        return sendJson(res, 200, { ok: true, job })
      }
      if (endpoint === '/generate/active') {
        if (req.method !== 'GET') return methodNotAllowed(res, 'GET')
        if (generator === null) throw new LoraStoreError('not-found', 404, 'Generation is unavailable')
        const job = typeof generator.getActiveJob === 'function' ? generator.getActiveJob() : null
        return sendJson(res, 200, { ok: true, job })
      }
      if (endpoint === '/generated-image') {
        if (req.method !== 'GET') return methodNotAllowed(res, 'GET')
        if (generator === null) throw new LoraStoreError('not-found', 404, 'Generation is unavailable')
        const jobId = url.searchParams.get('job') || ''
        const indexText = url.searchParams.get('index') || '0'
        if (!/^\d+$/u.test(indexText)) throw new LoraStoreError('invalid-request', 400, 'index must be a non-negative integer')
        const image = await generator.image(jobId, Number(indexText))
        if (res.writableEnded || res.destroyed) return
        const headers = {
          'Content-Type': image.mime,
          'Content-Length': image.data.length,
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff',
        }
        if (url.searchParams.get('download') === '1') headers['Content-Disposition'] = attachmentHeader(image.downloadName || 'Lu_image.png')
        res.writeHead(200, headers)
        return res.end(image.data)
      }
      if (endpoint === '/history') {
        if (req.method === 'GET') {
          if (historyStore === null) return sendJson(res, 200, { ok: true, items: [], total: 0 })
          const items = await historyStore.list()
          return sendJson(res, 200, { ok: true, items, total: items.length })
        }
        if (req.method === 'DELETE') {
          if (historyStore === null) throw new LoraStoreError('not-found', 404, 'History is unavailable')
          const id = url.searchParams.get('id') || ''
          if (id === '') throw new LoraStoreError('invalid-request', 400, 'id must be a non-empty string')
          const result = await historyStore.remove(id)
          return sendJson(res, 200, { ok: true, ...result })
        }
        return methodNotAllowed(res, 'GET, DELETE')
      }
      if (endpoint === '/history/delete') {
        if (req.method !== 'POST') return methodNotAllowed(res, 'POST')
        if (historyStore === null) throw new LoraStoreError('not-found', 404, 'History is unavailable')
        const body = await readJson(req)
        if (!Array.isArray(body.ids)) throw new LoraStoreError('invalid-request', 400, 'ids must be an array')
        const result = await historyStore.removeMany(body.ids)
        return sendJson(res, 200, { ok: true, ...result })
      }
      if (endpoint === '/history/zip') {
        if (req.method !== 'POST') return methodNotAllowed(res, 'POST')
        if (historyStore === null) throw new LoraStoreError('not-found', 404, 'History is unavailable')
        const body = await readJson(req)
        if (!Array.isArray(body.ids)) throw new LoraStoreError('invalid-request', 400, 'ids must be an array')
        const archive = await historyStore.zip(body.ids)
        if (res.writableEnded || res.destroyed) return
        res.writeHead(200, {
          'Content-Type': 'application/zip',
          'Content-Disposition': attachmentHeader(archive.filename),
          'Content-Length': archive.data.length,
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff',
        })
        return res.end(archive.data)
      }
      if (endpoint === '/open-folder') {
        if (req.method !== 'POST') return methodNotAllowed(res, 'POST')
        if (folderOpener === null) throw new LoraStoreError('not-found', 404, 'Folder opener is unavailable')
        const body = await readJson(req)
        if (typeof body.folder !== 'string') throw new LoraStoreError('invalid-request', 400, 'folder must be a string')
        const folder = await folderOpener(body.folder)
        return sendJson(res, 200, { ok: true, folder: body.folder, path: folder })
      }
      if (endpoint === '/mobile-info') {
        if (req.method !== 'GET') return methodNotAllowed(res, 'GET')
        const info = typeof mobileInfo === 'function' ? mobileInfo() : { running: false, host: '', port: 0, urls: [], token: '', error: null }
        return sendJson(res, 200, { ok: true, mobile: info })
      }
      if (endpoint === '/history-image') {
        if (req.method !== 'GET') return methodNotAllowed(res, 'GET')
        if (historyStore === null) throw new LoraStoreError('not-found', 404, 'History is unavailable')
        const id = url.searchParams.get('id') || ''
        const indexText = url.searchParams.get('index') || '0'
        if (!/^\d+$/u.test(indexText)) throw new LoraStoreError('invalid-request', 400, 'index must be a non-negative integer')
        const image = await historyStore.image(id, Number(indexText))
        if (res.writableEnded || res.destroyed) return
        const headers = {
          'Content-Type': image.mime,
          'Content-Length': image.data.length,
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff',
        }
        if (url.searchParams.get('download') === '1') headers['Content-Disposition'] = attachmentHeader(image.downloadName || 'Lu_image.png')
        res.writeHead(200, headers)
        return res.end(image.data)
      }
      throw new LoraStoreError('not-found', 404, 'Unknown endpoint')
    } catch (error) {
      if (res.headersSent) {
        res.destroy()
        return
      }
      sendError(res, error)
    }
  }
}
