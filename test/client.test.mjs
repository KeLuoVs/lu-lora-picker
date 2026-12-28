import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'

const CODE = readFileSync(new URL('../client.js', import.meta.url), 'utf8')
const PACKAGE = '@dsh-local/view-e96f84ac-e4e5-42c1-ac39-211a7cf0cb21'
const PANEL = `${PACKAGE}:lora-picker`

function loadPlugin() {
  let definition
  const sandbox = {
    window: {
      __ModuleLoader__: {
        load(value) {
          definition = value
        },
      },
    },
  }
  new vm.Script(CODE, { filename: 'client.js' }).runInNewContext(sandbox)
  assert.ok(definition, 'the module loader factory is registered')
  const react = {
    createElement: () => null,
    useCallback: () => null,
    useEffect: () => undefined,
    useMemo: () => null,
    useRef: () => null,
    useState: () => [null, () => {}],
  }
  const plugin = definition.factory((name) => {
    assert.equal(name, 'react')
    return react
  })
  return { definition, plugin }
}

function harness(plugin, initialPanel) {
  const registrations = new Map()
  const effectDisposers = []
  const selectCalls = []
  let dictionaries
  let namespace
  const current = { panel: initialPanel }
  const translate = (key, params) => {
    const chain = [dictionaries?.zh, dictionaries?.en]
    let value
    for (const dictionary of chain) {
      if (dictionary && Object.hasOwn(dictionary, key)) {
        value = dictionary[key]
        break
      }
    }
    if (value === undefined) return key
    if (params) {
      value = value.replace(/\{(\w+)\}/g, (match, name) => (name in params ? String(params[name]) : match))
    }
    return value
  }
  const ctx = {
    effect(factory) {
      const dispose = factory()
      if (typeof dispose === 'function') effectDisposers.push(dispose)
      return dispose ?? (() => {})
    },
    locale: {
      register(ns, dicts) {
        namespace = ns
        dictionaries = dicts
        return () => {}
      },
      bind() {
        return translate
      },
    },
    slots: {
      inject(key, factory) {
        const dispose = factory()
        return () => dispose()
      },
      register(options, component) {
        assert.equal(registrations.has(options.name), false, `slot ${options.name} is registered once`)
        registrations.set(options.name, { options, component })
        return () => registrations.delete(options.name)
      },
    },
    layout: {
      panelInfo: { getSnapshot: () => ({ activePanelId: current.panel }) },
      selectPanel(id) {
        selectCalls.push(id)
        current.panel = id
      },
    },
  }
  plugin.apply(ctx)
  return {
    registrations,
    selectCalls,
    current,
    translate,
    get namespace() { return namespace },
    get dictionaries() { return dictionaries },
    dispose() {
      for (const dispose of effectDisposers.reverse()) dispose()
      effectDisposers.length = 0
    },
  }
}

test('client factory targets the exact package and injects only its declared client services', () => {
  const { definition, plugin } = loadPlugin()
  assert.equal(definition.id, PACKAGE)
  assert.deepEqual([...plugin.inject].sort(), ['layout', 'locale', 'slots'])
  assert.equal(typeof plugin.apply, 'function')
})

test('launcher and page register under one package-prefixed id and both carry the plugin locale', () => {
  const { plugin } = loadPlugin()
  const h = harness(plugin, null)
  assert.deepEqual([...h.registrations.keys()].sort(), ['main', 'sidebar.panellist'])
  const entry = h.registrations.get('sidebar.panellist').options
  const page = h.registrations.get('main').options
  assert.equal(entry.id, PANEL)
  assert.equal(entry.id, page.key)
  assert.equal(entry.order, 30)
  assert.equal(entry.locale, h.namespace)
  assert.equal(page.locale, h.namespace)
  assert.equal(entry.label(), '鹿Lu')
  assert.equal(typeof h.registrations.get('main').component, 'function')
  assert.equal(typeof h.registrations.get('sidebar.panellist').component, 'function')
  h.dispose()
  assert.equal(h.registrations.size, 0)
})

test('Chinese and English dictionaries are complete, aligned, and cover every literal and dynamic UI key', () => {
  const { plugin } = loadPlugin()
  const h = harness(plugin, null)
  const { zh, en } = h.dictionaries
  assert.deepEqual(Object.keys(zh).sort(), Object.keys(en).sort())
  for (const dictionary of [zh, en]) {
    for (const [key, value] of Object.entries(dictionary)) {
      assert.equal(typeof value, 'string', key)
      assert.ok(value.trim().length > 0, key)
    }
  }
  const literalKeys = new Set()
  for (const match of CODE.matchAll(/\bt\(\s*'([^']+)'\s*[,)]/g)) literalKeys.add(match[1])
  for (const match of CODE.matchAll(/\btranslate\(\s*'([^']+)'\s*[,)]/g)) literalKeys.add(match[1])
  assert.ok(literalKeys.size > 40)
  for (const key of literalKeys) {
    assert.ok(Object.hasOwn(zh, key), `zh has literal key ${key}`)
    assert.ok(Object.hasOwn(en, key), `en has literal key ${key}`)
  }
  for (const slot of ['character', 'style', 'accelerator']) {
    for (const prefix of ['slot.', 'current.']) {
      const key = prefix + slot
      assert.ok(Object.hasOwn(zh, key), key)
      assert.ok(Object.hasOwn(en, key), key)
    }
  }
  const warningCodes = [
    'metadata-missing', 'metadata-unavailable', 'metadata-invalid', 'metadata-entry-invalid',
    'active-invalid', 'active-unreadable', 'subdirectory-unreadable',
  ]
  for (const code of warningCodes) {
    assert.ok(Object.hasOwn(zh, 'warning.' + code), code)
    assert.ok(Object.hasOwn(en, 'warning.' + code), code)
  }
  const errorCodes = [
    'network', 'http', 'not-json', 'unauthorized', 'forbidden', 'loras-unavailable', 'not-found',
    'unclassified', 'metadata-missing', 'weight-missing', 'active-write-failed', 'invalid-request',
    'invalid-json', 'payload-too-large', 'method-not-allowed', 'internal-error', 'unknown',
  ]
  for (const code of errorCodes) {
    assert.ok(Object.hasOwn(zh, 'error.' + code), code)
    assert.ok(Object.hasOwn(en, 'error.' + code), code)
  }
  assert.equal(h.translate('savedMessage', { slot: '角色', title: '花火' }), '已切换角色：「花火」，并写入 lora_active.json。')
  assert.equal(h.translate('slot.character', {}), '角色')
  h.dispose()
})

test('unloading removes only this plugin and leaves the conversation selected only when it owned the page', () => {
  const { plugin } = loadPlugin()
  const owned = harness(plugin, PANEL)
  owned.dispose()
  assert.equal(owned.registrations.size, 0)
  assert.deepEqual(owned.selectCalls, [null])
  assert.equal(owned.current.panel, null)

  const other = harness(plugin, 'another-plugin:panel')
  other.dispose()
  assert.equal(other.registrations.size, 0)
  assert.deepEqual(other.selectCalls, [])
  assert.equal(other.current.panel, 'another-plugin:panel')
})
