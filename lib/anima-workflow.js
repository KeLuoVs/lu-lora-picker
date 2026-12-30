/**
 * The one canonical Anima txt2img graph, shared by the runtime, the setup agent,
 * the bundled templates and their tests. No React / ComfyUI imports: pure data.
 */
export const ANIMA_BASE_MODEL = 'anima-base-v1.0.safetensors'
export const ANIMA_CLIP_MODEL = 'qwen_3_06b_base.safetensors'
export const ANIMA_VAE_MODEL = 'qwen_image_vae.safetensors'

export const ANIMA_BASE_SETTINGS = Object.freeze({
  steps: 28, cfg: 5.0, samplerName: 'euler_ancestral', scheduler: 'simple',
})
export const ANIMA_TURBO_SETTINGS = Object.freeze({
  steps: 10, cfg: 1.0, samplerName: 'euler', scheduler: 'simple',
})
export const ANIMA_NEGATIVE = 'worst quality, low quality, score_1, blurry, jpeg artifacts, bad anatomy, bad hands, extra fingers, deformed face, watermark, text, multiple girls'

/** Fixed values used only by the deployed no-LoRA smoke workflow. */
export const CANONICAL_BASE = Object.freeze({
  model: ANIMA_BASE_MODEL,
  clip: ANIMA_CLIP_MODEL,
  vae: ANIMA_VAE_MODEL,
  width: 832,
  height: 1216,
  seed: 20260170,
  positive: 'masterpiece, best quality, score_7, 1girl, solo, upper body, long hair, gentle smile, looking at viewer, blue sky, soft light',
  negative: ANIMA_NEGATIVE,
  filenamePrefix: 'Anima/LoraPicker_BaseCheck',
})

/**
 * API-format graph. `loras` is the runtime's accelerator -> character -> style
 * model-only chain. An empty chain is the canonical base workflow.
 */
export function buildAnimaClassicWorkflow({
  model, clip, vae, width, height, seed, steps, cfg, samplerName, scheduler,
  positive, negative, loras = [], filenamePrefix = 'Anima/LoraPicker_gen',
}) {
  const graph = {}
  graph['1'] = { class_type: 'UNETLoader', inputs: { unet_name: model, weight_dtype: 'default' } }
  graph['3'] = { class_type: 'CLIPLoader', inputs: { clip_name: clip, type: 'stable_diffusion', device: 'default' } }
  graph['4'] = { class_type: 'VAELoader', inputs: { vae_name: vae } }
  graph['5'] = { class_type: 'EmptyLatentImage', inputs: { width, height, batch_size: 1 } }
  graph['6'] = { class_type: 'CLIPTextEncode', inputs: { text: positive, clip: ['3', 0] } }
  graph['7'] = { class_type: 'CLIPTextEncode', inputs: { text: negative, clip: ['3', 0] } }
  let modelRef = ['1', 0]
  let nextNode = 20
  for (const lora of loras) {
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
      model: modelRef, seed, steps, cfg, sampler_name: samplerName, scheduler,
      positive: ['6', 0], negative: ['7', 0], latent_image: ['5', 0], denoise: 1,
    },
  }
  graph['10'] = { class_type: 'VAEDecode', inputs: { samples: ['9', 0], vae: ['4', 0] } }
  graph['11'] = { class_type: 'SaveImage', inputs: { images: ['10', 0], filename_prefix: filenamePrefix } }
  return graph
}

export function canonicalBaseParams(overrides = {}) {
  return { ...CANONICAL_BASE, ...ANIMA_BASE_SETTINGS, ...overrides }
}

/** API template: the exact object accepted under POST /prompt {prompt: ...}. */
export function buildCanonicalBaseApi(overrides = {}) {
  return buildAnimaClassicWorkflow(canonicalBaseParams(overrides))
}

/**
 * ComfyUI frontend (LiteGraph) graph for the same canonical base. Node ids,
 * widgets and links mirror buildCanonicalBaseApi. No random control, no LoRAs.
 */
export function buildCanonicalBaseUi(overrides = {}) {
  const p = canonicalBaseParams(overrides)
  const input = (name, type) => ({ name, type, link: null })
  const output = (name, type, links, slot = 0) => ({ name, type, links, slot_index: slot })
  const extra = { ds: { scale: 1, offset: [0, 0] } }
  const nodes = [
    { id: 1, type: 'UNETLoader', pos: [40, 120], size: [310, 82], flags: {}, order: 0, mode: 0,
      inputs: [], outputs: [output('MODEL', 'MODEL', [1])], properties: { 'Node name for S&R': 'UNETLoader' }, widgets_values: [p.model, 'default'] },
    { id: 3, type: 'CLIPLoader', pos: [40, 240], size: [310, 106], flags: {}, order: 1, mode: 0,
      inputs: [], outputs: [output('CLIP', 'CLIP', [2, 3])], properties: { 'Node name for S&R': 'CLIPLoader' }, widgets_values: [p.clip, 'stable_diffusion', 'default'] },
    { id: 4, type: 'VAELoader', pos: [40, 386], size: [310, 58], flags: {}, order: 2, mode: 0,
      inputs: [], outputs: [output('VAE', 'VAE', [7])], properties: { 'Node name for S&R': 'VAELoader' }, widgets_values: [p.vae] },
    { id: 5, type: 'EmptyLatentImage', pos: [40, 484], size: [310, 106], flags: {}, order: 3, mode: 0,
      inputs: [], outputs: [output('LATENT', 'LATENT', [6])], properties: { 'Node name for S&R': 'EmptyLatentImage' }, widgets_values: [p.width, p.height, 1] },
    { id: 6, type: 'CLIPTextEncode', pos: [400, 120], size: [420, 180], flags: {}, order: 4, mode: 0,
      inputs: [input('clip', 'CLIP')], outputs: [output('CONDITIONING', 'CONDITIONING', [4])], properties: { 'Node name for S&R': 'CLIPTextEncode' }, widgets_values: [p.positive] },
    { id: 7, type: 'CLIPTextEncode', pos: [400, 340], size: [420, 140], flags: {}, order: 5, mode: 0,
      inputs: [input('clip', 'CLIP')], outputs: [output('CONDITIONING', 'CONDITIONING', [5])], properties: { 'Node name for S&R': 'CLIPTextEncode' }, widgets_values: [p.negative] },
    { id: 9, type: 'KSampler', pos: [880, 120], size: [315, 262], flags: {}, order: 6, mode: 0,
      inputs: [input('model', 'MODEL'), input('positive', 'CONDITIONING'), input('negative', 'CONDITIONING'), input('latent_image', 'LATENT')],
      outputs: [output('LATENT', 'LATENT', [8])], properties: { 'Node name for S&R': 'KSampler' }, widgets_values: [p.seed, 'fixed', p.steps, p.cfg, p.samplerName, p.scheduler, p.denoise ?? 1] },
    { id: 10, type: 'VAEDecode', pos: [1240, 120], size: [210, 46], flags: {}, order: 7, mode: 0,
      inputs: [input('samples', 'LATENT'), input('vae', 'VAE')], outputs: [output('IMAGE', 'IMAGE', [9])], properties: { 'Node name for S&R': 'VAEDecode' }, widgets_values: [] },
    { id: 11, type: 'SaveImage', pos: [1240, 220], size: [420, 460], flags: {}, order: 8, mode: 0,
      inputs: [input('images', 'IMAGE')], outputs: [], properties: { 'Node name for S&R': 'SaveImage' }, widgets_values: [p.filenamePrefix] },
  ]
  const links = [
    [1, 1, 0, 9, 0, 'MODEL'],
    [2, 3, 0, 6, 0, 'CLIP'],
    [3, 3, 0, 7, 0, 'CLIP'],
    [4, 6, 0, 9, 1, 'CONDITIONING'],
    [5, 7, 0, 9, 2, 'CONDITIONING'],
    [6, 5, 0, 9, 3, 'LATENT'],
    [7, 4, 0, 10, 1, 'VAE'],
    [8, 9, 0, 10, 0, 'LATENT'],
    [9, 10, 0, 11, 0, 'IMAGE'],
  ]
  // Attach destination link ids, as the frontend serializer does.
  const byId = new Map(nodes.map((n) => [n.id, n]))
  for (const [id, , , to, slot] of links) byId.get(to).inputs[slot].link = id
  return { last_node_id: 11, last_link_id: 9, nodes, links, groups: [], config: {}, extra, version: 0.4 }
}

/** Structural/class-independent comparison of a graph to the canonical base. */
export function matchesCanonicalBase(graph, overrides = {}) {
  return stable(graph) === stable(buildCanonicalBaseApi(overrides))
}

export function canonicalWorkflowFiles(overrides = {}) {
  return {
    'anima-base.api.json': JSON.stringify(buildCanonicalBaseApi(overrides), null, 2) + '\n',
    'anima-base.ui.json': JSON.stringify(buildCanonicalBaseUi(overrides), null, 2) + '\n',
  }
}

function stable(value) {
  if (Array.isArray(value)) return '[' + value.map(stable).join(',') + ']'
  if (value && typeof value === 'object') return '{' + Object.keys(value).sort().map((k) => JSON.stringify(k) + ':' + stable(value[k])).join(',') + '}'
  return JSON.stringify(value)
}
