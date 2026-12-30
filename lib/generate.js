import { promises as fs } from 'node:fs'
import path from 'node:path'
import { randomUUID, randomInt } from 'node:crypto'
import { API_BASE, LoraStoreError, SLOT_KEYS } from './store.js'
import { downloadFilename, stripImageMetadata } from './history.js'
import { detectAutoEditMask } from './auto_mask.js'
import { ComfyLauncher } from './comfy-launcher.js'
import { applyAnchorGuard } from './characters.js'
import { getConfig } from './config.js'

const RUNTIME_CONFIG = getConfig()
export const DEFAULT_GENERATION = Object.freeze({
  comfyUrl: RUNTIME_CONFIG.comfyUrl,
  outputDir: RUNTIME_CONFIG.comfyOutputDir,
  tempDir: RUNTIME_CONFIG.comfyTempDir,
  lastResultFile: RUNTIME_CONFIG.lastResultFile,
  width: RUNTIME_CONFIG.width,
  height: RUNTIME_CONFIG.height,
  model: RUNTIME_CONFIG.model,
  clip: RUNTIME_CONFIG.clip,
  vae: RUNTIME_CONFIG.vae,
})

const NEGATIVE_PROMPT = 'worst quality, low quality, score_1, blurry, jpeg artifacts, bad anatomy, bad hands, extra fingers, deformed face, watermark, text, multiple girls'
const HETERO_NEGATIVE_EXTRA = 'yaoi, futa, feminine male, cloned face, identical faces, animal ears on male, tail on male, split image, split screen, multiple views, comic, character sheet, reference sheet, diptych, multiple boys, extra person, extra people, three people, crowd, two girls, two boys, duplicate body, cloned body, female face on male'
const QUALITY_PREFIX = 'masterpiece, best quality, score_7'
const TURBO_PREFIX = 'anime coloring'
const BOY_ISOLATION_TAGS = 'original male character, adult male, human male, ordinary human, human ears, short black hair, dark eyes, masculine face, flat chest, toned male body'
const BOY_ANCHOR_MAX = 320
function cleanBoyAnchor(value) {
  if (typeof value !== 'string') return ''
  return value.replace(/[\r\n]+/gu, ', ').replace(/\s+/gu, ' ').trim().slice(0, BOY_ANCHOR_MAX)
}
const MIME = Object.freeze({
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
})

function firstTrigger(item) {
  if (!item || !Array.isArray(item.triggers) || item.triggers.length === 0) return ''
  return typeof item.triggers[0] === 'string' ? item.triggers[0].trim() : ''
}

// Some character LoRAs use segment 0 as a bare activation token and segment 1 as the
// actual appearance anchor (e.g. 璐璐卡 v2: "luluka" / "pink hair, blue eyes, twin braids...").
// Using only segment 0 lets the character drift in complex two-person prompts; include the
// appearance segment when it is clearly an appearance block rather than another outfit variant.
function characterTrigger(item) {
  if (!item || !Array.isArray(item.triggers) || item.triggers.length === 0) return ''
  const first = typeof item.triggers[0] === 'string' ? item.triggers[0].trim() : ''
  const second = typeof item.triggers[1] === 'string' ? item.triggers[1].trim() : ''
  if (first && second && first.length <= 48 && !first.includes(',') && /\b(?:hair|eyes?|ears?|tail|wings?|dress|outfit|uniform|skin|horns?|braids?|twintails?|ponytail)\b/i.test(second) && !second.toLowerCase().startsWith(first.toLowerCase())) {
    return first + ', ' + second
  }
  return first
}

function isTurbo(item) {
  return typeof item?.filename === 'string' && /turbo/i.test(item.filename)
}

function cleanText(text) {
  return typeof text === 'string' ? text.trim() : ''
}

function splitPromptTokens(text) {
  return String(text || '').split(/[\n,，]+/u).map((token) => token.trim()).filter(Boolean)
}

/**
 * Hetero two-subject scenes need explicit subject binding: a character LoRA is
 * applied to the whole model, so without a separate boy section its trigger
 * leaks onto both people. Returns null when the prompt is not a 1girl+1boy scene
 * with a character LoRA selected.
 */
function buildHeteroGuardPrompt({ requestText, selected, turbo, boyAnchor = '' }) {
  const tokens = splitPromptTokens(requestText)
  const lower = tokens.map((token) => token.toLowerCase())
  if (!lower.includes('1girl') || !lower.includes('1boy')) return null
  const boyTags = cleanBoyAnchor(boyAnchor) || BOY_ISOLATION_TAGS
  const countRegex = /^(?:\d+|multiple)\s*(?:girl|boy)s?$/iu
  const countTokens = []
  const globalTokens = []
  for (const token of tokens) {
    const low = token.toLowerCase()
    if (low === 'hetero' || countRegex.test(token)) {
      if (!countTokens.some((item) => item.toLowerCase() === low)) countTokens.push(token)
    } else {
      globalTokens.push(token)
    }
  }
  if (!countTokens.some((item) => item.toLowerCase() === 'hetero')) countTokens.push('hetero')
  const opening = [turbo ? TURBO_PREFIX : QUALITY_PREFIX, firstTrigger(selected.style?.item)].filter(Boolean).join(', ')
  const girlTrigger = characterTrigger(selected.character?.item)
  // Keep this as ONE linear tag sequence (no paragraphs / character-sheet layout):
  // 1girl sits directly before the LoRA trigger, and 1boy sits directly before
  // independent male descriptors, so the two identities stay separated while the
  // action tags at the end still describe one shared scene.
  const girlTags = splitPromptTokens(girlTrigger)
    .filter((token) => !['1girl', '1boy', 'solo', 'hetero'].includes(token.toLowerCase()))
    .join(', ')
  const countRest = countTokens
    .filter((token) => !['1girl', '1boy'].includes(token.toLowerCase()))
    .concat(['single scene', 'together', 'same room', 'only two people'])
  const parts = [
    opening,
    '1girl',
    girlTags,
    '1boy',
    boyTags,
    countRest.join(', '),
    globalTokens.join(', '),
  ].filter(Boolean)
  return {
    prompt: parts.join(', '),
    negative: `${NEGATIVE_PROMPT}, ${HETERO_NEGATIVE_EXTRA}`,
  }
}

const REGIONAL_WIDTH = 768
const REGIONAL_HEIGHT = 1024
const REGIONAL_START_SCALE = 0.7
const REGIONAL_NEGATIVE_EXTRA = 'child, loli, extra person, extra people, crowd, multiple boys, partial figure'
const GIRL_TOKEN_RE = /\b(?:1girl|girls?|wom[ae]n|female|lad(?:y|ies)|she|her|hers|herself|dress(?:es)?|skirts?|stockings?|thighhighs?|bikini|lingerie|bra|panties|cleavage|breasts?|twintails?|ponytails?|hair ?ornament|hairpins?|hairband|ribbon|makeup|lipstick|eyelashes|maid|nurse|schoolgirl|wife|girlfriend|mother|sister|daughter|princess|queen|goddess|apron|camisole|high heels|eyes|ears?|tails?|fox|cat|wolf|rabbit|animal|horns?|halo|wings?|ahoge|bangs|braids?|sidelocks|outfit|costume|uniform|boots?|shoes?|gloves?|hat|cap|crown|tiara|necklace|choker|bracelet|earrings?|jewelry|accessor(?:y|ies))\b/i
const BOY_TOKEN_RE = /\b(?:1boy|boys?|m[ae]n|male|guys?|gentleman|he|his|him|himself|beard|stubble|mustache|muscular|muscles|abs|pectorals|pecs|broad shoulders|husband|boyfriend|father|brother|son|prince|king|suit|necktie|trousers|pants|jeans|boxers|briefs|adam's apple|masculine|flat chest|jawline|body hair|tall male|tall man)\b/i
const GIRL_HAIR_RE = /\b(?:long|floating|flowing)\s+(?:[\w-]+\s+){0,2}hair\b/i
const BOY_HAIR_RE = /\bshort\s+(?:[\w-]+\s+){0,2}hair\b/i
// 双人互动动作/体位/接触/裸露：RS 多角色采样器要求每行角色提示词同时写“外观 + 动作”，
// 否则这些标签只待在公共提示词里、被角色提示词压住（成人场景画不出来）。这些标签要同时进女/男角色行与公共区。
const INTERACTION_ACTION_RE = /\b(?:missionary|doggystyle|doggy\s+style|cowgirl|reverse\s+cowgirl|sex|vaginal|anal\s+sex|oral\s+sex|fellatio|blowjob|irrumatio|cunnilingus|paizuri|handjob|footjob|masturbation|penetration|penetrating|insertion|deepthroat|facesitting|sixty[-\s]?nine|69|riding|straddling|on\s+top|male\s+on\s+top|female\s+on\s+top|lying\s+on\s+back|on\s+back|on\s+all\s+fours|all\s+fours|arched\s+back|spread\s+legs|legs\s+up|legs\s+apart|leg\s+up|holding\s+hands|hugging|embracing|kissing|kiss|intercourse|sex\s+from\s+behind|from\s+behind|creampie|cumshots?|cum|ejaculation|ejaculating|orgasm|orgasming|climax|squirting|squirt|precum|pre-cum|penis|pussy|vagina|nude|naked|topless|bottomless|undressed|undressing|clothed\s+sex|sweat|sweating|panting|pant|heavy\s+breathing|hip\s+thrust|grinding|bent\s+over|bending\s+over|leaning\s+forward|pushed\s+down|pinned|holding\s+(?:her\s+|his\s+|the\s+)?(?:hands?|waist|hips?|legs?|arms?|wrist|thigh|thighs|butt|ass)|arms?\s+around|legs?\s+wrapped|wrapped\s+legs?|sitting\s+on\s+lap)\b/iu
// 女方的表情/反应只进女孩行（不给男伴加哭泣、脸红等女性化表情）。
const GIRL_EXPRESSION_RE = /\b(?:crying|cry|tears?|tearful|blush|blushing|flustered|embarrassed|ahegao|moaning|open\s+mouth|tongue|tongue\s+out|saliva|drool|drooling|looking\s+at\s+viewer|looking\s+away|closed\s+eyes|half[-\s]?closed\s+eyes|sweatdrop)\b/iu

function classifyRegionalToken(token) {
  if (GIRL_HAIR_RE.test(token)) return 'girl'
  if (BOY_HAIR_RE.test(token)) return 'boy'
  const isGirl = GIRL_TOKEN_RE.test(token)
  const isBoy = BOY_TOKEN_RE.test(token)
  if (isGirl && !isBoy) return 'girl'
  if (isBoy && !isGirl) return 'boy'
  return 'shared'
}

function pushUniqueToken(list, value) {
  const tag = String(value || '').trim()
  if (!tag) return
  const key = tag.toLowerCase()
  if (list.some((item) => item.toLowerCase() === key)) return
  list.push(tag)
}

/**
 * RS regional sampling wants a shared scene prompt plus one prompt per region.
 * Route clearly gendered appearance tags to their owner; everything else
 * (actions, setting, lighting, quality) stays in the shared scene prompt.
 */
function buildRegionalPrompts({ requestText, selected, turbo, boyAnchor = '' }) {
  const tokens = splitPromptTokens(requestText)
  const countRegex = /^(?:\d+|multiple)\s*(?:girl|boy)s?$/iu
  const girlTriggerTokens = splitPromptTokens(characterTrigger(selected.character?.item))
    .filter((token) => !['1girl', '1boy', 'solo', 'hetero'].includes(token.toLowerCase()))
  const styleTrigger = firstTrigger(selected.style?.item)
  const triggerKeys = new Set([...girlTriggerTokens, styleTrigger].filter(Boolean).map((token) => token.toLowerCase()))
  const sharedTokens = []
  const girlTokens = []
  const boyTokens = []
  const countTokens = []
  const interactionTokens = []
  const girlActionTokens = []
  for (const token of tokens) {
    const low = token.toLowerCase()
    if (countRegex.test(token) || low === 'hetero' || low === '1girl' || low === '1boy') {
      pushUniqueToken(countTokens, token)
      continue
    }
    if (triggerKeys.has(low)) continue
    // Interaction tags describe the shared scene only. Putting the full act into
    // BOTH character rows made each region render its own partner pair (4 people).
    if (INTERACTION_ACTION_RE.test(token)) { pushUniqueToken(sharedTokens, token); continue }
    if (GIRL_EXPRESSION_RE.test(token)) { pushUniqueToken(girlActionTokens, token); continue }
    const owner = classifyRegionalToken(token)
    if (owner === 'girl') pushUniqueToken(girlTokens, token)
    else if (owner === 'boy') pushUniqueToken(boyTokens, token)
    else pushUniqueToken(sharedTokens, token)
  }
  const opening = [turbo ? TURBO_PREFIX : QUALITY_PREFIX, styleTrigger].filter(Boolean).join(', ')
  const commonParts = []
  for (const part of [opening, ...sharedTokens, ...countTokens, 'single scene', 'together', 'same room', 'only two people']) {
    for (const tag of splitPromptTokens(part)) pushUniqueToken(commonParts, tag)
  }
  for (const required of ['1girl', '1boy', 'hetero']) {
    if (!commonParts.some((tag) => tag.toLowerCase() === required)) pushUniqueToken(commonParts, required)
  }
  const girlParts = []
  for (const part of ['1girl', ...girlTriggerTokens, ...girlTokens, ...girlActionTokens]) pushUniqueToken(girlParts, part)
  const boyParts = []
  const boyAnchorTags = splitPromptTokens(cleanBoyAnchor(boyAnchor) || BOY_ISOLATION_TAGS)
  for (const part of ['1boy', 'adult male', ...boyAnchorTags, ...boyTokens]) pushUniqueToken(boyParts, part)
  return {
    commonPrompt: commonParts.join(', '),
    girlPrompt: girlParts.join(', '),
    boyPrompt: boyParts.join(', '),
    girlTokens,
    boyTokens,
    sharedTokens,
    interactionTokens,
    girlActionTokens,
  }
}

/**
 * RS MultiCharacter Sampler workflow: the character LoRA is attached ONLY to
 * character1 (the girl region); the boy region has no character LoRA. Style and
 * accelerator LoRAs stay on the shared model chain. Tuned for a 6 GB RTX 3060:
 * 768x1024, progressive start_scale 0.7, lora_application_mode normal, points.
 */
function composeRegionalGeneration({ requestText, selected, loraChain, turbo, actualSeed, settings, generation, globalLoras, boyAnchor = '' }) {
  const g = generation || DEFAULT_GENERATION
  const rp = buildRegionalPrompts({ requestText, selected, turbo, boyAnchor })
  const width = Number.isInteger(g.regionalWidth) ? g.regionalWidth : REGIONAL_WIDTH
  const height = Number.isInteger(g.regionalHeight) ? g.regionalHeight : REGIONAL_HEIGHT
  const negative = `${NEGATIVE_PROMPT}, ${HETERO_NEGATIVE_EXTRA}, ${REGIONAL_NEGATIVE_EXTRA}`
  const characterEntry = loraChain.find((lora) => lora.slot === 'character')
  const graph = {}
  graph['1'] = { class_type: 'UNETLoader', inputs: { unet_name: g.model, weight_dtype: 'default' } }
  graph['3'] = { class_type: 'CLIPLoader', inputs: { clip_name: g.clip, type: 'stable_diffusion', device: 'default' } }
  graph['4'] = { class_type: 'VAELoader', inputs: { vae_name: g.vae } }

  const characterNegative = 'multiple girls, multiple boys, extra person, extra people, another person, two girls, two boys, crowd, cloned body, duplicate body'
  const promptInputs = { character_count: 2, layout_mode: 'points' }
  const loraInputs = { character_count: 2, building_pipe: ['2', 0], lora_application_mode: 'normal' }
  for (let i = 1; i <= 10; i += 1) {
    const girl = i === 1
    promptInputs[`character${i}_enable`] = i <= 2
    promptInputs[`character${i}`] = girl ? rp.girlPrompt : (i === 2 ? rp.boyPrompt : '')
    promptInputs[`character${i}_uc`] = i <= 2 ? characterNegative : ''
    promptInputs[`character${i}_x`] = girl ? 0.66 : (i === 2 ? 0.34 : 0.5)
    promptInputs[`character${i}_y`] = girl ? 0.55 : 0.5
    loraInputs[`character${i}_lora`] = girl && characterEntry ? characterEntry.filename : 'None'
    loraInputs[`character${i}_lora_strength`] = girl && characterEntry ? characterEntry.weight : 1.0
    loraInputs[`character${i}_lora_clip_strength`] = girl && characterEntry ? characterEntry.weight : 1.0
  }
  graph['2'] = { class_type: 'RSMultiCharacterPrompts', inputs: promptInputs }
  graph['6'] = { class_type: 'RSMultiCharacterLoRA', inputs: loraInputs }
  graph['7'] = { class_type: 'RSMultiCharacterFinalize', inputs: { building_pipe: ['6', 0] } }

  let modelRef = ['1', 0]
  let nextNode = 40
  for (const lora of globalLoras) {
    if (!lora.filename) continue
    const nodeId = String(nextNode++)
    graph[nodeId] = { class_type: 'LoraLoaderModelOnly', inputs: { model: modelRef, lora_name: lora.filename, strength_model: lora.weight } }
    modelRef = [nodeId, 0]
  }

  graph['30'] = {
    class_type: 'RSMultiCharacterProgressiveSampler',
    inputs: {
      model: modelRef,
      clip: ['3', 0],
      vae: ['4', 0],
      character_pipe: ['7', 0],
      prompt: rp.commonPrompt,
      negative_prompt: negative,
      seed: actualSeed,
      width,
      height,
      steps: settings.steps,
      cfg: settings.cfg,
      sampler_name: settings.samplerName,
      scheduler: settings.scheduler,
      start_scale: turbo ? REGIONAL_START_SCALE : 0.85,
      autosave: false,
      save_format: 'PNG',
      webp_quality: 90,
      layout_method: 'regional',
      region_feather: 0.02,
      initial_character_gain: 2.0,
      initial_spatial_separation: 0.99,
      anima_boost: false,
    },
  }
  graph['31'] = { class_type: 'SaveImage', inputs: { images: ['30', 0], filename_prefix: 'Anima/LoraPicker_gen' } }
  const displayPrompt = `[girl] ${rp.girlPrompt}\n[boy] ${rp.boyPrompt}\n[scene] ${rp.commonPrompt}`
  return {
    prompt: displayPrompt,
    negative,
    seed: actualSeed,
    turbo,
    heteroGuard: true,
    regional: true,
    width,
    height,
    steps: settings.steps,
    cfg: settings.cfg,
    samplerName: settings.samplerName,
    scheduler: settings.scheduler,
    loras: loraChain,
    regionalPrompts: { girl: rp.girlPrompt, boy: rp.boyPrompt, scene: rp.commonPrompt },
    workflow: graph,
  }
}

/**
 * Turn the current slots and the free-form request into a concrete prompt and
 * a ComfyUI workflow. Pure function so the recipe stays testable.
 */
export function composeGeneration({ text, items, active, seed, regional = false, identity = null, boyAnchor = '' }) {
  const requestText = cleanText(text)
  if (!requestText) throw new LoraStoreError('empty-request', 400, '请先输入你的画面需求，再点一键生成。')
  const byName = new Map((Array.isArray(items) ? items : []).map((item) => [item.filename, item]))
  const selectionFor = (slot) => {
    const chosen = active && typeof active === 'object' ? active[slot] : null
    if (!chosen || typeof chosen.filename !== 'string') return null
    const item = byName.get(chosen.filename)
    if (!item) return null
    const weight = typeof chosen.weight === 'number' && Number.isFinite(chosen.weight) ? chosen.weight : null
    return { slot, item, weight }
  }
  const selected = {
    character: selectionFor('character'),
    style: selectionFor('style'),
    accelerator: selectionFor('accelerator'),
  }
  // Identity routing: an auto-selected character LoRA overrides the character
  // slot, and a prompt-anchor identity is carried by a synthetic trigger list
  // (never by a LoRA node). Manual selections pass identity.kind === 'lora'
  // with source 'manual' or null and keep the existing slot behaviour.
  if (identity && typeof identity === 'object') {
    if (identity.kind === 'prompt' && typeof identity.anchorText === 'string' && identity.anchorText.trim() !== '') {
      selected.character = {
        slot: 'character', weight: null, promptAnchor: true,
        item: {
          filename: '__identity_prompt__', title: identity.displayName || 'identity', weight: null,
          triggers: [identity.anchorText.trim()],
        },
      }
    } else if (identity.kind === 'lora' && identity.source === 'auto' && typeof identity.filename === 'string') {
      const item = byName.get(identity.filename)
      if (item) selected.character = { slot: 'character', item, weight: identity.weight ?? null }
    }
  }
  const maleAnchor = cleanBoyAnchor(boyAnchor)
  const turbo = selected.accelerator !== null && isTurbo(selected.accelerator.item)
  // Both real character LoRAs and prompt-anchor identities use subject binding for
  // 1girl+1boy scenes. Regional sampling no longer requires a character LoRA:
  // buildRegionalPrompts now copies the per-character actions into each character
  // row, so RSMultiCharacterLoRA gets 'None' for character1 and the girl region
  // still receives both her anchors and the explicit interaction tags.
  const heteroGuard = buildHeteroGuardPrompt({ requestText, selected, turbo, boyAnchor: maleAnchor })
  let prompt
  let negativePrompt = NEGATIVE_PROMPT
  if (heteroGuard !== null) {
    prompt = heteroGuard.prompt
    negativePrompt = heteroGuard.negative
  } else {
    const promptParts = [turbo ? TURBO_PREFIX : QUALITY_PREFIX]
    // Triggers: style first, then the character's full default anchor (activation token + appearance segment when separate).
    for (const slot of ['style', 'character']) {
      const trigger = slot === 'character' ? characterTrigger(selected[slot]?.item) : firstTrigger(selected[slot]?.item)
      if (trigger) promptParts.push(trigger)
    }
    promptParts.push(requestText)
    // De-duplicate comma-separated tags so e.g. "1girl" is not repeated by character trigger and user text.
    const mergedParts = []
    const seenTags = new Set()
    for (const part of promptParts) {
      for (const rawTag of String(part || '').split(/[\n,，]+/u)) {
        const tag = rawTag.trim()
        if (!tag) continue
        const key = tag.toLowerCase()
        if (seenTags.has(key)) continue
        seenTags.add(key)
        mergedParts.push(tag)
      }
    }
    prompt = mergedParts.join(', ')
  }
  const actualSeed = Number.isInteger(seed) ? seed : randomInt(0, 2 ** 31 - 1)

  const loraChain = []
  for (const slot of ['accelerator', 'character', 'style']) {
    const entry = selected[slot]
    if (!entry) continue
    if (entry.promptAnchor === true) continue
    const weight = entry.weight !== null ? entry.weight : (typeof entry.item.weight === 'number' ? entry.item.weight : 1)
    loraChain.push({ slot, filename: entry.item.filename, title: entry.item.title || entry.item.filename, weight })
  }

  const settings = turbo
    ? { steps: 10, cfg: 1.0, samplerName: 'euler', scheduler: 'simple' }
    : { steps: 28, cfg: 5.0, samplerName: 'euler_ancestral', scheduler: 'simple' }

  // RS regional sampling is only for a real character LoRA (girl region isolation).
  // Prompt-anchor identities have no LoRA to isolate; sending them through RS duplicated
  // partners and swallowed pose tags, so they use the single-pass hetero guard instead.
  // RS hetero regional disabled: solo rows drop the pose; shared action rows summon extra partners.
  // Hetero scenes always use the single-pass hetero guard (anchored girl + locked male + actions at end).
  const useRegional = false
  if (useRegional) {
    const globalLoras = loraChain.filter((lora) => lora.slot !== 'character')
    return composeRegionalGeneration({
      requestText,
      selected,
      loraChain,
      turbo,
      actualSeed,
      settings,
      generation: typeof generation !== 'undefined' ? generation : DEFAULT_GENERATION,
      globalLoras,
      boyAnchor: maleAnchor,
    })
  }

  const graph = {}
  graph['1'] = { class_type: 'UNETLoader', inputs: { unet_name: DEFAULT_GENERATION.model, weight_dtype: 'default' } }
  graph['3'] = { class_type: 'CLIPLoader', inputs: { clip_name: DEFAULT_GENERATION.clip, type: 'stable_diffusion', device: 'default' } }
  graph['4'] = { class_type: 'VAELoader', inputs: { vae_name: DEFAULT_GENERATION.vae } }
  graph['5'] = { class_type: 'EmptyLatentImage', inputs: { width: DEFAULT_GENERATION.width, height: DEFAULT_GENERATION.height, batch_size: 1 } }
  graph['6'] = { class_type: 'CLIPTextEncode', inputs: { text: prompt, clip: ['3', 0] } }
  graph['7'] = { class_type: 'CLIPTextEncode', inputs: { text: negativePrompt, clip: ['3', 0] } }

  let modelRef = ['1', 0]
  let nextNode = 20
  for (const lora of loraChain) {
    const nodeId = String(nextNode++)
    graph[nodeId] = {
      class_type: 'LoraLoaderModelOnly',
      inputs: { model: modelRef, lora_name: lora.filename, strength_model: lora.weight },
    }
    modelRef = [nodeId, 0]
  }
  graph['9'] = {
    class_type: 'KSampler',
    inputs: {
      model: modelRef,
      seed: actualSeed,
      steps: settings.steps,
      cfg: settings.cfg,
      sampler_name: settings.samplerName,
      scheduler: settings.scheduler,
      positive: ['6', 0],
      negative: ['7', 0],
      latent_image: ['5', 0],
      denoise: 1,
    },
  }
  graph['10'] = { class_type: 'VAEDecode', inputs: { samples: ['9', 0], vae: ['4', 0] } }
  graph['11'] = { class_type: 'SaveImage', inputs: { images: ['10', 0], filename_prefix: 'Anima/LoraPicker_gen' } }

  return {
    prompt,
    negative: negativePrompt,
    seed: actualSeed,
    turbo,
    heteroGuard: heteroGuard !== null,
    steps: settings.steps,
    cfg: settings.cfg,
    samplerName: settings.samplerName,
    scheduler: settings.scheduler,
    loras: loraChain,
    identity: identity && typeof identity === 'object' ? identity : null,
    workflow: graph,
  }
}

const EDIT_SCENE_RULES = [
  [/樱花|sakura|cherry blossom/iu, 'cherry blossom trees, outdoors, spring'],
  [/教室|classroom/iu, 'classroom'],
  [/卧室|床|bedroom/iu, 'bedroom'],
  [/客厅|living room/iu, 'living room'],
  [/浴室|bathroom/iu, 'bathroom'],
  [/海边|沙滩|beach/iu, 'beach, ocean'],
  [/森林|forest/iu, 'forest'],
  [/夜景|夜晚.*街|night.*street|霓虹/iu, 'city street at night, neon lights'],
  [/咖啡厅|咖啡馆|cafe/iu, 'cafe'],
  [/图书馆|library/iu, 'library'],
  [/神社|shrine/iu, 'shrine'],
  [/公园|park/iu, 'park'],
  [/天台|rooftop/iu, 'rooftop'],
  [/星空|starry sky/iu, 'starry sky'],
  [/夕阳|黄昏|sunset/iu, 'sunset'],
  [/雨天|下雨|雨夜|rain/iu, 'rain'],
  [/雪|snow/iu, 'snow'],
  [/花园|garden/iu, 'garden'],
  [/泳池|pool/iu, 'swimming pool'],
  [/街头|street/iu, 'street'],
  [/酒吧|bar/iu, 'bar'],
]

const EDIT_COLORS = [
  ['白色', 'white'], ['黑色', 'black'], ['红色', 'red'], ['粉色', 'pink'], ['粉红', 'pink'],
  ['蓝色', 'blue'], ['绿色', 'green'], ['黄色', 'yellow'], ['紫色', 'purple'], ['灰色', 'gray'],
  ['棕色', 'brown'], ['褐色', 'brown'], ['金色', 'gold'], ['银色', 'silver'], ['橙色', 'orange'],
]

const EDIT_CLOTHING = [
  ['宽松毛衣', 'loose sweater'], ['毛衣', 'sweater'], ['外套', 'jacket'], ['夹克', 'jacket'],
  ['连衣裙', 'dress'], ['裙子', 'skirt'], ['衬衫', 'shirt'], ['T恤', 't-shirt'], ['t恤', 't-shirt'],
  ['牛仔裤', 'jeans'], ['裤子', 'pants'], ['校服', 'school uniform'], ['水手服', 'school uniform'],
  ['和服', 'kimono'], ['女仆装', 'maid outfit'], ['护士装', 'nurse outfit'], ['泳装', 'swimsuit'],
  ['比基尼', 'bikini'], ['睡衣', 'pajamas'], ['内衣', 'lingerie'], ['丝袜', 'stockings'],
  ['过膝袜', 'thighhighs'], ['围巾', 'scarf'], ['眼镜', 'glasses'], ['帽子', 'hat'],
  ['盔甲', 'armor'], ['风衣', 'trench coat'], ['卫衣', 'hoodie'], ['礼服', 'evening gown'],
  ['校服裙', 'school uniform skirt'],
]

const EDIT_HAIR = [
  ['双马尾', 'twintails'], ['高马尾', 'ponytail'], ['马尾', 'ponytail'], ['长发', 'long hair'],
  ['短发', 'short hair'], ['卷发', 'curly hair'], ['直发', 'straight hair'], ['编发', 'braid'],
  ['麻花辫', 'braid'], ['刘海', 'bangs'], ['光头', 'bald'],
]

const EDIT_EXPR = [
  ['微笑', 'smile'], ['笑起来', 'smile'], ['笑', 'smile'], ['脸红', 'blush'], ['害羞', 'blush'],
  ['哭', 'crying'], ['生气', 'angry'], ['愤怒', 'angry'], ['惊讶', 'surprised'], ['吃惊', 'surprised'],
  ['闭眼', 'closed eyes'], ['吐舌', 'tongue out'], ['眨眼', 'wink'], ['认真', 'serious'],
]

function addUniqueToken(list, seen, value) {
  for (const raw of String(value || '').split(/\s*,\s*/u)) {
    const token = raw.trim()
    if (!token) continue
    const key = token.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    list.push(token)
  }
}

/**
 * Best-effort one-sentence edit parser: turns common Chinese edit phrases into
 * target tags and negative terms for Anima img2img. Unknown text falls back to
 * the raw sentence, which the Qwen text encoder can still use as guidance.
 */
export function translateEditInstruction(raw) {
  const text = cleanText(raw)
  const tags = []
  const negatives = []
  const seen = new Set()
  const negSeen = new Set()
  const add = (value) => addUniqueToken(tags, seen, value)
  const addNeg = (value) => addUniqueToken(negatives, negSeen, value)
  for (const [pattern, value] of EDIT_SCENE_RULES) {
    if (pattern.test(text)) add(value)
  }
  const hasCjk = /[\u3400-\u9fff]/u.test(text)
  const subject = /她|女孩|女生|少女|女主/u.test(text) ? 'girl' : (/他|男孩|男生|男主/u.test(text) ? 'boy' : null)
  let clothingEdited = false
  for (const [colorZh, colorEn] of EDIT_COLORS) {
    for (const [itemZh, itemEn] of EDIT_CLOTHING) {
      if (text.includes(colorZh + itemZh) || text.includes(colorZh + '色' + itemZh)) {
        const tag = `${colorEn} ${itemEn}`
        if (subject) add(`${subject} wearing ${tag}`)
        add(tag)
        clothingEdited = true
      }
    }
  }
  if (!clothingEdited) {
    for (const [itemZh, itemEn] of EDIT_CLOTHING) {
      if (text.includes(itemZh)) {
        if (subject) add(`${subject} wearing ${itemEn}`)
        add(itemEn)
        clothingEdited = true
      }
    }
  }
  for (const [colorZh, colorEn] of EDIT_COLORS) {
    if (new RegExp(colorZh + '色?\\s*(?:的)?\\s*(?:头发|发色|发)', 'u').test(text)) add(`${colorEn} hair`)
    if (new RegExp(colorZh + '色?\\s*(?:的)?\\s*(?:眼睛|眼眸|眼瞳|瞳色)', 'u').test(text)) add(`${colorEn} eyes`)
  }
  for (const [hairZh, hairEn] of EDIT_HAIR) {
    if (text.includes(hairZh)) add(hairEn)
  }
  for (const [exprZh, exprEn] of EDIT_EXPR) {
    if (text.includes(exprZh)) add(exprEn)
  }
  if (/清晰|高清|修复|去噪|精致|提高画质|更精细|更清楚|锐化|超分|降噪/u.test(text)) {
    add('masterpiece, best quality, best detail, sharp focus, clean lines, detailed skin')
  }
  if (/暖光|暖色|更暖|温暖/u.test(text)) add('warm lighting')
  if (/冷光|冷色|更冷/u.test(text)) add('cool lighting')
  if (/更亮|提亮|明亮/u.test(text)) add('bright lighting')
  if (/电影感|电影级|cinematic/u.test(text)) add('cinematic lighting, film grain')
  if (/水彩|watercolor/u.test(text)) add('watercolor painting')
  if (/油画|oil painting/u.test(text)) add('oil painting')
  if (/写实|realistic|photo/u.test(text)) add('realistic, photorealistic')
  // "去掉/删除/移除/不要 X" -> negative terms.
  const removeRe = /(?:去掉|去除|删除|删掉|移除|拿掉|不要|别画)([^，。；;,.!！?？]+)/gu
  for (const match of text.matchAll(removeRe)) {
    const part = match[1]
    for (const [itemZh, itemEn] of EDIT_CLOTHING) if (part.includes(itemZh)) addNeg(itemEn)
    for (const [exprZh, exprEn] of EDIT_EXPR) if (part.includes(exprZh)) addNeg(exprEn)
    if (/头发|长发|短发/.test(part)) addNeg('long hair')
    if (/水印/.test(part)) addNeg('watermark')
    if (/文字/.test(part)) addNeg('text')
    if (/背景/.test(part)) addNeg('busy background')
  }
  if (!hasCjk && tags.length === 0) add(text)
  return { tags, negatives, hasCjk }
}

/** Build one Anima img2img edit workflow; character LoRA is intentionally skipped so identity stays with the source image. */
export function composeEditGeneration({ instruction, items, active, seed, strength, inputFilename, optimizedPrompt = null, optimizedNegative = null, localInpaint = false, maskFilename = null }) {
  const editInstruction = cleanText(instruction)
  if (!editInstruction) throw new LoraStoreError('empty-request', 400, '请先写一句话说明想怎么改图，再点开始改图。')
  // Local masks cover a much smaller area than whole-image img2img, so map the
  // familiar "改动幅度" slider to a stronger local denoise: 0.35→0.69, 0.55→0.77, 0.80→0.87.
  const requestedStrength = Number.isFinite(Number(strength)) ? Number(strength) : 0.55
  const level = localInpaint
    ? Math.min(0.92, Math.max(0.62, 0.55 + requestedStrength * 0.4))
    : Math.min(0.85, Math.max(0.2, requestedStrength))
  if (localInpaint && (typeof maskFilename !== 'string' || maskFilename.trim() === '')) {
    throw new LoraStoreError('edit-mask-missing', 400, '局部重绘缺少自动蒙版文件。')
  }
  const byName = new Map((Array.isArray(items) ? items : []).map((item) => [item.filename, item]))
  const selectionFor = (slot) => {
    const chosen = active && typeof active === 'object' ? active[slot] : null
    if (!chosen || typeof chosen.filename !== 'string') return null
    const item = byName.get(chosen.filename)
    if (!item) return null
    const weight = typeof chosen.weight === 'number' && Number.isFinite(chosen.weight) ? chosen.weight : null
    return { slot, item, weight }
  }
  // Editing must never apply (or change) the active character LoRA; only the
  // style and accelerator slots are reused, keeping the source person's identity.
  const selected = { style: selectionFor('style'), accelerator: selectionFor('accelerator') }
  const turbo = selected.accelerator !== null && isTurbo(selected.accelerator.item)
  const translated = translateEditInstruction(editInstruction)
  const colorChangeIntent = /(发色|瞳色|眼睛颜色|头发的颜色|头发颜色|染发|美瞳|hair\s*color|eye\s*color|(?:蓝|白|金|红|粉|紫|银|黑|棕|绿|灰)色?(?:的)?(?:头发|发丝|眼睛|瞳孔|眼瞳))/iu.test(editInstruction)
  const expressionEditIntent = !colorChangeIntent && /(表情|神态|眼神|微笑|笑|脸红|害羞|撩|凝视|眨眼|嘴|嘴角|吐舌|睁眼|闭眼|眯眼|挑眉|皱眉|眉毛|半睁|bedroom eyes|seductive|smirk|blush|expression|gaze)/iu.test(editInstruction)
  const target = typeof optimizedPrompt === 'string' && optimizedPrompt.trim() !== ''
    ? optimizedPrompt.trim()
    : (translated.tags.length > 0 ? translated.tags.join(', ') : editInstruction)
  const promptParts = [
    turbo ? TURBO_PREFIX : QUALITY_PREFIX,
    firstTrigger(selected.style?.item),
    target,
    localInpaint ? 'same character, consistent identity, seamless edges, natural blend, realistic lighting continuity' : 'same character, same pose, same composition, keep original face',
    expressionEditIntent ? 'same hair color, same eye color, keep original color palette' : null,
    turbo ? null : 'masterpiece, best quality',
  ].filter(Boolean)
  const merged = []
  const seen = new Set()
  for (const part of promptParts) {
    for (const rawTag of String(part || '').split(/\s*,\s*/u)) {
      const tag = rawTag.trim()
      if (!tag) continue
      const key = tag.toLowerCase()
      if (seen.has(key)) continue
      seen.add(key)
      merged.push(tag)
    }
  }
  const prompt = merged.join(', ')
  const negParts = [
    'worst quality, low quality, blurry, jpeg artifacts, bad anatomy, bad hands, extra fingers, deformed face, different character, different face, cloned face, watermark, text',
    ...translated.negatives,
    ...(expressionEditIntent ? ['different hair color', 'different eye color', 'hair color shift', 'eye color shift', 'color cast'] : []),
    typeof optimizedNegative === 'string' ? optimizedNegative.trim() : '',
  ].filter(Boolean)
  const negative = negParts.join(', ')
  const actualSeed = Number.isInteger(seed) ? seed : randomInt(0, 2 ** 31 - 1)
  const loraChain = []
  for (const slot of ['accelerator', 'style']) {
    const entry = selected[slot]
    if (!entry) continue
    const weight = entry.weight !== null ? entry.weight : (typeof entry.item.weight === 'number' ? entry.item.weight : 1)
    loraChain.push({ slot, filename: entry.item.filename, title: entry.item.title || entry.item.filename, weight })
  }
  const settings = turbo
    ? { steps: 10, cfg: 1.0, samplerName: 'euler', scheduler: 'simple' }
    : { steps: 28, cfg: 5.0, samplerName: 'euler_ancestral', scheduler: 'simple' }
  const graph = {}
  graph['1'] = { class_type: 'UNETLoader', inputs: { unet_name: DEFAULT_GENERATION.model, weight_dtype: 'default' } }
  graph['3'] = { class_type: 'CLIPLoader', inputs: { clip_name: DEFAULT_GENERATION.clip, type: 'stable_diffusion', device: 'default' } }
  graph['4'] = { class_type: 'VAELoader', inputs: { vae_name: DEFAULT_GENERATION.vae } }
  graph['12'] = { class_type: 'LoadImage', inputs: { image: inputFilename } }
  graph['14'] = { class_type: 'ImageScaleToMaxDimension', inputs: { image: ['12', 0], upscale_method: 'lanczos', largest_size: 1216 } }
  graph['13'] = { class_type: 'VAEEncode', inputs: { pixels: ['14', 0], vae: ['4', 0] } }
  let samplerLatentRef = ['13', 0]
  let localMaskRef = null
  if (localInpaint) {
    // One-click auto-local edit: white mask pixels are repainted, everything else is restored.
    // IDs 30+ so dynamic LoRA nodes (20,21,22) can never overwrite these nodes.
    graph['30'] = { class_type: 'LoadImageMask', inputs: { image: maskFilename, channel: 'red' } }
    graph['31'] = { class_type: 'MaskToImage', inputs: { mask: ['30', 0] } }
    graph['32'] = { class_type: 'ImageScaleToMaxDimension', inputs: { image: ['31', 0], upscale_method: 'bilinear', largest_size: 1216 } }
    graph['33'] = { class_type: 'ImageToMask', inputs: { image: ['32', 0], channel: 'red' } }
    graph['34'] = { class_type: 'GrowMask', inputs: { mask: ['33', 0], expand: 8, tapered_corners: true } }
    graph['35'] = { class_type: 'FeatherMask', inputs: { mask: ['34', 0], left: 10, top: 10, right: 10, bottom: 10 } }
    localMaskRef = ['35', 0]
    graph['36'] = { class_type: 'SetLatentNoiseMask', inputs: { samples: ['13', 0], mask: localMaskRef } }
    samplerLatentRef = ['36', 0]
  }
  graph['6'] = { class_type: 'CLIPTextEncode', inputs: { text: prompt, clip: ['3', 0] } }
  graph['7'] = { class_type: 'CLIPTextEncode', inputs: { text: negative, clip: ['3', 0] } }
  let modelRef = ['1', 0]
  let nextNode = 20
  for (const lora of loraChain) {
    const nodeId = String(nextNode++)
    graph[nodeId] = {
      class_type: 'LoraLoaderModelOnly',
      inputs: { model: modelRef, lora_name: lora.filename, strength_model: lora.weight },
    }
    modelRef = [nodeId, 0]
  }
  graph['9'] = {
    class_type: 'KSampler',
    inputs: {
      model: modelRef,
      seed: actualSeed,
      steps: settings.steps,
      cfg: settings.cfg,
      sampler_name: settings.samplerName,
      scheduler: settings.scheduler,
      positive: ['6', 0],
      negative: ['7', 0],
      latent_image: samplerLatentRef,
      denoise: level,
    },
  }
  graph['10'] = { class_type: 'VAEDecode', inputs: { samples: ['9', 0], vae: ['4', 0] } }
  let finalImageRef = ['10', 0]
  if (localInpaint) {
    graph['37'] = { class_type: 'ImageCompositeMasked', inputs: { destination: ['14', 0], source: ['10', 0], x: 0, y: 0, resize_source: false, mask: localMaskRef } }
    finalImageRef = ['37', 0]
  }
  graph['11'] = { class_type: 'SaveImage', inputs: { images: finalImageRef, filename_prefix: localInpaint ? 'Anima/LuAutoLocalEdit' : 'Anima/LuEdit' } }
  return {
    prompt,
    negative,
    seed: actualSeed,
    turbo,
    mode: 'edit',
    localInpaint: localInpaint === true,
    editInstruction,
    strength: level,
    steps: settings.steps,
    cfg: settings.cfg,
    samplerName: settings.samplerName,
    scheduler: settings.scheduler,
    loras: loraChain,
    workflow: graph,
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function imageMime(filename) {
  return MIME[path.extname(filename).toLowerCase()] || 'application/octet-stream'
}

function publicJob(job) {
  return {
    id: job.id,
    status: job.status,
    phase: job.phase,
    createdAt: job.createdAt,
    finishedAt: job.finishedAt || null,
    promptId: job.promptId || null,
    text: job.text,
    prompt: job.prompt,
    negative: job.negative,
    seed: job.seed,
    steps: job.steps,
    cfg: job.cfg,
    sampler: job.sampler,
    scheduler: job.scheduler,
    width: job.width,
    height: job.height,
    turbo: job.turbo,
    heteroGuard: job.heteroGuard === true,
    mode: job.mode === 'edit' ? 'edit' : 'generate',
    regional: job.regional === true,
    localInpaint: job.localInpaint === true,
    autoMask: job.autoMask && typeof job.autoMask === 'object' ? job.autoMask : null,
    editInstruction: typeof job.editInstruction === 'string' ? job.editInstruction : null,
    strength: typeof job.strength === 'number' ? job.strength : null,
    optimizedText: typeof job.optimizedText === 'string' ? job.optimizedText : null,
    optimizedNegative: typeof job.optimizedNegative === 'string' ? job.optimizedNegative : null,
    optimization: job.optimization && typeof job.optimization === 'object' ? job.optimization : null,
    identity: job.identity && typeof job.identity === 'object' ? job.identity : null,
    loras: job.loras,
    images: job.images.map((image, index) => ({
      index,
      filename: image.filename,
      url: `${API_BASE}/generated-image?job=${encodeURIComponent(job.id)}&index=${index}`,
      downloadUrl: `${API_BASE}/generated-image?job=${encodeURIComponent(job.id)}&index=${index}&download=1`,
      downloadName: downloadFilename(job.finishedAt || job.createdAt, index, path.extname(image.filename)),
    })),
    error: job.error || null,
  }
}

/** Submit one Anima txt2img job to the local ComfyUI and keep its progress/result in memory. */
export class ComfyGenerator {
  constructor({ baseUrl, loraStore, historyStore = null, characterStore = null, outputDir, tempDir, lastResultFile, optimizer = null, launcher = null, autoStartComfy = true, comfyDir, comfyPython, comfyLogFile, comfyStartupTimeoutMs, ...rest } = {}) {
    this.baseUrl = String(baseUrl || DEFAULT_GENERATION.comfyUrl).replace(/\/+$/u, '')
    let parsedBase
    try { parsedBase = new URL(this.baseUrl) } catch { throw new Error('ComfyUI URL is invalid') }
    if (parsedBase.protocol !== 'http:' || !['127.0.0.1', 'localhost', '::1', '[::1]'].includes(parsedBase.hostname)) {
      throw new Error('ComfyUI URL must be a loopback HTTP address')
    }
    this.loraStore = loraStore
    this.historyStore = historyStore
    this.characterStore = characterStore
    this.outputDir = path.resolve(outputDir || DEFAULT_GENERATION.outputDir)
    this.tempDir = path.resolve(tempDir || DEFAULT_GENERATION.tempDir)
    this.lastResultFile = lastResultFile === undefined ? DEFAULT_GENERATION.lastResultFile : lastResultFile
    this.jobs = new Map()
    this.activeJobId = null
    this.optimizer = optimizer
    this.launcher = launcher || new ComfyLauncher({
      baseUrl: this.baseUrl,
      autoStart: autoStartComfy,
      comfyDir,
      pythonPath: comfyPython,
      logFile: comfyLogFile,
      startupTimeoutMs: comfyStartupTimeoutMs,
    })
    this._fixedSeed = Number.isInteger(rest.seed) ? rest.seed : undefined
  }

  async start(rawText, options = {}) {
    const text = cleanText(rawText)
    if (!text) throw new LoraStoreError('empty-request', 400, '请先输入你的画面需求，再点一键生成。')
    if (this.activeJobId !== null) {
      const current = this.jobs.get(this.activeJobId)
      if (current && (current.status === 'queued' || current.status === 'running')) {
        throw new LoraStoreError('generate-busy', 409, '上一张还在生成中，请等它完成后再点。')
      }
      this.activeJobId = null
    }
    if (!this.loraStore) throw new LoraStoreError('generate-unavailable', 503, '生成服务未就绪。')
    let comfyReady = null
    if (this.launcher) {
      comfyReady = this.launcher.ensureRunning()
      comfyReady.catch(() => {})
    }
    if (!this.optimizer || typeof this.optimizer.optimizeGeneration !== 'function') {
      throw new LoraStoreError('optimizer-unavailable', 503, '提示词优化服务未就绪，未提交到 ComfyUI。')
    }
    let optimized
    try {
      optimized = await this.optimizer.optimizeGeneration(text)
    } catch (error) {
      if (error instanceof LoraStoreError) throw error
      throw new LoraStoreError('prompt-optimize-failed', 502, `提示词优化失败，未提交到 ComfyUI：${error?.message || error}`)
    }
    let optimizedText = cleanText(optimized && optimized.prompt)
    if (!optimizedText) throw new LoraStoreError('optimizer-invalid', 502, '提示词优化模型没有返回有效提示词，未提交到 ComfyUI。')
    const inventory = await this.loraStore.inventory()
    if (comfyReady) await comfyReady
    let identity = null
    if (this.characterStore && typeof this.characterStore.resolveIdentity === 'function') {
      try { identity = await this.characterStore.resolveIdentity({ inventory }) } catch { identity = null }
    }
    if (identity && identity.kind === 'prompt') {
      // Post-optimization guard: keep the LLM from overriding the anchored hair/eye/hair-length tags.
      const guarded = applyAnchorGuard(optimizedText, identity)
      if (guarded) optimizedText = guarded
    }
    const wantRegional = !options || options.regional !== false
    const boyAnchor = cleanBoyAnchor(options && options.boyAnchor)
    const composeOptions = {
      text: optimizedText,
      items: inventory.items,
      active: inventory.active,
      seed: this._fixedSeed,
      identity,
      boyAnchor,
    }
    let plan = composeGeneration({ ...composeOptions, regional: wantRegional })
    if (plan.regional === true && !(await this._hasRegionalNodes())) {
      // RS MultiCharacter Sampler is not installed: fall back to the classic single-model workflow.
      plan = composeGeneration({ ...composeOptions, regional: false })
    }
    const id = randomUUID()
    const job = {
      id,
      status: 'queued',
      phase: '排队中',
      createdAt: new Date().toISOString(),
      finishedAt: null,
      promptId: null,
      text,
      optimizedText,
      optimization: { provider: optimized.provider || null, model: optimized.model || null },
      identity,
      prompt: plan.prompt,
      negative: plan.negative,
      seed: plan.seed,
      steps: plan.steps,
      cfg: plan.cfg,
      sampler: plan.samplerName,
      scheduler: plan.scheduler,
      width: plan.width || DEFAULT_GENERATION.width,
      height: plan.height || DEFAULT_GENERATION.height,
      turbo: plan.turbo,
      heteroGuard: plan.heteroGuard === true,
      regional: plan.regional === true,
      loras: plan.loras,
      images: [],
      error: null,
    }
    this.jobs.set(id, job)
    this.activeJobId = id
    this._pruneJobs()
    this._run(job, plan.workflow)
    return id
  }

  getJob(id) {
    const job = this.jobs.get(id)
    return job ? publicJob(job) : null
  }

  /** The generation currently queued/running on this server, if any. Lets a remounted panel resume it. */
  getActiveJob() {
    if (this.activeJobId === null) return null
    const job = this.jobs.get(this.activeJobId)
    if (!job || (job.status !== 'queued' && job.status !== 'running')) return null
    return publicJob(job)
  }

  /** Start an Anima img2img edit from a source image buffer. */
  async startEdit({ inputData, inputExt = '.png', inputFilename = '', instruction, strength } = {}) {
    const text = cleanText(instruction)
    if (!text) throw new LoraStoreError('empty-request', 400, '请先写一句话说明想怎么改图，再点开始改图。')
    if (!Buffer.isBuffer(inputData) || inputData.length === 0) {
      throw new LoraStoreError('edit-no-image', 400, '请先选择历史图片或上传一张要改的图片。')
    }
    if (this.activeJobId !== null) {
      const current = this.jobs.get(this.activeJobId)
      if (current && (current.status === 'queued' || current.status === 'running')) {
        throw new LoraStoreError('generate-busy', 409, '上一张还在生成/修改中，请等它完成后再点。')
      }
      this.activeJobId = null
    }
    if (!this.loraStore) throw new LoraStoreError('generate-unavailable', 503, '生成服务未就绪。')
    let comfyReady = null
    if (this.launcher) {
      comfyReady = this.launcher.ensureRunning()
      comfyReady.catch(() => {})
    }
    if (!this.optimizer || typeof this.optimizer.optimizeEdit !== 'function') {
      throw new LoraStoreError('optimizer-unavailable', 503, '提示词优化服务未就绪，未提交到 ComfyUI。')
    }
    const hints = translateEditInstruction(text)
    let optimized
    try {
      optimized = await this.optimizer.optimizeEdit(text, { hints })
    } catch (error) {
      if (error instanceof LoraStoreError) throw error
      throw new LoraStoreError('prompt-optimize-failed', 502, `提示词优化失败，未提交到 ComfyUI：${error?.message || error}`)
    }
    const optimizedPrompt = cleanText(optimized && optimized.prompt)
    const optimizedNegative = cleanText(optimized && optimized.negative)
    if (!optimizedPrompt) throw new LoraStoreError('optimizer-invalid', 502, '提示词优化模型没有返回有效的改图提示词，未提交到 ComfyUI。')
    const id = randomUUID()
    const ext = /^\.(png|jpe?g|webp)$/iu.test(inputExt) ? inputExt.toLowerCase() : '.png'
    const uploadName = `lu_edit_${id}${ext === '.jpeg' ? '.jpg' : ext}`
    const inputDir = path.join(path.dirname(this.outputDir), 'input')
    await fs.mkdir(inputDir, { recursive: true })
    await fs.writeFile(path.join(inputDir, uploadName), inputData)
    // One-click edit now paints the target mask automatically from the instruction.
    let maskFilename = null
    let localInpaint = false
    let autoMask = null
    try {
      const maskOutName = `lu_auto_mask_${id}.png`
      const detected = await detectAutoEditMask({
        imagePath: path.join(inputDir, uploadName),
        instruction: text,
        outPath: path.join(inputDir, maskOutName),
      })
      autoMask = {
        mode: detected.mode,
        regions: Array.isArray(detected.regions) ? detected.regions : [],
        label: detected.label || '整图改图',
        painted: detected.painted || 0,
        boxes: Array.isArray(detected.boxes) ? detected.boxes : [],
      }
      if (detected.mode === 'local' && detected.maskFile) {
        maskFilename = maskOutName
        localInpaint = true
      }
    } catch (error) {
      autoMask = { mode: 'global', regions: [], label: '整图改图（自动蒙版失败，已回退整图）', painted: 0, error: error?.message || String(error) }
    }
    const inventory = await this.loraStore.inventory()
    const plan = composeEditGeneration({
      instruction: text,
      items: inventory.items,
      active: inventory.active,
      seed: this._fixedSeed,
      strength,
      inputFilename: uploadName,
      optimizedPrompt,
      optimizedNegative,
      localInpaint,
      maskFilename,
    })
    if (comfyReady) await comfyReady
    const job = {
      id,
      status: 'queued',
      phase: '排队中',
      createdAt: new Date().toISOString(),
      finishedAt: null,
      promptId: null,
      text,
      optimizedText: optimizedPrompt,
      optimizedNegative,
      optimization: { provider: optimized.provider || null, model: optimized.model || null },
      prompt: plan.prompt,
      negative: plan.negative,
      seed: plan.seed,
      steps: plan.steps,
      cfg: plan.cfg,
      sampler: plan.samplerName,
      scheduler: plan.scheduler,
      width: null,
      height: null,
      turbo: plan.turbo,
      heteroGuard: false,
      mode: 'edit',
      localInpaint: plan.localInpaint === true,
      autoMask,
      editInstruction: text,
      strength: plan.strength,
      sourceName: inputFilename || uploadName,
      loras: plan.loras,
      images: [],
      error: null,
    }
    this.jobs.set(id, job)
    this.activeJobId = id
    this._pruneJobs()
    this._run(job, plan.workflow)
    return id
  }

  async image(jobId, index) {
    const job = this.jobs.get(jobId)
    const image = job && Number.isInteger(index) ? job.images[index] : null
    if (!image) throw new LoraStoreError('not-found', 404, '找不到这张生成结果，请重新生成。')
    let data
    try {
      data = await fs.readFile(image.absolutePath)
    } catch {
      throw new LoraStoreError('not-found', 404, '生成结果文件已不存在，请重新生成。')
    }
    return {
      data: stripImageMetadata(data),
      filename: image.filename,
      mime: imageMime(image.filename),
      downloadName: downloadFilename(job.finishedAt || job.createdAt, index, path.extname(image.filename)),
    }
  }

  _pruneJobs() {
    if (this.jobs.size <= 12) return
    for (const [id, job] of this.jobs) {
      if (this.jobs.size <= 12) break
      if (id === this.activeJobId) continue
      if (job.status === 'queued' || job.status === 'running') continue
      this.jobs.delete(id)
    }
  }

  async _hasRegionalNodes() {
    const now = Date.now()
    if (this._regionalNodeCache && now - this._regionalNodeCache.at < 30000) return this._regionalNodeCache.value
    let value = false
    try {
      const info = await this._request('/object_info/RSMultiCharacterProgressiveSampler', { method: 'GET' }, 8000)
      value = Boolean(info && typeof info === 'object' && info.RSMultiCharacterProgressiveSampler)
    } catch {
      value = false
    }
    this._regionalNodeCache = { value, at: Date.now() }
    return value
  }

  async _run(job, workflow) {
    try {
      job.status = 'running'
      job.phase = '正在提交到 ComfyUI'
      const submitted = await this._request('/prompt', {
        method: 'POST',
        body: JSON.stringify({ prompt: workflow, client_id: 'dsh-lora-picker' }),
      }, 25000)
      if (!submitted || typeof submitted.prompt_id !== 'string' || submitted.prompt_id === '') {
        const detail = submitted && submitted.error ? JSON.stringify(submitted.error).slice(0, 300) : ''
        throw new LoraStoreError('comfy-error', 502, 'ComfyUI 没有返回任务编号。' + (detail ? ' ' + detail : ''))
      }
      job.promptId = submitted.prompt_id
      job.phase = 'ComfyUI 正在生成'
      const images = await this._waitForImages(job.promptId, 300000)
      job.images = images.map((image) => ({
        filename: image.filename,
        subfolder: image.subfolder || '',
        absolutePath: image.absolutePath,
      }))
      job.status = 'done'
      job.phase = '生成完成'
      job.finishedAt = new Date().toISOString()
      if (this.historyStore) {
        try {
          await this.historyStore.add(job)
        } catch {
          // A history write failure must not hide a successfully generated image.
        }
      }
      await this._writeLastResult(job)
    } catch (error) {
      job.status = 'error'
      job.phase = '生成失败'
      job.finishedAt = new Date().toISOString()
      job.error = {
        code: error && typeof error.code === 'string' ? error.code : 'generate-failed',
        message: error && error.message ? String(error.message) : '生成失败，请稍后重试。',
      }
    } finally {
      if (this.activeJobId === job.id) this.activeJobId = null
    }
  }

  async _request(endpoint, options, timeoutMs) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeoutMs)
    let response
    try {
      try {
        response = await fetch(this.baseUrl + endpoint, {
          ...options,
          headers: { 'Content-Type': 'application/json', ...(options && options.headers ? options.headers : {}) },
          signal: controller.signal,
        })
      } catch (error) {
        if (error && error.name === 'AbortError') {
          throw new LoraStoreError('comfy-timeout', 504, 'ComfyUI 响应超时，请稍后重试。')
        }
        throw new LoraStoreError('comfy-unavailable', 502, '连不上 ComfyUI（127.0.0.1:8188）。请先启动 ComfyUI，再点一键生成。')
      }
      const bodyText = await response.text()
      let payload = null
      try { payload = bodyText ? JSON.parse(bodyText) : null } catch { payload = bodyText }
      if (!response.ok) {
        let detail = ''
        if (payload && typeof payload === 'object') {
          if (typeof payload.error === 'string') detail = payload.error
          else if (payload.error) detail = JSON.stringify(payload.error)
          else if (payload.message) detail = String(payload.message)
        } else if (typeof payload === 'string') detail = payload
        throw new LoraStoreError('comfy-error', 502, `ComfyUI 返回错误（${response.status}）${detail ? '：' + detail.slice(0, 400) : ''}`)
      }
      return payload
    } finally {
      clearTimeout(timer)
    }
  }

  async _waitForImages(promptId, timeoutMs) {
    const deadline = Date.now() + timeoutMs
    while (Date.now() < deadline) {
      const history = await this._request('/history/' + encodeURIComponent(promptId), { method: 'GET' }, 15000)
      const entry = history && typeof history === 'object' ? history[promptId] : null
      if (entry) {
        const status = entry.status && typeof entry.status === 'object' ? entry.status : null
        if (status && status.status_str === 'error') {
          throw new LoraStoreError('comfy-error', 502, 'ComfyUI 生成过程中报错了，请检查模型是否齐全。')
        }
        const outputs = entry.outputs && typeof entry.outputs === 'object' ? entry.outputs : {}
        const found = []
        for (const nodeOutput of Object.values(outputs)) {
          if (!nodeOutput || !Array.isArray(nodeOutput.images)) continue
          for (const image of nodeOutput.images) {
            if (!image || typeof image.filename !== 'string') continue
            const baseDir = image.type === 'temp' ? this.tempDir : this.outputDir
            const absolutePath = path.resolve(baseDir, image.subfolder || '', image.filename)
            const relative = path.relative(baseDir, absolutePath)
            if (relative.startsWith('..') || path.isAbsolute(relative)) continue
            found.push({ filename: image.filename, subfolder: image.subfolder || '', absolutePath })
          }
          if (found.length > 0) break
        }
        if (found.length > 0) return found
        if (status && status.completed === true) {
          throw new LoraStoreError('no-result', 502, 'ComfyUI 任务结束了，但没有返回图片。')
        }
      }
      await sleep(1200)
    }
    throw new LoraStoreError('comfy-timeout', 504, '生成超时（超过 5 分钟），请重试或检查 ComfyUI。')
  }

  async _writeLastResult(job) {
    if (!this.lastResultFile) return
    try {
      const record = {
        ...publicJob(job),
        savedFiles: job.images.map((image) => image.absolutePath),
      }
      await fs.mkdir(path.dirname(this.lastResultFile), { recursive: true })
      await fs.writeFile(this.lastResultFile, JSON.stringify(record, null, 2) + '\n', 'utf8')
    } catch {
      // The generation result itself is still available in memory and in ComfyUI's output folder.
    }
  }
}
