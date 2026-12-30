import test from 'node:test'
import assert from 'node:assert/strict'
import { deriveMetaFromMetadata, flattenTagFrequency, resolveBuiltinMeta, fileTitle } from '../lib/lora_meta.js'

test('flattenTagFrequency merges nested per-dataset tag counts', () => {
  const flat = flattenTagFrequency({ char: { '1girl': 10, xiaoxingchen: 10, 'blue hair': 9 }, extra: { 'blue hair': 1 } })
  assert.equal(flat.get('1girl'), 10)
  assert.equal(flat.get('xiaoxingchen'), 10)
  assert.equal(flat.get('blue hair'), 10)
  assert.equal(flat.size, 3)
})

test('deriveMetaFromMetadata prefers an explicit trigger phrase', () => {
  const meta = deriveMetaFromMetadata('morwyn_halkon_anima_v1.safetensors', { 'modelspec.trigger_phrase': 'morwyn azur promilia', ss_tag_frequency: '{"a":{"x":1}}' })
  assert.deepEqual(meta.triggers, ['morwyn azur promilia'])
  assert.equal(meta.title, 'morwyn halkon anima v1')
  assert.equal(meta.source, 'auto')
})

test('deriveMetaFromMetadata picks the coined activation token and a high-frequency appearance anchor', () => {
  const tagFrequency = {
    char: {
      '1girl': 44, solo: 44, xiaoxingchen: 44, 'blue hair': 44, 'blue eyes': 44, 'long hair': 41, ahoge: 34, ponytail: 26,
      'black hair': 1, 'red eyes': 1, 'white background': 44,
    },
  }
  const meta = deriveMetaFromMetadata('xiaoxingchen-可换装4.safetensors', { ss_tag_frequency: JSON.stringify(tagFrequency) })
  assert.equal(meta.triggers[0], 'xiaoxingchen')
  const anchors = meta.triggers[1]
  for (const tag of ['blue hair', 'blue eyes', 'ahoge', 'ponytail']) assert.ok(anchors.includes(tag), 'anchor missing: ' + tag)
  assert.ok(!anchors.includes('black hair'), 'rare noise tags must not become anchors')
  assert.ok(!anchors.includes('1girl'))
})

test('deriveMetaFromMetadata ignores captions without a reliable activation token', () => {
  const meta = deriveMetaFromMetadata('mystery.safetensors', { ss_tag_frequency: JSON.stringify([{ '1girl': 30, solo: 30, 'blue hair': 30, 'very long hair': 28 }]) })
  assert.equal(meta, null)
})

test('the bundled metadata pack resolves curated LoRAs by filename without local data or covers', async () => {
  const meta = await resolveBuiltinMeta({ filename: '璐璐卡v2.safetensors', name: '璐璐卡v2.safetensors', absPath: 'Z:/does/not/exist.safetensors' })
  assert.equal(meta.source, 'pack')
  assert.match(meta.title, /璐璐卡/)
  assert.equal(meta.triggers[0], 'luluka')
  assert.ok(meta.triggers[1].includes('pink hair'))
  assert.equal(meta.cover, undefined)
  assert.equal(meta.note, undefined)
  const turbo = await resolveBuiltinMeta({ filename: 'anima-turbo-lora-v0.2.safetensors', name: 'anima-turbo-lora-v0.2.safetensors' })
  assert.equal(turbo.category.startsWith('加速'), true)
})

test('fileTitle cleans underscores and the extension', () => {
  assert.equal(fileTitle('some_model_anima_v1.safetensors'), 'some model anima v1')
})
