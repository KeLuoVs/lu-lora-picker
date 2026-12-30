import path from 'node:path'
import { API_BASE, LoraStore } from './lib/store.js'
import { getConfig } from './lib/config.js'
import { createLoraApiHandler } from './lib/http.js'
import { ComfyGenerator } from './lib/generate.js'
import { HistoryStore } from './lib/history.js'
import { TagStore } from './lib/tags.js'
import { openLocalFolder } from './lib/folders.js'
import { PromptOptimizer } from './lib/optimize.js'
import { MobileServer } from './lib/mobile.js'
import { CharacterStore, V6_SOURCE_CANDIDATES } from './lib/characters.js'

/** The panel's local API is hosted by the active browser-facing web server. */
export const inject = ['webServer', 'llm', 'agentDefaultModel']

export function apply(ctx) {
  const config = getConfig()
  if (config.configError) console.warn('[lora-picker] config warning:', config.configError)
  const store = new LoraStore({
    loraDir: config.loraDir,
    dataDir: config.dataDir,
    activeFile: config.activeFile,
    apiBase: API_BASE,
  })
  const tagStore = new TagStore({ tagsFile: config.tagsFile })
  const characterStore = new CharacterStore({
    dataDir: config.dataDir,
    sourceDirs: V6_SOURCE_CANDIDATES,
    loraStore: store,
  })
  characterStore.refresh()
    .then((catalog) => console.log(`[lora-picker] character catalog ready: ${catalog.total} characters, ${catalog.stats?.withCandidates || 0} with LoRA candidates`))
    .catch((error) => console.error('[lora-picker] character catalog import failed:', error?.message || error))
  const historyStore = new HistoryStore({
    indexFile: path.join(config.dataDir, 'history.json'),
    historyDir: path.join(config.dataDir, 'history'),
    outputDir: config.comfyOutputDir,
    apiBase: API_BASE,
  })
  const optimizer = new PromptOptimizer({
    llm: ctx.llm,
    getSelection: () => ctx.agentDefaultModel.currentSelection(),
  })
  const generator = new ComfyGenerator({
    baseUrl: config.comfyUrl,
    loraStore: store,
    historyStore,
    outputDir: config.comfyOutputDir,
    tempDir: config.comfyTempDir,
    lastResultFile: config.lastResultFile,
    optimizer,
    characterStore,
    autoStartComfy: config.autoStartComfy,
    comfyDir: config.comfyDir,
    comfyPython: config.comfyPython,
    comfyLogFile: path.join(config.comfyDir, 'comfyui_auto.log'),
    settings: { model: config.model, clip: config.clip, vae: config.vae, width: config.width, height: config.height },
  })
  let mobileServer = null
  if (config.mobileEnabled) {
    mobileServer = new MobileServer({
      store,
      generator,
      historyStore,
      tagStore,
      characterStore,
      editDir: path.join(config.dataDir, 'edit_inputs'),
      host: config.mobileHost,
      port: config.mobilePort,
    })
    mobileServer.start().catch((error) => {
      console.error('[lora-picker] mobile companion failed to start:', error?.message || error)
    })
    ctx.effect(() => () => { mobileServer.stop().catch(() => {}) }, 'lora-picker: mobile companion server')
  }
  const handler = createLoraApiHandler(store, {
    apiBase: API_BASE,
    tagStore,
    generator,
    historyStore,
    characterStore,
    folderOpener: openLocalFolder,
    editDir: path.join(config.dataDir, 'edit_inputs'),
    mobileInfo: () => (mobileServer ? mobileServer.info() : { running: false, host: '', port: 0, urls: [], token: '', error: 'disabled in config' }),
  })
  ctx.effect(
    () => ctx.webServer.register({
      kind: 'prefix',
      path: API_BASE,
      auth: 'required',
      handler,
    }),
    'lora-picker: local data routes',
  )
}

// hot-reload trigger: portable config 2026-12-28
