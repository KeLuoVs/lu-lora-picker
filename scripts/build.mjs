import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath, pathToFileURL } from 'node:url'
import vm from 'node:vm'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const packageName = 'dsh-lu-lora-picker'
const checked = []

function check(condition, message) {
  if (!condition) throw new Error(`build check failed: ${message}`)
  checked.push(message)
}

function file(relative) {
  return path.join(root, relative)
}

const manifest = JSON.parse(readFileSync(file('package.json'), 'utf8'))
check(manifest.name === packageName, 'reserved package name')
check(manifest.version === '1.7.0', 'package version is 1.7.0')
check(manifest.private === true, 'package is private')
check(manifest.type === 'module', 'package is native ESM')
check(manifest.dsh?.bundle?.patch === './cordis.patch.yml', 'bundle patch is declared')
check(manifest.dsh?.client?.platform === 'web', 'client platform is web')
check(manifest.dsh?.client?.immediately === true, 'client loads immediately')
for (const dependency of [
  '@deepseek-ai/dsh-client-ui-layout',
  '@deepseek-ai/dsh-client-ui-sidebar',
  '@deepseek-ai/dsh-client-locale',
]) {
  check(manifest.dsh.client.inject?.includes(dependency), `client ordering includes ${dependency}`)
}

const expectedExports = {
  '.': './index.js',
  './client': './client.js',
  './locale/*.json': './locale/*.json',
  './icon': './icon.svg',
}
for (const [key, target] of Object.entries(expectedExports)) {
  check(manifest.exports?.[key] === target, `export ${key} -> ${target}`)
  if (target.endsWith('*.json')) {
    const localeDirectory = file(path.dirname(target))
    check(existsSync(localeDirectory) && readdirSync(localeDirectory).some((name) => name.endsWith('.json')), `wildcard export ${key} has files`)
  } else {
    check(existsSync(file(target)) && statSync(file(target)).isFile(), `export target ${target} exists`)
  }
}

for (const pattern of manifest.files ?? []) {
  if (pattern.includes('*')) {
    const directory = file(path.dirname(pattern))
    const suffix = pattern.slice(pattern.indexOf('*') + 1)
    check(existsSync(directory) && readdirSync(directory).some((name) => name.endsWith(suffix)), `files entry ${pattern} matches`)
  } else {
    check(existsSync(file(pattern)), `files entry ${pattern} exists`)
  }
}
for (const required of ['index.js', 'client.js', 'lib/config.js', 'lib/store.js', 'lib/http.js', 'lib/tags.js', 'lib/generate.js', 'lib/optimize.js', 'lib/history.js', 'lib/zip.js', 'lib/folders.js', 'lib/mobile.js', 'lib/comfy-launcher.js', 'lib/auto_mask.js', 'lib/characters.js', 'lib/lora_meta.js', 'lib/anima-workflow.js', 'lib/comfy-provision.js', 'scripts/install.mjs', 'scripts/doctor.mjs', 'scripts/setup-comfy.mjs', 'workflows/anima-base.api.json', 'workflows/anima-base.ui.json', 'data/lora_meta_pack.json', 'data/characters/catalog.json', 'cordis.patch.yml', 'README.md', 'LICENSE', 'icon.svg', 'locale/zh.json', 'locale/en.json']) {
  check(existsSync(file(required)), `required artifact ${required} exists`)
}
check(!manifest.files.some((f) => /lu_config|\.impeccable|\.env/i.test(f)), 'package files exclude local/private config')
check(manifest.scripts?.['setup-comfy'] === 'node scripts/setup-comfy.mjs', 'setup-comfy npm script is registered')
const workflowModule = await import(`${pathToFileURL(file('lib/anima-workflow.js')).href}?build=${Date.now()}`)
check(JSON.stringify(workflowModule.buildCanonicalBaseApi(workflowModule.canonicalBaseParams())) === JSON.stringify(JSON.parse(readFileSync(file('workflows/anima-base.api.json'), 'utf8'))), 'bundled canonical API workflow matches builder')
check(JSON.stringify(workflowModule.buildCanonicalBaseUi(workflowModule.canonicalBaseParams())) === JSON.stringify(JSON.parse(readFileSync(file('workflows/anima-base.ui.json'), 'utf8'))), 'bundled canonical UI workflow matches builder')

const patchLines = readFileSync(file('cordis.patch.yml'), 'utf8')
  .replaceAll('\r\n', '\n')
  .split('\n')
  .filter((line) => line.trim() !== '' && !line.trim().startsWith('#'))
check(patchLines[0] === '- insert:', 'patch uses only a top-level insert array')
const inserted = []
let pending = null
for (const line of patchLines.slice(1)) {
  let match = /^    - id: '([^']+)'$/.exec(line)
  if (match) {
    check(pending === null, 'every inserted row has one id')
    pending = { id: match[1], name: null }
    inserted.push(pending)
    continue
  }
  match = /^      name: '([^']+)'$/.exec(line)
  if (match) {
    check(pending !== null && pending.name === null, 'every inserted row has one name')
    pending.name = match[1]
    continue
  }
  throw new Error(`build check failed: unsupported patch line: ${line}`)
}
check(inserted.length >= 1, 'patch inserts the plugin row')
for (const row of inserted) {
  check(row.id.startsWith(`${packageName}:`), `inserted id ${row.id} starts with the package name and colon`)
  check(row.name === packageName, `inserted module ${row.name} is this package`)
}

for (const localeName of ['zh', 'en']) {
  const relative = `locale/${localeName}.json`
  const locale = JSON.parse(readFileSync(file(relative), 'utf8'))
  check(typeof locale.meta?.title === 'string' && locale.meta.title.length > 0, `${relative} title`)
  check(typeof locale.meta?.description === 'string' && locale.meta.description.length > 0, `${relative} description`)
  check(locale.meta.detail === undefined, `${relative} uses README fallback`)
}

const icon = readFileSync(file('icon.svg'))
const iconText = icon.toString('utf8')
check(icon.length <= 256 * 1024, 'icon is within 256 KiB')
check(/^<svg\b[^>]*xmlns="http:\/\/www\.w3\.org\/2000\/svg"/.test(iconText), 'icon is a self-contained SVG')
check(iconText.includes('viewBox="0 0 36 36"'), 'icon uses the 36-unit grid')
check(!/<(script|style|image|foreignObject)\b/i.test(iconText) && !/\son\w+=/i.test(iconText), 'icon has no scripts, styles, images or event handlers')

const runtimeFiles = ['index.js', 'client.js', 'lib/config.js', 'lib/store.js', 'lib/http.js', 'lib/tags.js', 'lib/generate.js', 'lib/optimize.js', 'lib/history.js', 'lib/zip.js', 'lib/folders.js', 'lib/mobile.js', 'lib/comfy-launcher.js', 'lib/auto_mask.js', 'lib/characters.js', 'lib/lora_meta.js', 'lib/anima-workflow.js', 'lib/comfy-provision.js', 'scripts/install.mjs', 'scripts/doctor.mjs', 'scripts/setup-comfy.mjs']
for (const relative of runtimeFiles) {
  const result = spawnSync(process.execPath, ['--check', file(relative)], { encoding: 'utf8' })
  check(result.status === 0, `syntax check ${relative}${result.stderr ? `: ${result.stderr.trim()}` : ''}`)
}

const host = await import(`${pathToFileURL(file('index.js')).href}?build=${Date.now()}`)
check(typeof host.apply === 'function', 'host apply is exported')
check(Array.isArray(host.inject) && host.inject.includes('webServer'), 'host injects webServer')
const http = await import(`${pathToFileURL(file('lib/http.js')).href}?build=${Date.now()}`)
check(typeof http.createLoraApiHandler === 'function', 'HTTP handler is exported')

const clientSource = readFileSync(file('client.js'), 'utf8')
let loaded
const clientSandbox = {
  window: {
    __ModuleLoader__: {
      load(definition) {
        loaded = definition
      },
    },
  },
}
new vm.Script(clientSource, { filename: 'client.js' }).runInNewContext(clientSandbox)
check(loaded?.id === packageName, 'client module id is the package name')
const fakeReact = {
  createElement: () => null,
  useCallback: () => null,
  useEffect: () => undefined,
  useMemo: () => null,
  useRef: () => null,
  useState: () => [null, () => {}],
}
const client = loaded.factory((name) => {
  check(name === 'react', 'client imports only the baseline React module')
  return fakeReact
})
check(typeof client.apply === 'function', 'client apply is exported')
for (const service of ['slots', 'layout', 'locale']) {
  check(client.inject?.includes(service), `client injects ${service}`)
}

process.stdout.write(`Build verified ${checked.length} checks for ${packageName}@${manifest.version}.\n`)
process.stdout.write(`Runtime exports: ${Object.entries(expectedExports).map(([key, target]) => `${key} -> ${target}`).join(', ')}\n`)
