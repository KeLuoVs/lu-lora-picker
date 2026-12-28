import { promises as fs } from 'node:fs'
import { LoraStoreError } from './store.js'
import { getConfig } from './config.js'

export const DEFAULT_TAGS_FILE = getConfig().tagsFile

function textOrNull(value) {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed === '' ? null : trimmed
}

/** Read-only tag library used by the prompt tag chips. */
export class TagStore {
  constructor({ tagsFile = DEFAULT_TAGS_FILE } = {}) {
    this.tagsFile = tagsFile
  }

  async list() {
    let text
    try {
      text = await fs.readFile(this.tagsFile, 'utf8')
    } catch (error) {
      throw new LoraStoreError('tags-unavailable', 503, error?.message ?? 'Tag library file is unavailable')
    }
    let parsed
    try {
      parsed = JSON.parse(text.replace(/^\uFEFF/, ''))
    } catch {
      throw new LoraStoreError('tags-invalid', 500, 'Tag library file is not valid JSON')
    }
    const rawTags = Array.isArray(parsed) ? parsed : (parsed && Array.isArray(parsed.tags) ? parsed.tags : [])
    const groups = []
    const seenIds = new Set()
    const tags = []
    for (const raw of rawTags) {
      if (!raw || typeof raw !== 'object') continue
      const zh = textOrNull(raw.zh)
      const prompt = textOrNull(raw.prompt)
      const group = textOrNull(raw.group) || '其他'
      if (!zh || !prompt) continue
      const baseId = textOrNull(raw.id) || (`tag-${tags.length + 1}`)
      let id = baseId
      let suffix = 2
      while (seenIds.has(id)) id = `${baseId}-${suffix++}`
      seenIds.add(id)
      if (!groups.includes(group)) groups.push(group)
      const tag = { id, group, zh, prompt, en: textOrNull(raw.en) || prompt }
      const note = textOrNull(raw.note)
      if (note) tag.note = note
      tags.push(tag)
    }
    return { groups, tags, total: tags.length }
  }
}
