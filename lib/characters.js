import { promises as fs } from 'node:fs'
import path from 'node:path'
import { createHash, randomBytes } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { API_BASE, LoraStoreError } from './store.js'

/**
 * V6 character library import + identity routing for 鹿Lu.
 *
 * The V6 library is read once into a local snapshot under 鹿Lu's data directory;
 * 鹿Lu never needs the V6 ComfyUI instance to stay online. The snapshot keeps the
 * raw attribution metadata (source path, version, hash, importedAt) and the
 * normalized anchor fields used by the prompt-fallback path.
 */
export const DEFAULT_IDENTITY = Object.freeze({ mode: 'auto', characterId: null, weight: null })
import { getConfig } from './config.js'
const CHARACTER_CONFIG = getConfig()
export const V6_SOURCE_CANDIDATES = Object.freeze([
  path.join(CHARACTER_CONFIG.comfyDir, 'custom_nodes', 'Comfyui-Anima-Wardrobe-V6', 'presets'),
  path.join(path.dirname(CHARACTER_CONFIG.comfyDir), 'ComfyUI-AnimaWardrobeV6-Test', 'custom_nodes', 'Comfyui-Anima-Wardrobe-V6', 'presets'),
])
const THUMB_FILE = /^[A-Za-z0-9._-]+\.webp$/u
// Baseline character library shipped with the plugin (sanitized V6 catalog + webp thumbs), so a
// fresh install has a working character library without the V6 ComfyUI plugin being present.
const BUNDLED_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data', 'characters')
const BUNDLED_CATALOG_FILE = path.join(BUNDLED_DIR, 'catalog.json')
const BUNDLED_THUMBS_DIR = path.join(BUNDLED_DIR, 'thumbs')

async function readJson(file) {
  const text = await fs.readFile(file, 'utf8')
  return JSON.parse(text.replace(/^\uFEFF/, ''))
}

async function writeAtomic(file, data) {
  await fs.mkdir(path.dirname(file), { recursive: true })
  const temp = `${file}.${process.pid}.${randomBytes(5).toString('hex')}.tmp`
  try {
    await fs.writeFile(temp, JSON.stringify(data, null, 2) + '\n', 'utf8')
    await fs.rename(temp, file)
  } catch (error) {
    try { await fs.unlink(temp) } catch {}
    throw error
  }
}

function clean(value) {
  return typeof value === 'string' ? value.trim() : ''
}

function cleanTag(value) {
  return clean(value).toLowerCase().replace(/\s+/g, ' ')
}

function uniqueTags(list) {
  const out = []
  const seen = new Set()
  for (const raw of list) {
    const tag = cleanTag(raw)
    if (!tag || tag === 'none' || tag === '无' || seen.has(tag)) continue
    seen.add(tag)
    out.push(tag)
  }
  return out
}

function hairTag(value) {
  const v = cleanTag(value)
  if (!v) return ''
  return v.endsWith(' hair') ? v : `${v} hair`
}

function eyeTag(value) {
  const v = cleanTag(value)
  if (!v) return ''
  return v.endsWith(' eyes') ? v : `${v} eyes`
}

function normalizedName(value) {
  return clean(value).toLowerCase()
    .replace(/[_()（）:：'’.\-]+/gu, ' ')
    .replace(/\s+/gu, ' ')
    .trim()
}

function normalizeLoraHaystack(item) {
  const first = Array.isArray(item.triggers) && typeof item.triggers[0] === 'string' ? item.triggers[0] : ''
  const firstToken = first.split(',')[0] || ''
  return normalizedName([item.title || '', item.filename || '', firstToken].join(' '))
}

/** Build the identity anchors for one V6 character record. */
export function buildAnchors(character, feat = null, hairStyle = null) {
  const role = uniqueTags(String(character.trigger || '').split(','))
  const appearance = uniqueTags([hairTag(character.hair), eyeTag(character.eyes)])
  const styles = uniqueTags([
    hairStyle?.hair_len, hairStyle?.hair_tie, hairStyle?.hair_curl,
  ])
  const extras = uniqueTags([
    hairStyle?.hair_acc,
    ...(Array.isArray(feat?.extras) ? feat.extras : []),
  ])
  // Curated `set` entries in char_feat fix wrong record colors; represent them
  // as appearance overrides ahead of the record's own hair/eye tags.
  const set = feat && feat.set && typeof feat.set === 'object' ? feat.set : {}
  const appearanceFinal = uniqueTags([
    set.hair_color ? hairTag(set.hair_color) : '', set.eyes_color ? eyeTag(set.eyes_color) : '',
    ...appearance,
  ])
  const roleSet = new Set(role)
  const extrasFinal = extras.filter((tag) => !roleSet.has(tag))
  const anchors = uniqueTags([...role, ...appearanceFinal, ...styles, ...extrasFinal])
  const strength = appearanceFinal.length >= 2 && (styles.length + extrasFinal.length > 0)
    ? 'strong'
    : ((appearanceFinal.length >= 2 || (role.length + appearanceFinal.length + styles.length + extrasFinal.length) >= 3) ? 'medium' : 'weak')
  return {
    role, appearance: appearanceFinal, hairstyle: styles, extras: extrasFinal,
    drop: Array.isArray(feat?.drop) ? feat.drop.filter((x) => typeof x === 'string') : [],
    anchors, strength,
  }
}

export function candidateLorasFor(character, loraItems) {
  const name = normalizedName(character.name)
  const idName = normalizedName(character.id)
  const matches = []
  for (const item of loraItems) {
    if (!item || item.slot !== 'character') continue
    const hay = normalizeLoraHaystack(item)
    let score = 0
    if (name.length >= 5 && hay.includes(name)) score = Math.max(score, 2)
    if (idName.length >= 5 && hay.includes(idName)) score = Math.max(score, 2)
    if (score > 0) matches.push({ filename: item.filename, title: item.title || item.filename, weight: item.weight ?? 0.85, score })
  }
  return matches.sort((a, b) => b.score - a.score || a.filename.localeCompare(b.filename)).slice(0, 6)
}

export class CharacterStore {
  constructor({ dataDir, sourceDirs = V6_SOURCE_CANDIDATES, apiBase = API_BASE, loraStore = null } = {}) {
    if (!dataDir) throw new Error('CharacterStore requires dataDir')
    this.dataDir = path.resolve(dataDir)
    this.dir = path.join(this.dataDir, 'characters')
    this.catalogFile = path.join(this.dir, 'catalog.json')
    this.linksFile = path.join(this.dir, 'lora_links.json')
    this.identityFile = path.join(this.dataDir, 'identity.json')
    this.thumbsDir = path.join(this.dir, 'thumbs')
    this.sourceDirs = (Array.isArray(sourceDirs) ? sourceDirs : [sourceDirs]).filter(Boolean)
    this.apiBase = apiBase
    this.loraStore = loraStore
    this._catalog = null
    this._queue = Promise.resolve()
  }

  _enqueue(fn) {
    const run = this._queue.then(fn, fn)
    this._queue = run.then(() => undefined, () => undefined)
    return run
  }

  _sourceDir() {
    return this.sourceDirs.find((dir) => dir) || null
  }

  async _findSource() {
    for (const dir of this.sourceDirs) {
      try {
        const stat = await fs.stat(path.join(dir, 'anima_v4_characters.json'))
        if (stat.isFile()) return dir
      } catch {}
    }
    return null
  }

  async _loadCatalog() {
    if (this._catalog !== null) return this._catalog
    try {
      const data = await readJson(this.catalogFile)
      if (data && Array.isArray(data.characters) && data.characters.length > 0) {
        this._catalog = data
        return data
      }
    } catch {}
    try {
      const bundled = await readJson(BUNDLED_CATALOG_FILE)
      if (bundled && Array.isArray(bundled.characters) && bundled.characters.length > 0) {
        this._catalog = bundled
        return bundled
      }
    } catch {}
    try {
      return await this.refresh()
    } catch {
      return null
    }
  }

  /** Import the V6 library into a private snapshot. Safe to call repeatedly. */
  refresh() {
    return this._enqueue(async () => {
      const source = await this._findSource()
      if (source === null) {
        // No local V6 library: fall back to the bundled baseline catalog when available.
        try {
          const bundled = await readJson(BUNDLED_CATALOG_FILE)
          if (bundled && Array.isArray(bundled.characters) && bundled.characters.length > 0) {
            this._catalog = bundled
            return bundled
          }
        } catch {}
        throw new LoraStoreError('v6-source-missing', 503, '没有找到 V6 角色库（anima_v4_characters.json），内置角色库也不可用。')
      }
      const [charsDoc, featsDoc, stylesDoc, capsDoc] = await Promise.all([
        readJson(path.join(source, 'anima_v4_characters.json')),
        readJson(path.join(source, 'char_feat.json')).catch(() => ({ feats: {} })),
        readJson(path.join(source, 'char_hair_style.json')).catch(() => ({ styles: {} })),
        readJson(path.join(source, 'char_level_cap.json')).catch(() => ({ caps: {} })),
      ])
      const feats = featsDoc?.feats && typeof featsDoc.feats === 'object' ? featsDoc.feats : {}
      const styles = stylesDoc?.styles && typeof stylesDoc.styles === 'object' ? stylesDoc.styles : {}
      const caps = capsDoc?.caps && typeof capsDoc.caps === 'object' ? capsDoc.caps : {}
      const sourceThumbs = path.join(source, 'thumbs')
      let thumbsCopied = 0
      let thumbsTotal = 0
      try {
        const names = (await fs.readdir(sourceThumbs)).filter((name) => name.toLowerCase().endsWith('.webp'))
        thumbsTotal = names.length
        await fs.mkdir(this.thumbsDir, { recursive: true })
        for (const name of names) {
          if (!THUMB_FILE.test(name)) continue
          const dest = path.join(this.thumbsDir, name)
          try {
            const [ss, ds] = await Promise.all([fs.stat(path.join(sourceThumbs, name)), fs.stat(dest).catch(() => null)])
            if (ds && ds.size === ss.size) continue
            await fs.copyFile(path.join(sourceThumbs, name), dest)
            thumbsCopied += 1
          } catch {}
        }
      } catch {}
      // Load existing confirmed links so display info survives a refresh.
      const links = await this._readLinks()
      const characters = []
      for (const raw of Array.isArray(charsDoc.characters) ? charsDoc.characters : []) {
        if (!raw || typeof raw.tag !== 'string' || raw.tag === '') continue
        const tag = raw.tag
        const anchors = buildAnchors(raw, feats[tag], styles[tag])
        const thumb = clean(raw.thumb) || clean(tag)
        characters.push({
          id: tag, name: clean(raw.name) || tag, zh: clean(raw.zh) || '',
          work: clean(raw.work) || '', trigger: clean(raw.trigger) || '',
          pop: Number.isFinite(Number(raw.pop)) ? Number(raw.pop) : 0,
          tags: Array.isArray(raw.tags) ? raw.tags.filter((x) => typeof x === 'string') : [],
          thumb: `${thumb.replace(/\.webp$/i, '')}.webp`,
          levelCap: Number.isFinite(Number(caps[tag])) ? Number(caps[tag]) : null,
          anchors: anchors.anchors, anchorGroups: anchors, role: anchors.role[0] || '',
          strength: anchors.strength, candidates: [],
        })
      }
      const byId = new Map(characters.map((entry) => [entry.id, entry]))
      if (this.loraStore) {
        try {
          const inventory = await this.loraStore.inventory()
          const loraItems = inventory.items.filter((item) => item.slot === 'character')
          for (const entry of characters) {
            const rejected = new Set(links.rejected?.[entry.id] || [])
            entry.candidates = candidateLorasFor(entry, loraItems).filter((cand) => !rejected.has(cand.filename))
          }
        } catch {}
      }
      const shouldKeep = (entry) => byId.has(entry)
      const works = new Map()
      for (const c of characters) {
        if (!c.work) continue
        if (!works.has(c.work)) works.set(c.work, { id: c.work, name: c.work, count: 0 })
        works.get(c.work).count += 1
      }
      const rawWorks = Array.isArray(charsDoc.works) ? charsDoc.works : []
      const workList = [...works.values()].map((w) => {
        const raw = rawWorks.find((x) => x && (x.id === w.id || x.en === w.id))
        return { ...w, zh: clean(raw?.zh) || '' }
      }).sort((a, b) => b.count - a.count || a.id.localeCompare(b.id))
      const hash = createHash('sha1').update(JSON.stringify(charsDoc)).digest('hex').slice(0, 12)
      const catalog = {
        ok: true, total: characters.length, source: { presetsDir: source, charactersHash: hash, importedAt: new Date().toISOString(), version: clean(charsDoc?._meta?.version) || '' },
        stats: { thumbsTotal, thumbsCopied, withCandidates: 0 },
        works: workList, characters,
      }
      catalog.stats.withCandidates = characters.filter((c) => c.candidates.length > 0).length
      await writeAtomic(this.catalogFile, catalog)
      this._catalog = catalog
      return catalog
    })
  }

  async _readLinks() {
    try {
      const data = await readJson(this.linksFile)
      return {
        links: data?.links && typeof data.links === 'object' ? data.links : {},
        rejected: data?.rejected && typeof data.rejected === 'object' ? data.rejected : {},
      }
    } catch {
      return { links: {}, rejected: {} }
    }
  }

  async _withLiveLinks(catalog) {
    const links = await this._readLinks()
    let inventoryItems = null
    if (this.loraStore) {
      try { inventoryItems = (await this.loraStore.inventory()).items } catch { inventoryItems = null }
    }
    const itemByName = inventoryItems ? new Map(inventoryItems.map((item) => [item.filename, item])) : null
    const liveLinks = new Map()
    for (const [cid, list] of Object.entries(links.links)) {
      if (!Array.isArray(list)) continue
      const merged = []
      for (const link of list) {
        if (!link || typeof link.filename !== 'string') continue
        const item = itemByName ? itemByName.get(link.filename) : null
        const exists = itemByName ? Boolean(item) : true
        merged.push({ filename: link.filename, title: item?.title || link.title || link.filename, weight: Number.isFinite(link.weight) ? link.weight : (item?.weight ?? 0.85), priority: Number.isFinite(link.priority) ? link.priority : merged.length, exists, item })
      }
      merged.sort((a, b) => a.priority - b.priority)
      liveLinks.set(cid, merged)
    }
    return { links, liveLinks, inventoryItems, itemByName }
  }

  async _stats(catalog, liveLinks) {
    let withLora = 0
    let withConfirmed = 0
    for (const entry of catalog.characters) {
      const list = (liveLinks.get(entry.id) || []).filter((link) => link.exists)
      if (list.length > 0) withConfirmed += 1
    }
    return { total: catalog.total, withLora: withConfirmed, promptOnly: catalog.total - withConfirmed, withCandidates: catalog.stats?.withCandidates || 0, works: catalog.works.length }
  }

  _card(entry, liveLinks, rejected = {}) {
    const confirmed = (liveLinks.get(entry.id) || []).filter((link) => link.exists)
    const rejectedSet = new Set(Array.isArray(rejected[entry.id]) ? rejected[entry.id] : [])
    const candidateCount = (entry.candidates || []).filter((c) => !confirmed.some((l) => l.filename === c.filename) && !rejectedSet.has(c.filename)).length
    return {
      id: entry.id, zh: entry.zh, name: entry.name, work: entry.work, pop: entry.pop,
      thumbUrl: `${this.apiBase}/character-thumb?file=${encodeURIComponent(entry.thumb)}`,
      hasLora: confirmed.length > 0, loraCount: confirmed.length, candidateCount,
      strength: entry.strength, anchorCount: entry.anchors.length, levelCap: entry.levelCap,
    }
  }

  async list({ q = '', work = '', lora = 'all', page = 1, pageSize = 60, sort = 'pop' } = {}) {
    const catalog = await this._loadCatalog()
    if (!catalog) return { ok: false, total: 0, items: [], works: [], counts: { total: 0, withLora: 0, promptOnly: 0, withCandidates: 0, works: 0 }, error: 'v6-source-missing' }
    const { links: linkDoc, liveLinks, inventoryItems } = await this._withLiveLinks(catalog)
    const confirmedIds = new Set()
    for (const [cid, list] of liveLinks.entries()) if (list.some((l) => l.exists)) confirmedIds.add(cid)
    const terms = clean(q).toLowerCase().split(/\s+/u).filter(Boolean)
    const pagesize = Math.min(120, Math.max(1, Number(pageSize) || 60))
    const pageNum = Math.max(1, Number(page) || 1)
    const workFilter = clean(work)
    const kind = ['all', 'lora', 'prompt', 'candidates'].includes(lora) ? lora : 'all'
    const filtered = catalog.characters.filter((entry) => {
      if (workFilter && entry.work !== workFilter) return false
      const hasLora = confirmedIds.has(entry.id)
      if (kind === 'lora' && !hasLora) return false
      if (kind === 'prompt' && hasLora) return false
      if (kind === 'candidates') {
        const rejectedSet = new Set(Array.isArray(linkDoc.rejected?.[entry.id]) ? linkDoc.rejected[entry.id] : [])
        const pending = (entry.candidates || []).some((c) => !rejectedSet.has(c.filename) && !(liveLinks.get(entry.id) || []).some((l) => l.filename === c.filename && l.exists))
        if (!pending) return false
      }
      if (terms.length === 0) return true
      const hay = [entry.zh, entry.name, entry.id, entry.trigger, entry.work, ...(entry.anchors || [])].filter(Boolean).join(' ').toLowerCase()
      return terms.every((term) => hay.includes(term))
    })
    const sorted = [...filtered].sort((a, b) => {
      if (sort === 'name') return a.name.localeCompare(b.name)
      if (sort === 'zh') return a.zh.localeCompare(b.zh, 'zh-Hans-CN')
      if (sort === 'lora') return Number(confirmedIds.has(b.id)) - Number(confirmedIds.has(a.id)) || b.pop - a.pop
      return b.pop - a.pop || a.name.localeCompare(b.name)
    })
    const total = sorted.length
    const start = (pageNum - 1) * pagesize
    const counts = await this._stats(catalog, liveLinks)
    return {
      ok: true, total, page: pageNum, pageSize: pagesize, pages: Math.max(1, Math.ceil(total / pagesize)),
      items: sorted.slice(start, start + pagesize).map((entry) => this._card(entry, liveLinks, linkDoc.rejected)),
      works: catalog.works, counts, source: catalog.source,
      countHints: { inventoryItems: inventoryItems ? inventoryItems.length : null },
      fetchedWithLora: confirmedIds.size,
    }
  }

  async detail(id) {
    const catalog = await this._loadCatalog()
    if (!catalog) throw new LoraStoreError('v6-source-missing', 503, '角色库快照尚未导入。')
    const entry = catalog.characters.find((c) => c.id === id)
    if (!entry) throw new LoraStoreError('character-not-found', 404, '没有这个角色。')
    const { links: linkDoc, liveLinks } = await this._withLiveLinks(catalog)
    const confirmed = (liveLinks.get(id) || []).filter((l) => l.exists)
    const rejectedSet = new Set(Array.isArray(linkDoc.rejected?.[id]) ? linkDoc.rejected[id] : [])
    const candidates = (entry.candidates || []).filter((cand) => !confirmed.some((l) => l.filename === cand.filename) && !rejectedSet.has(cand.filename))
    return {
      ok: true,
      character: { ...this._card(entry, liveLinks, linkDoc.rejected), tags: entry.tags, trigger: entry.trigger, levelCap: entry.levelCap },
      anchors: entry.anchors, anchorGroups: entry.anchorGroups,
      loras: confirmed.map((l) => ({ filename: l.filename, title: l.title, weight: l.weight, priority: l.priority })),
      candidates: candidates.map((c) => ({ filename: c.filename, title: c.title, weight: c.weight })),
    }
  }

  /** Confirm one LoRA for a character (or remove a confirmed link). */
  linkAction({ characterId, filename, action = 'confirm', weight } = {}) {
    return this._enqueue(async () => {
      if (typeof characterId !== 'string' || typeof filename !== 'string' || !characterId || !filename) {
        throw new LoraStoreError('invalid-request', 400, 'characterId and filename are required')
      }
      const catalog = await this._loadCatalog()
      if (!catalog || !catalog.characters.some((c) => c.id === characterId)) {
        throw new LoraStoreError('character-not-found', 404, '没有这个角色。')
      }
      const links = await this._readLinks()
      const current = Array.isArray(links.links[characterId]) ? [...links.links[characterId]] : []
      if (action === 'remove' || action === 'reject') {
        links.links[characterId] = current.filter((l) => l.filename !== filename)
        if (!Array.isArray(links.rejected[characterId])) links.rejected[characterId] = []
        if (!links.rejected[characterId].includes(filename)) links.rejected[characterId].push(filename)
        await writeAtomic(this.linksFile, links)
        return { ok: true, removed: filename }
      }
      if (action !== 'confirm' && action !== 'set') throw new LoraStoreError('invalid-request', 400, 'action must be confirm, remove or reject')
      let item = null
      if (this.loraStore) {
        const inv = await this.loraStore.inventory()
        item = inv.items.find((it) => it.filename === filename) || null
        if (!item) throw new LoraStoreError('lora-not-found', 404, 'LoRA 文件不存在（请刷新扫描）。')
        if (item.slot !== 'character') throw new LoraStoreError('not-character-lora', 409, '这个 LoRA 不是角色分类，不能关联到角色。')
      }
      let chosenWeight = Number.isFinite(Number(weight)) && weight !== null && weight !== '' ? Number(weight) : null
      if (chosenWeight !== null && (chosenWeight < 0 || chosenWeight > 2)) throw new LoraStoreError('invalid-request', 400, 'weight must be 0..2')
      if (chosenWeight === null) chosenWeight = Number.isFinite(Number(item?.weight)) ? Number(item.weight) : 0.85
      const existing = current.find((l) => l.filename === filename)
      if (existing) existing.weight = chosenWeight
      else current.push({ filename, weight: chosenWeight, priority: current.length })
      links.links[characterId] = current.map((l, i) => ({ ...l, priority: Number.isFinite(l.priority) ? l.priority : i }))
      links.rejected[characterId] = (links.rejected[characterId] || []).filter((f) => f !== filename)
      await writeAtomic(this.linksFile, links)
      return { ok: true, characterId, filename, weight: chosenWeight, title: item?.title || filename }
    })
  }

  async readThumb(name) {
    if (typeof name !== 'string' || !THUMB_FILE.test(name)) throw new LoraStoreError('thumb-not-found', 404, 'Character thumbnail not found')
    try {
      const data = await fs.readFile(path.join(this.thumbsDir, name))
      return { data, mime: 'image/webp' }
    } catch {}
    try {
      const data = await fs.readFile(path.join(BUNDLED_THUMBS_DIR, name))
      return { data, mime: 'image/webp' }
    } catch {}
    throw new LoraStoreError('thumb-not-found', 404, 'Character thumbnail not found')
  }

  async getIdentity() {
    try {
      const raw = await readJson(this.identityFile)
      const mode = ['auto', 'prompt', 'off'].includes(raw?.mode) ? raw.mode : 'auto'
      return { mode, characterId: typeof raw?.characterId === 'string' && raw.characterId ? raw.characterId : null, weight: Number.isFinite(raw?.weight) ? raw.weight : null }
    } catch {
      return { ...DEFAULT_IDENTITY }
    }
  }

  setIdentity(patch = {}) {
    return this._enqueue(async () => {
      const current = await this.getIdentity()
      const next = { ...current }
      if (patch.mode !== undefined) {
        if (!['auto', 'prompt', 'off'].includes(patch.mode)) throw new LoraStoreError('invalid-request', 400, 'mode must be auto, prompt or off')
        next.mode = patch.mode
      }
      if (patch.characterId !== undefined) {
        if (patch.characterId === null || patch.characterId === '') next.characterId = null
        else if (typeof patch.characterId === 'string') {
          const catalog = await this._loadCatalog()
          if (!catalog || !catalog.characters.some((c) => c.id === patch.characterId)) throw new LoraStoreError('character-not-found', 404, '没有这个角色。')
          next.characterId = patch.characterId
        } else throw new LoraStoreError('invalid-request', 400, 'characterId must be a string or null')
      }
      if (patch.weight !== undefined) {
        if (patch.weight === null || patch.weight === '') next.weight = null
        else {
          const w = Number(patch.weight)
          if (!Number.isFinite(w) || w < 0 || w > 2) throw new LoraStoreError('invalid-request', 400, 'weight must be 0..2')
          next.weight = Math.round(w * 100) / 100
        }
      }
      await writeAtomic(this.identityFile, next)
      return { ok: true, identity: next }
    })
  }

  /**
   * Decide how the character identity is carried for this generation.
   * Manual character-LoRA slot > auto confirmed LoRA > prompt anchors > none.
   */
  async resolveIdentity({ inventory } = {}) {
    const state = await this.getIdentity()
    const catalog = await this._loadCatalog()
    const inv = inventory || (this.loraStore ? await this.loraStore.inventory().catch(() => null) : null)
    const items = inv && Array.isArray(inv.items) ? inv.items : []
    const active = inv && inv.active ? inv.active : {}
    const byName = new Map(items.map((item) => [item.filename, item]))
    const manual = active.character && byName.get(active.character.filename)
    const catalogChars = catalog ? catalog.characters : []
    let links = { links: {}, rejected: {} }
    try { links = await this._readLinks() } catch {}
    const charForManual = manual ? catalogChars.find((c) => (links.links[c.id] || []).some((l) => l.filename === manual.filename)) : null
    const baseChar = (entry) => entry ? { id: entry.id, zh: entry.zh, name: entry.name, work: entry.work, thumbUrl: `${this.apiBase}/character-thumb?file=${encodeURIComponent(entry.thumb)}`, strength: entry.strength } : null
    if (manual) {
      return {
        mode: 'manual', kind: 'lora', source: 'manual', filename: manual.filename,
        title: manual.title || manual.filename, weight: active.character.weight ?? manual.weight ?? 1,
        character: baseChar(charForManual), displayName: charForManual ? (charForManual.zh || charForManual.name) : (manual.title || manual.filename),
        anchors: [], anchorText: '', reason: '',
      }
    }
    if (state.mode === 'off' || !state.characterId || !catalog) {
      return { mode: state.mode, kind: 'none', source: 'none', character: null, displayName: '', anchors: [], anchorText: '', reason: state.mode === 'off' ? 'off' : 'unselected' }
    }
    const entry = catalogChars.find((c) => c.id === state.characterId)
    if (!entry) return { mode: state.mode, kind: 'none', source: 'none', character: null, displayName: '', anchors: [], anchorText: '', reason: 'character-missing' }
    const anchorText = (entry.anchors || []).join(', ')
    const promptIdentity = (reason) => ({
      mode: state.mode, kind: 'prompt', source: state.mode === 'prompt' ? 'forced-prompt' : 'no-lora',
      character: baseChar(entry), displayName: entry.zh || entry.name, anchors: [...(entry.anchors || [])], anchorText, reason,
    })
    if (state.mode === 'auto') {
      const confirmed = (links.links[entry.id] || []).filter((l) => l && typeof l.filename === 'string')
        .sort((a, b) => (a.priority ?? 0) - (b.priority ?? 0))
      for (const link of confirmed) {
        const item = byName.get(link.filename)
        if (!item) continue
        return {
          mode: state.mode, kind: 'lora', source: 'auto', filename: item.filename,
          title: item.title || item.filename, weight: state.weight ?? (Number.isFinite(link.weight) ? link.weight : (item.weight ?? 0.85)),
          character: baseChar(entry), displayName: entry.zh || entry.name,
          anchors: [], anchorText: '', reason: '',
        }
      }
      return promptIdentity('no-lora')
    }
    return promptIdentity('forced-prompt')
  }
}

/** Strip appearance tags that contradict a prompt-anchor identity after LLM optimization. */
export function applyAnchorGuard(text, identity) {
  const source = String(text || '')
  if (!identity || identity.kind !== 'prompt' || !Array.isArray(identity.anchors) || identity.anchors.length === 0) return source
  const anchors = identity.anchors.map((a) => a.toLowerCase())
  const anchorSet = new Set(anchors)
  const colors = ['blonde', 'blond', 'white', 'silver', 'grey', 'gray', 'black', 'brown', 'pink', 'blue', 'purple', 'red', 'orange', 'yellow', 'green', 'aqua', 'teal', 'cyan', 'magenta', 'violet', 'lavender', 'maroon', 'navy', 'gold', 'golden', 'peach', 'crimson', 'emerald', 'turquoise', 'scarlet']
  const hairAnchor = anchors.find((a) => / hair$/u.test(a) && a !== 'hair' && colors.some((c) => a === `${c} hair`))
  const eyeAnchor = anchors.find((a) => / eyes$/u.test(a) && colors.some((c) => a === `${c} eyes`))
  const lengthTags = ['very long hair', 'long hair', 'medium hair', 'short hair', 'bob cut', 'pixie cut', 'hair between eyes']
  const lengthAnchor = anchors.find((a) => lengthTags.includes(a))
  const tokens = source.split(/\s*,\s*/u).filter(Boolean)
  const kept = []
  for (const token of tokens) {
    const low = token.toLowerCase().trim()
    if (anchorSet.has(low)) continue
    if (hairAnchor && /^[a-z]+(?: [a-z]+)? hair$/u.test(low) && colors.some((c) => low === `${c} hair`) && low !== hairAnchor) continue
    if (eyeAnchor && /^[a-z]+(?: [a-z]+)? eyes$/u.test(low) && colors.some((c) => low === `${c} eyes`) && low !== eyeAnchor) continue
    if (lengthAnchor && lengthTags.includes(low) && low !== lengthAnchor) continue
    kept.push(token)
  }
  return kept.join(', ')
}
