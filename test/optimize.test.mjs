import test from 'node:test'
import assert from 'node:assert/strict'
import { PromptOptimizer, parseEditOptimization, preserveSubjectTokens } from '../lib/optimize.js'

function fakeLlm(chunks) {
  const calls = []
  return {
    calls,
    async *stream(options) {
      calls.push(options)
      for (const chunk of chunks) yield chunk
    },
  }
}

test('optimizeGeneration calls the configured DSH model, cleans fences and preserves subject-count tags', async () => {
  const llm = fakeLlm([
    { type: 'reasoning-delta', text: 'ignored reasoning' },
    { type: 'text-delta', text: '```text\n' },
    { type: 'text-delta', text: 'girl under cherry blossom trees, spring, soft lighting, detailed background\n```' },
    { type: 'finish', reason: { kind: 'stop' } },
  ])
  const optimizer = new PromptOptimizer({ llm, getSelection: () => ({ provider: 'deepseek', model: 'flash' }) })
  const result = await optimizer.optimizeGeneration('1girl, solo, 樱花树下')
  assert.equal(result.provider, 'deepseek')
  assert.equal(result.model, 'flash')
  assert.equal(result.prompt, '1girl, solo, girl under cherry blossom trees, spring, soft lighting, detailed background')
  assert.equal(llm.calls.length, 1)
  assert.equal(llm.calls[0].provider, 'deepseek')
  assert.equal(llm.calls[0].model, 'flash')
  assert.equal(llm.calls[0].messages[0].role, 'user')
  assert.match(llm.calls[0].system, /提示词优化器/u)
})

test('preserveSubjectTokens keeps user counts the model drops and parseEditOptimization reads structured edit output', () => {
  assert.equal(preserveSubjectTokens('1girl, 1boy, hetero, kiss', 'kiss, soft lighting'), '1girl, 1boy, hetero, kiss, soft lighting')
  assert.equal(preserveSubjectTokens('2girls, yuri, hug', '2girls, yuri, hug, soft light'), '2girls, yuri, hug, soft light')
  const parsed = parseEditOptimization('```json\n{"prompt":"girl wearing white loose sweater, cherry blossom trees, same character, same pose, same composition, keep original face","negative":"watermark, text"}\n```')
  assert.equal(parsed.prompt, 'girl wearing white loose sweater, cherry blossom trees, same character, same pose, same composition, keep original face')
  assert.equal(parsed.negative, 'watermark, text')
  const plain = parseEditOptimization('girl wearing red dress, same character, same pose, same composition, keep original face')
  assert.equal(plain.prompt, 'girl wearing red dress, same character, same pose, same composition, keep original face')
  assert.equal(plain.negative, '')
})

test('optimizeEdit sends dictionary hints to the LLM and returns optimized prompt/negative', async () => {
  const llm = fakeLlm([
    { type: 'text-delta', text: '{"prompt":"girl wearing white loose sweater, cherry blossom trees, outdoors, same character, same pose, same composition, keep original face","negative":"watermark, text"}' },
    { type: 'finish', reason: { kind: 'stop' } },
  ])
  const optimizer = new PromptOptimizer({ llm, getSelection: () => ({ provider: 'p', model: 'm' }) })
  const result = await optimizer.optimizeEdit('把她的外套换成白色宽松毛衣，背景换成樱花树下', { hints: { tags: ['white loose sweater'], negatives: [] } })
  assert.ok(result.prompt.includes('girl wearing white loose sweater'))
  assert.equal(result.negative, 'watermark, text')
  assert.match(llm.calls[0].messages[0].content[0].text, /white loose sweater/u)
  assert.match(llm.calls[0].system, /一句话改图提示词优化器/u)
})

test('prompt optimizer fails closed when no model route, no output or model error', async () => {
  const noRoute = new PromptOptimizer({ llm: fakeLlm([]), getSelection: () => ({ provider: '', model: '' }) })
  await assert.rejects(() => noRoute.optimizeGeneration('1girl, solo'), (error) => error.code === 'optimizer-unavailable')
  const empty = new PromptOptimizer({ llm: fakeLlm([{ type: 'finish', reason: { kind: 'stop' } }]), getSelection: () => ({ provider: 'p', model: 'm' }) })
  await assert.rejects(() => empty.optimizeGeneration('1girl, solo'), (error) => error.code === 'optimizer-invalid')
  const failed = new PromptOptimizer({
    llm: fakeLlm([{ type: 'finish', reason: { kind: 'error', failure: { code: 'quota', message: 'quota exceeded' } } }]),
    getSelection: () => ({ provider: 'p', model: 'm' }),
  })
  await assert.rejects(() => failed.optimizeGeneration('1girl, solo'), (error) => error.code === 'optimizer-failed' && /quota exceeded/u.test(error.message))
})
