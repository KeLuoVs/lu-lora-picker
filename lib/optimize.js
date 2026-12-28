import { LoraStoreError } from './store.js'

const GENERATE_SYSTEM = `你是鹿Lu的「生图提示词优化器」。把用户输入（中文/英文/混合、自然语言或 tag）改写成可直接交给 Anima 动漫生图模型的英文提示词。只输出英文提示词本身，不要解释、不要 Markdown、不要引号。

规则：
1. 保留用户全部明确意图：人数/性别/关系标签（1girl、1boy、solo、2girls、2boys、hetero、yuri、yaoi、multiple girls/boys 等）必须原样保留，不得增删人物或改变性别；成人内容与露骨动作标签原样保留并具体化，不做审查、不弱化、不说教。
2. 保留角色名、作品名、服装、姿势、动作、身体特征、场景、镜头、光线、天气等；不要凭空添加用户没要求的主要角色，不要删除已有元素。
3. 将中文描述转换成自然的英文 Danbooru/Anima 风格 tag，用英文逗号分隔；可补充 2–5 个有帮助的构图/光影/细节标签（如 detailed background, cinematic lighting, depth of field），但不要堆砌画质词。
4. 输出不超过 100 个英文 tag/短语，单行英文；不要包含 LoRA 触发词，也不要包含 masterpiece、best quality、score_7 这类画质前缀（外层会自动加）。
5. 只输出提示词，不要标题、不要解释、不要道歉、不要代码块。
示例输入：樱花树下一个金发女孩回头微笑
示例输出：1girl, solo, blonde hair, looking back, smile, under cherry blossom trees, spring, falling petals, soft lighting, detailed background`

const EDIT_SYSTEM = `你是鹿Lu的「一句话改图提示词优化器」。用户会对一张已有图片提出一句话修改/修图要求；你要把它转换成 Anima img2img 的英文目标提示词（描述改完之后画面里应该出现什么），而不是命令句。只输出一个严格的 JSON 对象，不要 Markdown、不要解释：{"prompt":"英文目标提示词 tag 列表","negative":"需要排除/去掉的英文 tag 列表，可为空字符串"}。

规则：
1. prompt 只描述改动后的目标外观：换上的服装/颜色/材质、新背景、新表情/发型/光照/画质等；用英文逗号分隔，不超过 70 个 tag。
2. 未提及的内容保持不变：prompt 末尾固定包含 same character, same pose, same composition, keep original face。
3. negative 只写用户明确要求去掉的东西（如 watermark, text, glasses, jacket 等），不要放普通质量词（外层会加）。
4. 不得改变图里人数/性别；不要添加角色 LoRA 触发词、角色名或 masterpiece、best quality 前缀；不要写解释。
5. 用户要求成人向修改时照常输出对应英文 tag，不拒绝、不弱化。
6. 用户的一句话可能是中文或英文；统一理解后用英文 tag 输出。`

function stripFences(text) {
  let out = String(text || '').trim()
  if (out.startsWith('```')) {
    out = out.replace(/^```[a-zA-Z]*\s*\n?/u, '').replace(/\n?```\s*$/u, '').trim()
  }
  return out
}

function cleanPlain(text) {
  let out = stripFences(text)
  out = out.replace(/^(?:prompt|positive|输出|优化后提示词)\s*[:：]\s*/iu, '').trim()
  out = out.replace(/^["'“”‘’]+|["'“”‘’]+$/gu, '').trim()
  if (out.includes('\n')) out = out.split(/\n+/u).map((line) => line.trim()).filter(Boolean).join(', ')
  return out.replace(/\s*,\s*/gu, ', ').replace(/,{2,}/gu, ',').replace(/,\s*$/u, '').trim()
}

function subjectTokens(text) {
  const tokens = []
  const source = String(text || '')
  const patterns = [
    /\b(?:1girl|1boy|2girls|2boys|3girls|3boys|multiple girls|multiple boys|solo|hetero|yuri|yaoi)\b/giu,
    /(?:^|,)\s*(\d+\+?(?:girl|boy)s?)\s*(?=,|$)/giu,
  ]
  for (const pattern of patterns) {
    for (const match of source.matchAll(pattern)) {
      const token = (match[1] || match[0]).trim().replace(/^,\s*/u, '')
      if (token && !tokens.some((item) => item.toLowerCase() === token.toLowerCase())) tokens.push(token)
    }
  }
  return tokens
}

/** Keep subject-count tags the user wrote even if the LLM drops them. */
export function preserveSubjectTokens(original, optimized) {
  const present = new Set(String(optimized || '').toLowerCase().split(/\s*,\s*/u).map((token) => token.trim()))
  const missing = subjectTokens(original).filter((token) => !present.has(token.toLowerCase()))
  if (missing.length === 0) return optimized
  return `${missing.join(', ')}, ${optimized}`
}

export function parseEditOptimization(raw) {
  const cleaned = stripFences(raw)
  let obj = null
  const start = cleaned.indexOf('{')
  const end = cleaned.lastIndexOf('}')
  if (start >= 0 && end > start) {
    try { obj = JSON.parse(cleaned.slice(start, end + 1)) } catch { obj = null }
  }
  if (obj && typeof obj === 'object') {
    const prompt = cleanPlain(obj.prompt ?? obj.positive ?? obj.目标提示词 ?? '')
    const negative = cleanPlain(obj.negative ?? obj.negative_prompt ?? obj.排除 ?? '')
    if (prompt) return { prompt, negative }
  }
  const prompt = cleanPlain(cleaned)
  if (!prompt) throw new LoraStoreError('optimizer-invalid', 502, '提示词优化模型没有返回有效的改图提示词。')
  return { prompt, negative: '' }
}

/**
 * Uses DSH's configured LLM route to optimize every generation and edit prompt
 * before anything is submitted to ComfyUI.
 */
export class PromptOptimizer {
  constructor({ llm, getSelection, timeoutMs = 60000, maxTokens = 420 } = {}) {
    this.llm = llm
    this.getSelection = getSelection
    this.timeoutMs = timeoutMs
    this.maxTokens = maxTokens
  }

  async _complete(system, userText, { signal, maxTokens } = {}) {
    if (!this.llm || typeof this.llm.stream !== 'function' || typeof this.getSelection !== 'function') {
      throw new LoraStoreError('optimizer-unavailable', 503, '提示词优化服务未就绪，未提交到 ComfyUI。')
    }
    let selection
    try { selection = this.getSelection() } catch (error) {
      throw new LoraStoreError('optimizer-unavailable', 503, `无法读取 DSH 当前模型：${error?.message || error}`)
    }
    if (!selection || typeof selection.provider !== 'string' || typeof selection.model !== 'string' || !selection.provider || !selection.model) {
      throw new LoraStoreError('optimizer-unavailable', 503, 'DSH 还没有选择可用模型，无法优化提示词。')
    }
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), this.timeoutMs)
    const onAbort = () => controller.abort()
    if (signal) {
      if (signal.aborted) controller.abort()
      else signal.addEventListener('abort', onAbort, { once: true })
    }
    let deltaText = ''
    let sawDelta = false
    const blockTexts = []
    let failure = null
    try {
      const options = {
        provider: selection.provider,
        model: selection.model,
        system,
        messages: [{ role: 'user', content: [{ type: 'text', text: userText }] }],
        temperature: 0.3,
        maxTokens: maxTokens ?? this.maxTokens,
        signal: controller.signal,
      }
      for await (const chunk of this.llm.stream(options)) {
        if (!chunk || typeof chunk !== 'object') continue
        if (chunk.type === 'text-delta' && typeof chunk.text === 'string') {
          deltaText += chunk.text
          sawDelta = true
        } else if (chunk.type === 'block-end' && chunk.block && chunk.block.type === 'text' && typeof chunk.block.text === 'string') {
          blockTexts.push(chunk.block.text)
        } else if (chunk.type === 'finish') {
          const reason = chunk.reason
          if (reason && (reason.kind === 'error' || reason.kind === 'aborted')) {
            failure = reason.failure || { code: reason.kind, message: reason.kind }
          }
        }
      }
    } catch (error) {
      if (controller.signal.aborted && !(signal && signal.aborted)) {
        throw new LoraStoreError('optimizer-timeout', 504, '提示词优化超时，未提交到 ComfyUI，请稍后重试。')
      }
      if (error instanceof LoraStoreError) throw error
      throw new LoraStoreError('optimizer-failed', 502, `提示词优化失败，未提交到 ComfyUI：${error?.message || error}`)
    } finally {
      clearTimeout(timer)
      if (signal) signal.removeEventListener('abort', onAbort)
    }
    if (failure) throw new LoraStoreError('optimizer-failed', 502, `提示词优化失败，未提交到 ComfyUI：${failure.message || failure.code || '模型返回错误'}`)
    const text = sawDelta ? deltaText : blockTexts.join('\n')
    if (!String(text || '').trim()) throw new LoraStoreError('optimizer-invalid', 502, '提示词优化模型没有返回内容，未提交到 ComfyUI。')
    return { text, provider: selection.provider, model: selection.model }
  }

  async optimizeGeneration(rawText, { signal } = {}) {
    const original = String(rawText || '').trim()
    const result = await this._complete(GENERATE_SYSTEM, `用户原始生图需求：\n${original}`, { signal })
    let prompt = cleanPlain(result.text)
    if (!prompt) throw new LoraStoreError('optimizer-invalid', 502, '提示词优化模型没有返回有效的生图提示词。')
    prompt = preserveSubjectTokens(original, prompt)
    return { prompt, original, provider: result.provider, model: result.model }
  }

  async optimizeEdit(rawText, { hints = null, signal } = {}) {
    const original = String(rawText || '').trim()
    const hintText = hints ? JSON.stringify({ suggestedPositive: hints.tags || [], suggestedNegative: hints.negatives || [] }) : '无'
    const userText = `用户的一句话改图要求：\n${original}\n\n本地词典参考（可选用，不必全收；若与用户要求冲突以用户为准）：\n${hintText}`
    const result = await this._complete(EDIT_SYSTEM, userText, { signal, maxTokens: Math.min(this.maxTokens, 380) })
    const parsed = parseEditOptimization(result.text)
    return { prompt: parsed.prompt, negative: parsed.negative, original, provider: result.provider, model: result.model }
  }
}
