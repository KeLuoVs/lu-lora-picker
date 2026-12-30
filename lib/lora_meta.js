import { promises as fs } from 'node:fs'
import { createHash } from 'node:crypto'
import path from 'node:path'
import { PLUGIN_ROOT } from './config.js'

/**
 * Built-in LoRA metadata for fresh installs.
 *
 * Layers (highest priority first):
 *   1. the user's own <dataDir>/lora_info.json (handled in store.js; never overridden)
 *   2. data/lora_meta_pack.json shipped with the plugin: curated title/category/weight/
 *      triggers keyed by the .safetensors SHA-256 (fallback: filename)
 *   3. automatic derivation from the safetensors header metadata:
 *        - explicit trigger fields (modelspec.trigger_phrase / trained words)
 *        - ss_tag_frequency: dominant distinctive token(s) as activation words and
 *          high-frequency appearance tags as the second anchor segment
 */

const PACK_FILE = path.join(PLUGIN_ROOT, 'data', 'lora_meta_pack.json')
const MAX_HEADER_BYTES = 32 * 1024 * 1024
const PACK_FIELDS = ['title', 'category', 'base', 'weight', 'accent', 'triggers']

const GENERIC_TAGS = new Set([
  '1girl', '1boy', '2girls', '2boys', 'multiple girls', 'multiple boys', 'solo', 'solo focus', 'looking at viewer',
  'white background', 'simple background', 'transparent background', 'standing', 'closed mouth', 'open mouth', 'smile',
  'blush', 'upper body', 'full body', 'cowboy shot', 'portrait', 'from above', 'from below', 'from side', 'from behind',
  'pov', 'indoors', 'outdoors', 'day', 'night', 'monochrome', 'greyscale', 'highres', 'absurdres', 'best quality',
  'masterpiece', 'anime coloring', 'anime style', 'anime', '3d', 'cel shading', 'render', 'realistic', 'photorealistic',
])
const GENERIC_WORDS = new Set([
  'girl', 'girls', 'boy', 'boys', 'woman', 'women', 'man', 'men', 'hair', 'eyes', 'eye', 'dress', 'skirt', 'shirt',
  'shorts', 'jacket', 'coat', 'socks', 'boots', 'gloves', 'hat', 'headphones', 'ornament', 'ribbon', 'background', 'viewer',
  'bg', 'outfit', 'uniform', 'smile', 'arms', 'arm', 'legs', 'leg', 'hand', 'hands', 'head', 'face', 'skin', 'body',
  'breast', 'breasts', 'cleavage', 'pussy', 'penis', 'nude', 'naked', 'cum', 'sex', 'vaginal', 'anal', 'standing',
  'sitting', 'kneeling', 'looking', 'blush', 'open', 'closed', 'mouth', 'long', 'short', 'big', 'small', 'size',
  'style', 'anima', 'lora', 'epoch', 'step', 'final', 'base', 'model', 'v1', 'v2', 'v3', 'v4', 'v5',
  'glasses', 'eyewear', 'flower', 'flowers', 'hairclip', 'hairclips', 'drawing', 'sketch', 'painting', 'sensitive',
  'keyboard', 'weapon', 'sword', 'katana', 'wings', 'horns', 'tail', 'eyes', 'ears', 'hat', 'cap', 'hood', 'crown',
  'ribbon', 'bow', 'bows', 'frills', 'lace', 'choker', 'collar', 'belt', 'armor', 'cape', 'cloak', 'scarf',
])
const HAIR_RE = /\b(?:hair|bangs?|ahoge|twintails?|ponytails?|braids?|sidelocks?|hairband|hair ?ornament|hair ?ribbon|hair ?bow|hair ?bun|double bun|flipped hair|antenna hair|drill hair|hime cut|bob cut)\b/i
const EYES_RE = /\b(?:[a-z]+ eyes?|heterochromia|eyelashes|eyeliner|eyeshadow)\b/i
const ANIMAL_RE = /\b(?:ears?|tails?|horn|horns|wings?|halo|elf)\b/i
const OUTFIT_RE = /\b(?:dress|skirts?|shirts?|blouses?|jackets?|coats?|uniform|aprons?|ribbons?|bows?|chokers?|socks?|thighhighs?|stockings?|pantyhose|panties|bra|bikini|swimsuit|leotard|bodysuit|kimono|gloves?|hat|cap|crown|tiara|boots?|shoes?|heels?|sneakers?|sandals?|cape|cloak|armor|pauldrons?|necktie|ascot|scarf|belt|garters?|legwear|footwear|jewelry|earrings?|necklace|bracelet|headband|headdress|veil|crop top|tank top|midriff|navel|collar|frills?|lace|sleeves?|detached sleeves|bare shoulders|off shoulder|sleeveless|strapless|cleavage cutout|shoulder cutout)\b/i
const APPEARANCE_RE = new RegExp([HAIR_RE.source, EYES_RE.source, ANIMAL_RE.source, OUTFIT_RE.source].join('|'), 'i')

let packPromise = null

function cleanText(value) {
  return typeof value === 'string' ? value.trim() : ''
}

function normalizeEntry(raw) {
  if (!raw || typeof raw !== 'object') return null
  const entry = {}
  for (const key of PACK_FIELDS) {
    if (raw[key] === undefined || raw[key] === null) continue
    if (key === 'triggers') {
      entry.triggers = Array.isArray(raw.triggers) ? raw.triggers.filter((t) => typeof t === 'string').map((t) => t.trim()).filter(Boolean) : []
    } else if (key === 'weight') {
      if (typeof raw.weight === 'number' && Number.isFinite(raw.weight)) entry.weight = raw.weight
    } else if (typeof raw[key] === 'string' && raw[key].trim() !== '') {
      entry[key] = raw[key].trim()
    }
  }
  return Object.keys(entry).length > 0 ? entry : null
}

export function loadMetaPack() {
  if (packPromise === null) {
    packPromise = (async () => {
      try {
        const parsed = JSON.parse(await fs.readFile(PACK_FILE, 'utf8'))
        if (parsed && typeof parsed === 'object' && parsed.entries && typeof parsed.entries === 'object') {
          return { entries: parsed.entries, byName: parsed.byName && typeof parsed.byName === 'object' ? parsed.byName : {} }
        }
      } catch {}
      return { entries: {}, byName: {} }
    })()
  }
  return packPromise
}

const hashCache = new Map()

async function sha256File(filePath) {
  let stat
  try { stat = await fs.stat(filePath) } catch { return null }
  const key = `${filePath}|${stat.size}|${stat.mtimeMs}`
  if (hashCache.has(key)) return hashCache.get(key)
  try {
    const hash = createHash('sha256')
    const handle = await fs.open(filePath, 'r')
    try {
      const buffer = Buffer.allocUnsafe(4 * 1024 * 1024)
      while (true) {
        const { bytesRead } = await handle.read(buffer, 0, buffer.length, null)
        if (bytesRead <= 0) break
        hash.update(buffer.subarray(0, bytesRead))
      }
    } finally {
      await handle.close()
    }
    const digest = hash.digest('hex')
    if (hashCache.size > 500) hashCache.clear()
    hashCache.set(key, digest)
    return digest
  } catch {
    return null
  }
}

/** Read just the JSON header of a .safetensors file and return its __metadata__ object (or null). */
export async function readSafetensorsMetadata(filePath) {
  let handle
  try {
    handle = await fs.open(filePath, 'r')
    const lengthBytes = Buffer.alloc(8)
    const first = await handle.read(lengthBytes, 0, 8, 0)
    if (first.bytesRead < 8) return null
    const length = Number(lengthBytes.readBigUInt64LE(0))
    if (!Number.isFinite(length) || length <= 2 || length > MAX_HEADER_BYTES) return null
    const headerBytes = Buffer.alloc(length)
    const second = await handle.read(headerBytes, 0, length, 8)
    if (second.bytesRead < length) return null
    const header = JSON.parse(headerBytes.toString('utf8'))
    return header && typeof header.__metadata__ === 'object' && header.__metadata__ !== null ? header.__metadata__ : null
  } catch {
    return null
  } finally {
    if (handle) { try { await handle.close() } catch {} }
  }
}

/** Flatten ss_tag_frequency ({dir:{tag:count}} or {tag:count} or nested) into a tag -> count map. */
export function flattenTagFrequency(input) {
  const out = new Map()
  const visit = (node, depth) => {
    if (!node || typeof node !== 'object' || depth > 8) return
    for (const [key, value] of Object.entries(node)) {
      if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
        out.set(key, (out.get(key) || 0) + value)
      } else if (value && typeof value === 'object') {
        visit(value, depth + 1)
      }
    }
  }
  let parsed = input
  if (typeof input === 'string') {
    try { parsed = JSON.parse(input) } catch { return out }
  }
  visit(parsed, 0)
  return out
}

function isActivationCandidate(tag, ratio) {
  if (ratio < 0.85) return false
  if (tag.length < 4 || tag.length > 40) return false
  if (GENERIC_TAGS.has(tag)) return false
  if (APPEARANCE_RE.test(tag)) return false
  // ASCII identifiers only: "hsinwuwa", "xiaoxingchen", "@azur promilia", "abby /(azur promilia/)"
  if (!/^@?[a-z][a-z0-9_ ()/\\-]*$/i.test(tag)) return false
  if (tag.includes('\\(') || tag.includes('\\)')) return false
  // Normal triggers are a single coined token; only style triggers may be a short "@author style" phrase.
  if (!tag.startsWith('@') && /\s/.test(tag)) return false
  if (tag.startsWith('@') && /\s/.test(tag) && /\s/.test(tag.replace(/^@\S+\s/, ''))) return false
  const words = tag.toLowerCase().replace(/[()/@\\-]+/g, ' ').split(/\s+/).filter(Boolean)
  if (words.length === 0 || words.length > 3) return false
  if (words.some((w) => GENERIC_WORDS.has(w))) return false
  if (/^[a-z]+$/.test(tag) && tag.length <= 3) return false
  return true
}

/** Derive metadata from safetensors header metadata (explicit trigger phrase first, then tag-frequency heuristics). */
export function deriveMetaFromMetadata(filename, meta) {
  if (!meta || typeof meta !== 'object') return null
  const title = fileTitle(filename)
  const explicitRaw = meta['modelspec.trigger_phrase'] || meta.ss_trained_words || meta.ss_network_train_words
  let explicit = ''
  if (typeof explicitRaw === 'string') explicit = explicitRaw.trim()
  else if (Array.isArray(explicitRaw)) explicit = explicitRaw.filter((x) => typeof x === 'string').map((x) => x.trim()).filter(Boolean).join(', ')
  if (explicit) return { title, category: null, weight: null, accent: null, triggers: [explicit], source: 'auto' }

  const rawFreq = meta.ss_tag_frequency
  if (!rawFreq) return null
  const counts = flattenTagFrequency(rawFreq)
  if (counts.size === 0) return null
  let maxCount = 0
  for (const value of counts.values()) if (value > maxCount) maxCount = value
  if (maxCount < 2) return null

  const anchors = []
  let activation = null
  let activationCount = 0
  const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
  for (const [rawTag, count] of sorted) {
    const tag = rawTag.trim().toLowerCase()
    if (!tag) continue
    const ratio = count / maxCount
    if (activation === null && isActivationCandidate(tag, ratio)) {
      activation = rawTag.trim()
      activationCount = count
      continue
    }
    if (count >= 5 && ratio >= 0.45 && anchors.length < 28 && APPEARANCE_RE.test(tag) && !GENERIC_TAGS.has(tag)) {
      if (!anchors.some((a) => a.toLowerCase() === tag)) anchors.push(tag)
    }
  }
  if (!activation) return null
  const triggers = [activation]
  if (anchors.length >= 2) triggers.push(anchors.join(', '))
  return { title, category: null, weight: null, accent: null, triggers, source: 'auto' }
}

export function fileTitle(filename) {
  const base = path.basename(String(filename || '')).replace(/\.safetensors$/i, '')
  const cleaned = base.replace(/_+/g, ' ').replace(/\s+/g, ' ').trim()
  return cleaned || base || 'LoRA'
}

/**
 * Resolve metadata for a LoRA when the user's lora_info.json has no entry.
 * Returns null when neither the built-in pack nor the file metadata yields anything usable.
 */
export async function resolveBuiltinMeta({ filename, name, absPath }) {
  const pack = await loadMetaPack()
  const lowerName = String(name || path.basename(String(filename || ''))).toLowerCase()
  const lowerRel = String(filename || '').toLowerCase()
  let digest = pack.byName[lowerRel] || pack.byName[lowerName] || null
  if (!digest && absPath && Object.keys(pack.entries).length > 0) digest = await sha256File(absPath)
  if (digest && pack.entries[digest]) {
    const entry = normalizeEntry(pack.entries[digest])
    if (entry) return { ...entry, source: 'pack' }
  }
  if (absPath) {
    const meta = await readSafetensorsMetadata(absPath)
    const derived = deriveMetaFromMetadata(filename || name, meta)
    if (derived) return derived
  }
  return null
}
