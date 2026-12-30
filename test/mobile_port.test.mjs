import test from 'node:test'
import assert from 'node:assert/strict'
import net from 'node:net'
import os from 'node:os'
import path from 'node:path'
import { mkdtemp, rm } from 'node:fs/promises'
import { MobileServer } from '../lib/mobile.js'

test('MobileServer shifts to another port when the configured one is busy', async (t) => {
  const blocker = net.createServer()
  await new Promise((resolve) => blocker.listen(0, '127.0.0.1', resolve))
  const busyPort = blocker.address().port
  const dir = await mkdtemp(path.join(os.tmpdir(), 'lu-mobile-port-'))
  const mobile = new MobileServer({ store: {}, generator: {}, historyStore: {}, host: '127.0.0.1', port: busyPort, tokenFile: path.join(dir, 'mobile_token.txt'), editDir: path.join(dir, 'edit') })
  t.after(async () => {
    try { await mobile.stop() } catch {}
    await new Promise((resolve) => blocker.close(resolve))
    await rm(dir, { recursive: true, force: true })
  })
  await mobile.start()
  const info = mobile.info()
  assert.equal(info.running, true)
  assert.notEqual(info.port, busyPort)
  assert.ok(info.port >= busyPort + 1 && info.port <= busyPort + 10, 'expected the next free port in the retry range, got ' + info.port)
  assert.equal(mobile.error, null)
  const response = await fetch(`http://127.0.0.1:${info.port}/`)
  assert.equal(response.status, 200)
  const html = await response.text()
  assert.match(html, /鹿Lu · 手机端/)
})
