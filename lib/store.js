import { promises as fs } from 'node:fs'
import path from 'node:path'
import { randomBytes } from 'node:crypto'
import { getConfig } from './config.js'
import { resolveBuiltinMeta } from './lora_meta.js'

export const API_BASE = '/api/lora-picker-e96f84ac'
export const SLOT_KEYS = Object.freeze(['character', 'style', 'accelerator'])
export const DEFAULT_LOCATIONS = getConfig()

const IMAGE_TYPES = Object.freeze({
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.avif': 'image/avif',
})

/** An expected, user-presentable failure of the LoRA store. */
export class LoraStoreError extends Error {
  constructor(code, status = 500, message = code) {
    super(message)
    this.name = 'LoraStoreError'
    this.code = code
    this.status = status
  }
}

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function textOrNull(value) {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed === '' ? null : trimmed
}

export function emptyActive() {
  return { character: null, style: null, accelerator: null }
}

/** Map the catalogue's human category to the one slot it controls. */
export function slotForCategory(category) {
  if (typeof category !== 'string') return null
  const normalized = category.trim()
  if (normalized.startsWith('加速')) return 'accelerator'
  if (normalized.startsWith('角色')) return 'character'
  if (normalized.startsWith('画风')) return 'style'
  return null
}

function normalizeMetadata(raw) {
  const accent = typeof raw.accent === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(raw.accent)
    ? raw.accent
    : null
  return {
    title: textOrNull(raw.title),
    category: textOrNull(raw.category),
    weight: typeof raw.weight === 'number' && Number.isFinite(raw.weight) ? raw.weight : null,
    triggers: Array.isArray(raw.triggers)
      ? raw.triggers.filter((value) => typeof value === 'string').map((value) => value.trim()).filter(Boolean)
      : null,
    note: textOrNull(raw.note),
    accent,
    cover: textOrNull(raw.cover),
  }
}

function normalizedMetadataKey(key) {
  return key.replaceAll('\\', '/').replace(/^\.\//, '')
}

async function readMetadata(infoFile) {
  const warnings = []
  const entries = new Map()
  const order = new Map()
  let text
  try {
    text = await fs.readFile(infoFile, 'utf8')
  } catch (error) {
    warnings.push(error?.code === 'ENOENT' ? 'metadata-missing' : 'metadata-unavailable')
    return { entries, order, warnings }
  }
  let parsed
  try {
    parsed = JSON.parse(text.replace(/^\uFEFF/, ''))
  } catch {
    warnings.push('metadata-invalid')
    return { entries, order, warnings }
  }
  if (!isPlainObject(parsed)) {
    warnings.push('metadata-invalid')
    return { entries, order, warnings }
  }
  let index = 0
  for (const [rawKey, rawValue] of Object.entries(parsed)) {
    const key = normalizedMetadataKey(rawKey)
    if (!isPlainObject(rawValue)) {
      if (!warnings.includes('metadata-entry-invalid')) warnings.push('metadata-entry-invalid')
      index += 1
      continue
    }
    entries.set(key, normalizeMetadata(rawValue))
    order.set(key, index)
    index += 1
  }
  return { entries, order, warnings }
}

async function scanLoras(root, warn) {
  const found = []
  async function walk(absolute, relative) {
    let entries
    try {
      entries = await fs.readdir(absolute, { withFileTypes: true })
    } catch (error) {
      if (relative === '') {
        throw new LoraStoreError('loras-unavailable', 503, error?.message ?? 'LoRA directory is unavailable')
      }
      warn('subdirectory-unreadable')
      return
    }
    for (const entry of entries) {
      const nextAbsolute = path.join(absolute, entry.name)
      const nextRelative = relative === '' ? entry.name : `${relative}/${entry.name}`
      if (entry.isDirectory()) {
        await walk(nextAbsolute, nextRelative)
      } else if (entry.isFile() && entry.name.toLowerCase().endsWith('.safetensors')) {
        found.push({ filename: nextRelative, name: entry.name })
      }
    }
  }
  await walk(root, '')
  return found
}

function metadataForFile(metadata, file) {
  for (const key of [file.filename, file.name]) {
    if (metadata.entries.has(key)) return { key, meta: metadata.entries.get(key) }
  }
  return null
}

function resolveAsset(assetsDir, cover) {
  if (typeof cover !== 'string' || cover.trim() === '' || cover.includes('\0')) return null
  if (path.isAbsolute(cover) || path.win32.isAbsolute(cover) || /^[a-zA-Z]:/.test(cover)) return null
  const root = path.resolve(assetsDir)
  const resolved = path.resolve(root, cover)
  const relative = path.relative(root, resolved)
  if (relative === '' || relative.startsWith('..') || path.isAbsolute(relative)) return null
  const mime = IMAGE_TYPES[path.extname(resolved).toLowerCase()]
  if (mime === undefined) return null
  return { resolved, mime }
}

async function readActive(activeFile) {
  const active = emptyActive()
  const warnings = []
  let text
  try {
    text = await fs.readFile(activeFile, 'utf8')
  } catch (error) {
    if (error?.code !== 'ENOENT') warnings.push('active-unreadable')
    return { active, warnings }
  }
  let parsed
  try {
    parsed = JSON.parse(text.replace(/^\uFEFF/, ''))
  } catch {
    warnings.push('active-invalid')
    return { active, warnings }
  }
  if (!isPlainObject(parsed)) {
    warnings.push('active-invalid')
    return { active, warnings }
  }
  let invalid = false
  for (const slot of SLOT_KEYS) {
    const candidate = parsed[slot]
    if (candidate === null || candidate === undefined) continue
    if (
      isPlainObject(candidate)
      && typeof candidate.filename === 'string'
      && candidate.filename.trim() !== ''
      && typeof candidate.weight === 'number'
      && Number.isFinite(candidate.weight)
    ) {
      active[slot] = { filename: candidate.filename, weight: candidate.weight }
    } else {
      invalid = true
    }
  }
  if (invalid) warnings.push('active-invalid')
  return { active, warnings }
}

function activeDocument(active) {
  const document = emptyActive()
  for (const slot of SLOT_KEYS) {
    const selection = active?.[slot]
    if (selection !== null && selection !== undefined) {
      document[slot] = { filename: selection.filename, weight: selection.weight }
    }
  }
  return document
}

async function writeActive(activeFile, active) {
  const directory = path.dirname(activeFile)
  const basename = path.basename(activeFile)
  const temporary = path.join(
    directory,
    `.${basename}.${process.pid}.${randomBytes(6).toString('hex')}.tmp`,
  )
  const data = `${JSON.stringify(activeDocument(active), null, 2)}\n`
  try {
    await fs.writeFile(temporary, data, { encoding: 'utf8', flag: 'wx' })
    await fs.rename(temporary, activeFile)
  } catch (error) {
    await fs.unlink(temporary).catch(() => {})
    throw new LoraStoreError('active-write-failed', 500, error?.message ?? 'Could not write the active selection')
  }
}

/**
 * File-backed catalogue for one fixed local LoRA library. It reads the model
 * directory and catalogue on demand and serializes selection writes.
 */
export class LoraStore {
  constructor(options = {}) {
    this.loraDir = options.loraDir ?? DEFAULT_LOCATIONS.loraDir
    this.dataDir = options.dataDir ?? DEFAULT_LOCATIONS.dataDir
    this.activeFile = options.activeFile ?? DEFAULT_LOCATIONS.activeFile
    this.infoFile = path.join(this.dataDir, 'lora_info.json')
    this.assetsDir = path.join(this.dataDir, 'assets')
    this.apiBase = options.apiBase ?? API_BASE
    this._queue = Promise.resolve()
  }

  /** Discover every `.safetensors` file and join it with catalogue and selection data. */
  async inventory() {
    const warnings = []
    const [files, metadata, selection] = await Promise.all([
      scanLoras(this.loraDir, (code) => warnings.push(code)),
      readMetadata(this.infoFile),
      readActive(this.activeFile),
    ])
    warnings.push(...metadata.warnings, ...selection.warnings)
    const items = []
    let usedBuiltinMeta = false
    for (const file of files) {
      const matched = metadataForFile(metadata, file)
      let meta = matched?.meta ?? null
      if (meta === null) {
        // Fresh installs have no local lora_info.json: fall back to the bundled metadata
        // pack (by SHA-256 / filename) and then to the safetensors header metadata.
        const absPath = path.join(this.loraDir, ...String(file.filename).split('/'))
        meta = await resolveBuiltinMeta({ filename: file.filename, name: file.name, absPath }).catch(() => null)
        if (meta !== null) usedBuiltinMeta = true
      }
      let coverUrl = null
      if (meta?.cover !== null && meta?.cover !== undefined) {
        const asset = resolveAsset(this.assetsDir, meta.cover)
        if (asset !== null) {
          try {
            const stat = await fs.stat(asset.resolved)
            if (stat.isFile()) {
              const version = `${Math.trunc(stat.mtimeMs)}-${stat.size}`
              coverUrl = `${this.apiBase}/cover?file=${encodeURIComponent(file.filename)}&v=${encodeURIComponent(version)}`
            }
          } catch {
            // A missing or unreadable cover is represented by the UI artwork.
          }
        }
      }
      const category = meta?.category ?? null
      items.push({
        filename: file.filename,
        name: file.name,
        title: meta?.title ?? null,
        category,
        slot: slotForCategory(category),
        weight: meta?.weight ?? null,
        triggers: meta?.triggers ?? null,
        note: meta?.note ?? null,
        accent: meta?.accent ?? null,
        coverUrl,
        metadataFound: meta !== null,
        _order: matched === null ? null : metadata.order.get(matched.key) ?? null,
      })
    }
    items.sort((a, b) => {
      if (a._order !== null && b._order !== null) return a._order - b._order
      if (a._order !== null) return -1
      if (b._order !== null) return 1
      return a.filename.localeCompare(b.filename, 'en', { numeric: true, sensitivity: 'base' })
    })
    for (const item of items) delete item._order
    // The missing local lora_info.json is not a problem when the bundled pack / file metadata
    // already provides titles and triggers for every discovered LoRA.
    const finalWarnings = usedBuiltinMeta && metadata.warnings.includes('metadata-missing')
      ? [...new Set(warnings)].filter((code) => code !== 'metadata-missing')
      : [...new Set(warnings)]
    return {
      ok: true,
      total: items.length,
      items,
      active: selection.active,
      warnings: finalWarnings,
    }
  }

  /** Toggle the slot selected by this item's catalogue category. Calls are ordered. */
  select(filename) {
    const run = this._queue.then(() => this._select(filename))
    this._queue = run.then(() => undefined, () => undefined)
    return run
  }

  async _select(filename) {
    if (typeof filename !== 'string' || filename === '' || filename.length > 4096 || filename.includes('\0')) {
      throw new LoraStoreError('invalid-request', 400, 'filename must be a non-empty string')
    }
    const snapshot = await this.inventory()
    const item = snapshot.items.find((candidate) => candidate.filename === filename)
    if (item === undefined) {
      throw new LoraStoreError('not-found', 404, 'The LoRA is not present in the model directory')
    }
    if (item.slot === null) {
      throw new LoraStoreError(
        item.metadataFound ? 'unclassified' : 'metadata-missing',
        409,
        'The LoRA has no recognised category in lora_info.json',
      )
    }
    if (item.weight === null) {
      throw new LoraStoreError('weight-missing', 409, 'The LoRA has no numeric recommended weight in lora_info.json')
    }
    const next = activeDocument(snapshot.active)
    const currentlySelected = next[item.slot]?.filename === item.filename
    if (currentlySelected) {
      next[item.slot] = null
      await writeActive(this.activeFile, next)
      return {
        ok: true,
        active: next,
        selected: null,
        deselected: true,
      }
    }
    next[item.slot] = { filename: item.filename, weight: item.weight }
    await writeActive(this.activeFile, next)
    return {
      ok: true,
      active: next,
      selected: { slot: item.slot, filename: item.filename, weight: item.weight },
    }
  }

  /** Change the strength of an already selected slot. Calls are ordered with select(). */
  setWeight(slot, weight) {
    const run = this._queue.then(() => this._setWeight(slot, weight))
    this._queue = run.then(() => undefined, () => undefined)
    return run
  }

  async _setWeight(slot, weight) {
    if (!SLOT_KEYS.includes(slot)) {
      throw new LoraStoreError('invalid-request', 400, 'slot must be character, style, or accelerator')
    }
    if (typeof weight !== 'number' || !Number.isFinite(weight)) {
      throw new LoraStoreError('invalid-request', 400, 'weight must be a finite number')
    }
    const normalized = Math.round(weight * 100) / 100
    if (normalized < 0 || normalized > 2) {
      throw new LoraStoreError('invalid-request', 400, 'weight must be between 0 and 2')
    }
    const snapshot = await this.inventory()
    const next = activeDocument(snapshot.active)
    if (!next[slot]) {
      throw new LoraStoreError('slot-empty', 409, '该槽位还没有选择 LoRA，无法调节权重。')
    }
    next[slot] = { ...next[slot], weight: normalized }
    await writeActive(this.activeFile, next)
    return { ok: true, active: next, slot, weight: normalized }
  }

  /** Permanently delete a regular LoRA file, clear slots using it and drop its catalogue entry. */
  delete(filename) {
    const run = this._queue.then(() => this._delete(filename))
    this._queue = run.then(() => undefined, () => undefined)
    return run
  }

  async _delete(filename) {
    if (typeof filename !== 'string' || filename === '' || filename.length > 4096 || filename.includes('\0')) {
      throw new LoraStoreError('invalid-request', 400, 'filename must be a non-empty string')
    }
    const normalized = filename.replaceAll('\\', '/').replace(/^\.\//, '')
    if (normalized.split('/').some((part) => part === '' || part === '.' || part === '..')) {
      throw new LoraStoreError('invalid-request', 400, 'filename must stay inside the LoRA directory')
    }
    if (!normalized.toLowerCase().endsWith('.safetensors')) {
      throw new LoraStoreError('invalid-request', 400, 'Only .safetensors files can be deleted')
    }
    let snapshot
    try {
      snapshot = await this.inventory()
    } catch (error) {
      if (error instanceof LoraStoreError) throw error
      throw new LoraStoreError('delete-failed', 500, error?.message ?? 'Could not scan the LoRA directory')
    }
    const item = snapshot.items.find((candidate) => candidate.filename === normalized || candidate.filename === filename)
    if (item === undefined) throw new LoraStoreError('not-found', 404, 'The LoRA file is no longer present')
    const root = path.resolve(this.loraDir)
    const resolved = path.resolve(root, item.filename)
    const relative = path.relative(root, resolved)
    if (relative === '' || relative.startsWith('..') || path.isAbsolute(relative)) {
      throw new LoraStoreError('invalid-request', 400, 'filename must stay inside the LoRA directory')
    }
    let stat
    try {
      stat = await fs.lstat(resolved)
    } catch (error) {
      if (error?.code === 'ENOENT') throw new LoraStoreError('not-found', 404, 'The LoRA file is no longer present')
      throw new LoraStoreError('delete-failed', 500, error?.message ?? 'Could not inspect the LoRA file')
    }
    if (stat.isSymbolicLink() || !stat.isFile()) {
      throw new LoraStoreError('invalid-request', 400, 'Only regular LoRA files can be deleted')
    }
    try {
      await fs.unlink(resolved)
    } catch (error) {
      throw new LoraStoreError('delete-failed', 500, error?.message ?? 'Could not delete the LoRA file')
    }
    const next = activeDocument(snapshot.active)
    let activeCleared = false
    for (const slot of SLOT_KEYS) {
      if (next[slot]?.filename === item.filename) {
        next[slot] = null
        activeCleared = true
      }
    }
    if (activeCleared) await writeActive(this.activeFile, next)
    await this._removeCatalogueEntry(item.filename, item.name)
    return {
      ok: true,
      removed: { filename: item.filename, title: item.title || item.name, activeCleared },
      active: next,
    }
  }

  async _removeCatalogueEntry(filename, name) {
    let text
    try {
      text = await fs.readFile(this.infoFile, 'utf8')
    } catch {
      return
    }
    let parsed
    try {
      parsed = JSON.parse(text.replace(/^\uFEFF/, ''))
    } catch {
      return
    }
    if (!isPlainObject(parsed)) return
    let changed = false
    for (const key of Object.keys(parsed)) {
      const normalizedKey = normalizedMetadataKey(key)
      if (normalizedKey === filename || key === filename || key === name) {
        delete parsed[key]
        changed = true
      }
    }
    if (!changed) return
    const temporary = path.join(this.dataDir, `.lora_info.${process.pid}.${randomBytes(5).toString('hex')}.tmp`)
    try {
      await fs.writeFile(temporary, JSON.stringify(parsed, null, 2) + '\n', 'utf8')
      await fs.rename(temporary, this.infoFile)
    } catch {
      try { await fs.unlink(temporary) } catch {}
    }
  }

  /** Read a raster cover only when it belongs to a catalogued, discovered LoRA. */
  async readCover(filename) {
    if (typeof filename !== 'string' || filename === '' || filename.length > 4096 || filename.includes('\0')) {
      throw new LoraStoreError('cover-not-found', 404, 'Cover not found')
    }
    let files
    try {
      files = await scanLoras(this.loraDir, () => {})
    } catch {
      throw new LoraStoreError('cover-not-found', 404, 'Cover not found')
    }
    const file = files.find((candidate) => candidate.filename === filename)
    if (file === undefined) throw new LoraStoreError('cover-not-found', 404, 'Cover not found')
    const metadata = await readMetadata(this.infoFile)
    const matched = metadataForFile(metadata, file)
    const asset = resolveAsset(this.assetsDir, matched?.meta?.cover)
    if (asset === null) throw new LoraStoreError('cover-not-found', 404, 'Cover not found')
    try {
      const stat = await fs.stat(asset.resolved)
      if (!stat.isFile()) throw new Error('not a file')
      const data = await fs.readFile(asset.resolved)
      return { data, mime: asset.mime }
    } catch {
      throw new LoraStoreError('cover-not-found', 404, 'Cover not found')
    }
  }
}
