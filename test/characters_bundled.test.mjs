import test from 'node:test'
import assert from 'node:assert/strict'
import os from 'node:os'
import path from 'node:path'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { CharacterStore } from '../lib/characters.js'

test('fresh installs without the V6 library still get the bundled character library and thumbnails', async (t) => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'lu-bundled-chars-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const store = new CharacterStore({ dataDir: dir, sourceDirs: [] })
  const refreshed = await store.refresh()
  assert.ok(refreshed.total >= 2000, 'bundled catalog should carry the full baseline, got ' + refreshed.total)
  const list = await store.list({ page: 1, pageSize: 5, sort: 'pop' })
  assert.equal(list.ok, true)
  assert.equal(list.items.length, 5)
  assert.ok(list.total >= 2000)
  assert.ok(list.items[0].thumbUrl.includes('/character-thumb?file='))
  assert.ok(list.counts.total >= 2000)
  const bundled = JSON.parse(await readFile(new URL('../data/characters/catalog.json', import.meta.url), 'utf8'))
  assert.equal(bundled.source.bundled, true)
  const thumbName = bundled.characters[0].thumb
  const thumb = await store.readThumb(thumbName)
  assert.equal(thumb.mime, 'image/webp')
  assert.ok(thumb.data.length > 100)
})
