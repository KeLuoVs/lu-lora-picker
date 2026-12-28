import path from 'node:path'
import { API_BASE, DEFAULT_LOCATIONS, LoraStore } from './lib/store.js'
import { createLoraApiHandler } from './lib/http.js'
import { ComfyGenerator, DEFAULT_GENERATION } from './lib/generate.js'
import { HistoryStore } from './lib/history.js'
import { DEFAULT_TAGS_FILE, TagStore } from './lib/tags.js'
import { openLocalFolder } from './lib/folders.js'
import { PromptOptimizer } from './lib/optimize.js'
import { MobileServer } from './lib/mobile.js'

/** The panel's local API is hosted by the active browser-facing web server. */
export const inject = ['webServer', 'llm', 'agentDefaultModel']

export function apply(ctx) {
  const store = new LoraStore({
    loraDir: path.resolve(DEFAULT_LOCATIONS.loraDir),
    dataDir: path.resolve(DEFAULT_LOCATIONS.dataDir),
    activeFile: path.resolve(DEFAULT_LOCATIONS.activeFile),
    apiBase: API_BASE,
  })
  const tagStore = new TagStore({ tagsFile: path.resolve(DEFAULT_TAGS_FILE) })
  const historyStore = new HistoryStore({
    indexFile: path.join(path.resolve(DEFAULT_LOCATIONS.dataDir), 'history.json'),
    historyDir: path.join(path.resolve(DEFAULT_LOCATIONS.dataDir), 'history'),
    outputDir: path.resolve(DEFAULT_GENERATION.outputDir),
    apiBase: API_BASE,
  })
  const optimizer = new PromptOptimizer({
    llm: ctx.llm,
    getSelection: () => ctx.agentDefaultModel.currentSelection(),
  })
  const generator = new ComfyGenerator({
    baseUrl: DEFAULT_GENERATION.comfyUrl,
    loraStore: store,
    historyStore,
    outputDir: path.resolve(DEFAULT_GENERATION.outputDir),
    tempDir: path.resolve(DEFAULT_GENERATION.tempDir),
    lastResultFile: path.resolve(DEFAULT_GENERATION.lastResultFile),
    optimizer,
  })
  const mobileServer = new MobileServer({
    store,
    generator,
    historyStore,
    tagStore,
    editDir: path.join(path.resolve(DEFAULT_LOCATIONS.dataDir), 'edit_inputs'),
    host: '0.0.0.0',
    port: 8787,
  })
  mobileServer.start().catch((error) => {
    console.error('[lora-picker] mobile companion failed to start:', error?.message || error)
  })
  ctx.effect(() => () => { mobileServer.stop().catch(() => {}) }, 'lora-picker: mobile companion server')
  const handler = createLoraApiHandler(store, {
    apiBase: API_BASE,
    tagStore,
    generator,
    historyStore,
    folderOpener: openLocalFolder,
    editDir: path.join(path.resolve(DEFAULT_LOCATIONS.dataDir), 'edit_inputs'),
    mobileInfo: () => mobileServer.info(),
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

// hot-reload trigger: edit identity LoRA patch 2026-12-27T19:26

// hot-reload trigger: edit color guard 2026-12-27T19:29

// hot-reload trigger: one-click auto mask 2026-12-27T21:34
