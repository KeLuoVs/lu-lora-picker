import test from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { access, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { ComfyLauncher } from '../lib/comfy-launcher.js'

test('ComfyLauncher detects an already running ComfyUI and skips spawning', async (t) => {
  const server = http.createServer((req, res) => {
    if (req.url === '/system_stats') { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end('{"system":{}}'); return }
    res.writeHead(404); res.end()
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  t.after(() => new Promise((resolve) => server.close(resolve)))
  const port = server.address().port
  const launcher = new ComfyLauncher({
    baseUrl: `http://127.0.0.1:${port}`,
    pythonPath: path.join(os.tmpdir(), 'definitely-not-python.exe'),
    comfyDir: path.join(os.tmpdir(), 'definitely-not-comfy'),
    autoStart: true,
  })
  assert.equal(await launcher.ensureRunning(), true)
  assert.equal(launcher.lastChild, null)
})

test('ComfyLauncher auto-starts ComfyUI detached and waits for /system_stats', async (t) => {
  const python = 'E:/AI/ComfyUI/.venv/Scripts/python.exe'
  try { await access(python) } catch { t.skip('ComfyUI Python runtime is not present') ; return }
  const dir = await mkdtemp(path.join(os.tmpdir(), 'lu-comfy-launch-'))
  const probe = http.createServer()
  await new Promise((resolve) => probe.listen(0, '127.0.0.1', resolve))
  const port = probe.address().port
  await new Promise((resolve) => probe.close(resolve))
  const script = [
    'import http.server, socketserver, sys',
    'args = sys.argv',
    'port = int(args[args.index("--port") + 1])',
    'host = args[args.index("--listen") + 1]',
    'class H(http.server.BaseHTTPRequestHandler):',
    '    def do_GET(self):',
    '        self.send_response(200); self.send_header("Content-Type", "application/json"); self.end_headers(); self.wfile.write(b"{}")',
    '    def log_message(self, *a): pass',
    'socketserver.TCPServer.allow_reuse_address = True',
    'socketserver.TCPServer((host, port), H).serve_forever()',
  ].join('\n')
  await writeFile(path.join(dir, 'main.py'), script, 'utf8')
  const launcher = new ComfyLauncher({
    baseUrl: `http://127.0.0.1:${port}`,
    pythonPath: python,
    comfyDir: dir,
    logFile: path.join(dir, 'comfy.log'),
    startupTimeoutMs: 15000,
    checkIntervalMs: 200,
    autoStart: true,
  })
  t.after(async () => {
    try { if (launcher.lastChild && launcher.lastChild.pid) process.kill(launcher.lastChild.pid) } catch {}
    await new Promise((resolve) => setTimeout(resolve, 400))
    try { await rm(dir, { recursive: true, force: true, maxRetries: 8, retryDelay: 200 }) } catch {}
  })
  assert.equal(await launcher.ensureRunning(), true)
  assert.ok(launcher.lastChild && launcher.lastChild.pid > 0)
  const response = await fetch(`http://127.0.0.1:${port}/system_stats`)
  assert.equal(response.status, 200)
})

test('ComfyLauncher with autoStart disabled never probes or spawns', async () => {
  const launcher = new ComfyLauncher({
    baseUrl: 'http://127.0.0.1:1',
    autoStart: false,
    comfyDir: path.join(os.tmpdir(), 'nope'),
    pythonPath: path.join(os.tmpdir(), 'nope.exe'),
  })
  assert.equal(await launcher.ensureRunning(), true)
  assert.equal(launcher.lastChild, null)
})
