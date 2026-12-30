#!/usr/bin/env node
/**
 * 鹿Lu ComfyUI setup / doctor CLI (v1.7.0).
 *
 *   node scripts/setup-comfy.mjs --check          # strictly read-only environment check
 *   node scripts/setup-comfy.mjs --dry-run        # read-only plan; never downloads or writes
 *   node scripts/setup-comfy.mjs [--no-start]     # provision / repair / deploy workflow / verify
 *
 * stdout is always exactly one JSON document. Human logs and progress go to stderr.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { provisionComfy, mergePluginConfig, savePluginConfig, EXIT, SETUP_VERSION } from '../lib/comfy-provision.js'

const BOOL = new Set(['check', 'json', 'dry-run', 'no-start', 'no-write-config', 'no-provision', 'help', 'verbose',
  'no-mobile', 'no-autostart', 'no-register'])
export function parseFlags(argv) {
  const flags = {}
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i]
    if (!a.startsWith('--')) continue
    const key = a.slice(2)
    if (BOOL.has(key)) { flags[key] = true; continue }
    const value = argv[i + 1]
    if (value === undefined || value.startsWith('--')) { flags[key] = true; continue }
    flags[key] = value
    i += 1
  }
  return flags
}

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const isMain = process.argv[1] && path.resolve(process.argv[1]).toLowerCase() === fileURLToPath(import.meta.url).toLowerCase()

if (isMain) {
  const flags = parseFlags(process.argv.slice(2))
  if (flags.help) {
    process.stdout.write(JSON.stringify({ ok: true, setupVersion: SETUP_VERSION, usage: {
      check: '只读检查：不取锁、不下载、不修改环境、不部署、不启动',
      dryRun: '与 --check 相同的只读预演（别名语义）',
      noStart: '允许下载/修复/部署，但不自动启动服务',
      noProvision: '只探测并输出 JSON，不做任何环境准备（等价于只读检查）',
      config: '插件配置文件路径（默认 LU_CONFIG 或插件根目录 lu_config.json）',
    } }, null, 2) + '\n')
    process.exit(0)
  }
  const configFile = path.resolve(flags.config || process.env.LU_CONFIG || path.join(root, 'lu_config.json'))
  let previous = {}
  try { previous = JSON.parse(fs.readFileSync(configFile, 'utf8').replace(/^\uFEFF/, '')) } catch {}
  const readOnly = Boolean(flags.check || flags['dry-run'] || flags['no-provision'])
  const logger = (type, data) => { try { process.stderr.write(`[${type}] ${JSON.stringify(data ?? {})}\n`) } catch {} }
  let result
  try {
    result = await provisionComfy({
      flags, previousConfig: previous, logger,
      checkOnly: Boolean(flags.check || flags['no-provision']),
      dryRun: Boolean(flags['dry-run']),
      noStart: Boolean(flags['no-start']),
    })
  } catch (error) {
    result = { ok: false, status: 'error', error: { code: error?.code || 'unexpected', message: String(error?.message || error) } }
  }
  if (result.ok && !readOnly && !flags['no-write-config']) {
    try {
      const merged = mergePluginConfig(previous, result, flags)
      const saved = savePluginConfig(configFile, merged)
      result.config = { path: saved.file, backup: saved.backup }
    } catch (error) {
      result.ok = false
      result.status = 'config-write-failed'
      result.error = { code: 'config-write-failed', message: String(error?.message || error) }
    }
  }
  result.readOnly = readOnly
  process.stdout.write(JSON.stringify(result, null, 2) + '\n')
  process.exitCode = result.ok ? EXIT.ok : (result.error?.code === 'busy' ? EXIT.busy : EXIT.provisioning)
}
