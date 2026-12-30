import { promises as fs } from 'node:fs'
import path from 'node:path'
import { randomBytes } from 'node:crypto'
import { API_BASE, LoraStoreError } from './store.js'
import { buildZip } from './zip.js'
import { getConfig } from './config.js'

const MIME = Object.freeze({
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
})

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
const PNG_METADATA_CHUNKS = new Set(['tEXt', 'zTXt', 'iTXt', 'tIME', 'eXIf'])

/**
 * Remove prompt/workflow metadata chunks from a PNG without touching pixels.
 * ComfyUI embeds the full prompt graph in tEXt chunks, so every image leaving
 * the plugin (view, save, ZIP) is stripped first. Non-PNG or malformed data is
 * returned unchanged.
 */
export function stripImageMetadata(data) {
  const buffer = Buffer.isBuffer(data) ? data : Buffer.from(data)
  if (buffer.length < 8 || !buffer.subarray(0, 8).equals(PNG_SIGNATURE)) return buffer
  const parts = [buffer.subarray(0, 8)]
  let offset = 8
  let sawEnd = false
  while (offset + 12 <= buffer.length) {
    const length = buffer.readUInt32BE(offset)
    const type = buffer.toString('latin1', offset + 4, offset + 8)
    const total = 12 + length
    if (offset + total > buffer.length) return buffer
    if (!PNG_METADATA_CHUNKS.has(type)) parts.push(buffer.subarray(offset, offset + total))
    offset += total
    if (type === 'IEND') {
      sawEnd = true
      break
    }
  }
  if (!sawEnd) return buffer
  return Buffer.concat(parts)
}

function pad(value) {
  return String(value).padStart(2, '0')
}

function imageMime(filename) {
  return MIME[path.extname(String(filename || '')).toLowerCase()] || 'image/png'
}

/** Local-time slug used in user-facing download file names. */
export function timestampSlug(value) {
  const date = value ? new Date(value) : new Date()
  if (Number.isNaN(date.getTime())) return 'unknown'
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}_${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`
}

export function downloadFilename(dateValue, index, ext = '.png') {
  const safeExt = MIME[String(ext).toLowerCase()] ? String(ext).toLowerCase() : '.png'
  return `Lu_${timestampSlug(dateValue)}_${Number(index) + 1}${safeExt}`
}

function sortRecords(records) {
  return [...records].sort((a, b) => {
    const ta = Date.parse(a.finishedAt || a.createdAt || '') || 0
    const tb = Date.parse(b.finishedAt || b.createdAt || '') || 0
    return tb - ta
  })
}

/**
 * Durable generation history. Images are copied out of ComfyUI's output folder
 * into a dedicated history directory so later cleanup there does not break the list.
 */
export class HistoryStore {
  constructor({ indexFile, historyDir, outputDir = getConfig().comfyOutputDir, apiBase = API_BASE, maxRecords = 200 } = {}) {
    this.indexFile = indexFile
    this.historyDir = historyDir
    this.outputDir = path.resolve(outputDir)
    this.apiBase = apiBase
    this.maxRecords = maxRecords
    this._queue = Promise.resolve()
  }

  _enqueue(operation) {
    const run = this._queue.then(operation, operation)
    this._queue = run.then(() => undefined, () => undefined)
    return run
  }

  async _readIndex() {
    let text
    try {
      text = await fs.readFile(this.indexFile, 'utf8')
    } catch (error) {
      if (error?.code === 'ENOENT') return []
      return []
    }
    let parsed
    try {
      parsed = JSON.parse(text.replace(/^\uFEFF/, ''))
    } catch {
      return []
    }
    const list = Array.isArray(parsed) ? parsed : (parsed && Array.isArray(parsed.records) ? parsed.records : [])
    return list.filter((record) => record && typeof record === 'object' && typeof record.id === 'string' && Array.isArray(record.images))
  }

  async _writeIndex(records) {
    await fs.mkdir(path.dirname(this.indexFile), { recursive: true })
    const temp = `${this.indexFile}.${process.pid}.${randomBytes(5).toString('hex')}.tmp`
    try {
      await fs.writeFile(temp, JSON.stringify(records, null, 2) + '\n', 'utf8')
      await fs.rename(temp, this.indexFile)
    } catch (error) {
      try { await fs.unlink(temp) } catch {}
      throw error
    }
  }

  publicRecord(record) {
    const images = (Array.isArray(record.images) ? record.images : []).map((image, position) => {
      const index = Number.isInteger(image.index) ? image.index : position
      const query = `id=${encodeURIComponent(record.id)}&index=${index}`
      const sourceName = image.filename || image.file || `image-${index}.png`
      return {
        index,
        filename: sourceName,
        url: `${this.apiBase}/history-image?${query}`,
        downloadUrl: `${this.apiBase}/history-image?${query}&download=1`,
        downloadName: downloadFilename(record.finishedAt || record.createdAt, index, path.extname(image.file || sourceName)),
        mime: image.mime || imageMime(sourceName),
        size: typeof image.size === 'number' ? image.size : null,
      }
    })
    return {
      id: record.id,
      createdAt: record.createdAt || null,
      finishedAt: record.finishedAt || record.createdAt || null,
      promptId: record.promptId || null,
      text: record.text || '',
      prompt: record.prompt || '',
      negative: record.negative || '',
      seed: record.seed ?? null,
      steps: record.steps ?? null,
      cfg: record.cfg ?? null,
      sampler: record.sampler || null,
      scheduler: record.scheduler || null,
      width: record.width ?? null,
      height: record.height ?? null,
      turbo: record.turbo === true,
      heteroGuard: record.heteroGuard === true,
      mode: record.mode === 'edit' ? 'edit' : 'generate',
      editInstruction: typeof record.editInstruction === 'string' ? record.editInstruction : null,
      strength: typeof record.strength === 'number' ? record.strength : null,
      optimizedText: typeof record.optimizedText === 'string' ? record.optimizedText : null,
      optimizedNegative: typeof record.optimizedNegative === 'string' ? record.optimizedNegative : null,
      optimization: record.optimization && typeof record.optimization === 'object' ? record.optimization : null,
      identity: record.identity && typeof record.identity === 'object' ? record.identity : null,
      loras: Array.isArray(record.loras) ? record.loras : [],
      pose: record.pose || null,
      images,
    }
  }

  /** Newest-first list of public history records. */
  async list() {
    const records = sortRecords(await this._readIndex())
    return records.map((record) => this.publicRecord(record))
  }

  /** Copy generated images and prepend one completed job to the history index. */
  add(job) {
    return this._enqueue(async () => {
      if (!job || typeof job.id !== 'string' || job.id.trim() === '') {
        throw new LoraStoreError('invalid-request', 400, 'history record id is required')
      }
      const existing = await this._readIndex()
      const duplicate = existing.find((record) => record.id === job.id)
      if (duplicate) return this.publicRecord(duplicate)
      const sourceImages = Array.isArray(job.images) ? job.images : []
      if (sourceImages.length === 0) throw new LoraStoreError('history-write-failed', 500, 'No images to store in history')
      await fs.mkdir(this.historyDir, { recursive: true })
      const savedImages = []
      try {
        for (let index = 0; index < sourceImages.length; index += 1) {
          const source = sourceImages[index]
          if (!source || typeof source.absolutePath !== 'string') throw new Error('Generated image path is missing')
          const sourceName = source.filename || path.basename(source.absolutePath)
          const extRaw = path.extname(sourceName).toLowerCase()
          const ext = MIME[extRaw] ? extRaw : '.png'
          const file = `${job.id.replace(/[^A-Za-z0-9._-]/g, '_')}-${index}${ext}`
          const destination = path.join(this.historyDir, file)
          if (path.resolve(destination) !== path.resolve(source.absolutePath)) {
            const raw = await fs.readFile(source.absolutePath)
            await fs.writeFile(destination, ext === '.png' ? stripImageMetadata(raw) : raw)
          }
          const stat = await fs.stat(destination)
          savedImages.push({
            index,
            filename: sourceName,
            file,
            mime: imageMime(sourceName),
            size: stat.size,
            sourceFile: path.resolve(source.absolutePath),
          })
        }
      } catch (error) {
        for (const image of savedImages) {
          try { await fs.unlink(path.join(this.historyDir, image.file)) } catch {}
        }
        throw new LoraStoreError('history-write-failed', 500, error?.message ?? 'Could not copy generated images into history')
      }
      const record = {
        id: job.id,
        createdAt: job.createdAt || new Date().toISOString(),
        finishedAt: job.finishedAt || new Date().toISOString(),
        promptId: job.promptId || null,
        text: typeof job.text === 'string' ? job.text : '',
        prompt: typeof job.prompt === 'string' ? job.prompt : '',
        negative: typeof job.negative === 'string' ? job.negative : '',
        seed: job.seed ?? null,
        steps: job.steps ?? null,
        cfg: job.cfg ?? null,
        sampler: job.sampler || null,
        scheduler: job.scheduler || null,
        width: job.width ?? null,
        height: job.height ?? null,
        turbo: job.turbo === true,
        heteroGuard: job.heteroGuard === true,
        mode: job.mode === 'edit' ? 'edit' : 'generate',
        editInstruction: typeof job.editInstruction === 'string' ? job.editInstruction : null,
        strength: typeof job.strength === 'number' ? job.strength : null,
        optimizedText: typeof job.optimizedText === 'string' ? job.optimizedText : null,
        optimizedNegative: typeof job.optimizedNegative === 'string' ? job.optimizedNegative : null,
        optimization: job.optimization && typeof job.optimization === 'object' ? job.optimization : null,
        identity: job.identity && typeof job.identity === 'object' ? job.identity : null,
        loras: Array.isArray(job.loras) ? job.loras : [],
        pose: job.pose || null,
        images: savedImages,
      }
      const all = [record, ...existing.filter((item) => item.id !== record.id)]
      const kept = all.slice(0, this.maxRecords)
      const dropped = all.slice(this.maxRecords)
      try {
        await this._writeIndex(kept)
      } catch (error) {
        for (const image of savedImages) {
          try { await fs.unlink(path.join(this.historyDir, image.file)) } catch {}
        }
        throw new LoraStoreError('history-write-failed', 500, error?.message ?? 'Could not write history index')
      }
      for (const old of dropped) {
        for (const image of old.images || []) {
          if (typeof image.file === 'string' && /^[A-Za-z0-9._-]+$/u.test(image.file)) {
            try { await fs.unlink(path.join(this.historyDir, image.file)) } catch {}
          }
        }
      }
      return this.publicRecord(record)
    })
  }

  async image(id, index) {
    const recordId = typeof id === 'string' ? id : ''
    const records = await this._readIndex()
    const record = records.find((item) => item.id === recordId)
    const images = record && Array.isArray(record.images) ? record.images : []
    const image = images.find((item, position) => (Number.isInteger(item.index) ? item.index : position) === index)
    if (!image || typeof image.file !== 'string' || !/^[A-Za-z0-9._-]+$/u.test(image.file)) {
      throw new LoraStoreError('not-found', 404, '找不到这张历史图片。')
    }
    let data
    try {
      data = await fs.readFile(path.join(this.historyDir, image.file))
    } catch {
      throw new LoraStoreError('not-found', 404, '历史图片文件已不存在。')
    }
    return {
      data: stripImageMetadata(data),
      mime: image.mime || imageMime(image.file),
      filename: image.filename || image.file,
      downloadName: downloadFilename(record.finishedAt || record.createdAt, index, path.extname(image.file)),
    }
  }

  /** Delete one history record and its copied image files. */
  remove(id) {
    return this._enqueue(async () => {
      const recordId = typeof id === 'string' ? id.trim() : ''
      if (!recordId) throw new LoraStoreError('invalid-request', 400, 'history id is required')
      const records = await this._readIndex()
      const record = records.find((item) => item.id === recordId)
      if (!record) throw new LoraStoreError('history-not-found', 404, '找不到这条历史记录。')
      const kept = records.filter((item) => item.id !== recordId)
      try {
        await this._writeIndex(kept)
      } catch (error) {
        throw new LoraStoreError('history-write-failed', 500, error?.message ?? 'Could not update history index')
      }
      for (const image of record.images || []) {
        if (typeof image.file === 'string' && /^[A-Za-z0-9._-]+$/u.test(image.file)) {
          try { await fs.unlink(path.join(this.historyDir, image.file)) } catch {}
        }
      }
      await this._deleteOriginals(record)
      return { removed: { id: record.id, images: Array.isArray(record.images) ? record.images.length : 0 }, remaining: kept.length }
    })
  }

  /** Delete several history records and their copied images in one index write. */
  removeMany(rawIds) {
    return this._enqueue(async () => {
      if (!Array.isArray(rawIds)) throw new LoraStoreError('invalid-request', 400, 'ids must be an array')
      const ids = [...new Set(rawIds.filter((id) => typeof id === 'string' && id.trim() !== '').map((id) => id.trim()))]
      if (ids.length === 0) throw new LoraStoreError('invalid-request', 400, 'ids must not be empty')
      const records = await this._readIndex()
      const wanted = new Set(ids)
      const removed = records.filter((record) => wanted.has(record.id))
      if (removed.length === 0) throw new LoraStoreError('history-not-found', 404, '找不到选中的历史记录。')
      const kept = records.filter((record) => !wanted.has(record.id))
      try {
        await this._writeIndex(kept)
      } catch (error) {
        throw new LoraStoreError('history-write-failed', 500, error?.message ?? 'Could not update history index')
      }
      for (const record of removed) {
        for (const image of record.images || []) {
          if (typeof image.file === 'string' && /^[A-Za-z0-9._-]+$/u.test(image.file)) {
            try { await fs.unlink(path.join(this.historyDir, image.file)) } catch {}
          }
        }
        await this._deleteOriginals(record)
      }
      return { removedIds: removed.map((record) => record.id), removedCount: removed.length, remaining: kept.length }
    })
  }

  /** Build a store-only ZIP containing the selected history images. */
  async zip(rawIds) {
    if (!Array.isArray(rawIds)) throw new LoraStoreError('invalid-request', 400, 'ids must be an array')
    const ids = [...new Set(rawIds.filter((id) => typeof id === 'string' && id.trim() !== '').map((id) => id.trim()))]
    if (ids.length === 0) throw new LoraStoreError('invalid-request', 400, 'ids must not be empty')
    const records = await this._readIndex()
    const byId = new Map(records.map((record) => [record.id, record]))
    const files = []
    const usedNames = new Set()
    for (const id of ids) {
      const record = byId.get(id)
      if (!record) continue
      for (let position = 0; position < record.images.length; position += 1) {
        const image = record.images[position]
        if (!image || typeof image.file !== 'string' || !/^[A-Za-z0-9._-]+$/u.test(image.file)) continue
        let data
        try {
          data = await fs.readFile(path.join(this.historyDir, image.file))
        } catch {
          continue
        }
        const index = Number.isInteger(image.index) ? image.index : position
        const baseName = downloadFilename(record.finishedAt || record.createdAt, index, path.extname(image.file))
        let name = baseName
        let suffix = 2
        while (usedNames.has(name)) {
          const ext = path.extname(baseName)
          name = `${baseName.slice(0, -ext.length)}_${suffix++}${ext}`
        }
        usedNames.add(name)
        files.push({ name, data: stripImageMetadata(data), date: record.finishedAt || record.createdAt })
      }
    }
    if (files.length === 0) throw new LoraStoreError('history-not-found', 404, '选中的历史图片已不存在。')
    return {
      data: buildZip(files),
      filename: `Lu_history_${timestampSlug(new Date())}.zip`,
      count: files.length,
    }
  }

  /** Remove the original ComfyUI output belonging to a deleted history record (never outside outputDir). */
  async _deleteOriginals(record) {
    for (const image of record.images || []) {
      let candidate = null
      if (typeof image.sourceFile === 'string' && image.sourceFile !== '') {
        candidate = image.sourceFile
      } else if (typeof image.filename === 'string' && /^[A-Za-z0-9._ -]+$/u.test(image.filename)) {
        candidate = path.join(this.outputDir, 'Anima', image.filename)
      }
      if (!candidate) continue
      const resolved = path.resolve(candidate)
      const relative = path.relative(this.outputDir, resolved)
      if (relative.startsWith('..') || path.isAbsolute(relative)) continue
      try { await fs.unlink(resolved) } catch {}
    }
  }
}
