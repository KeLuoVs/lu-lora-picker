import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { promises as fs } from 'node:fs'
import { randomBytes, timingSafeEqual } from 'node:crypto'
import { LoraStoreError } from './store.js'
import { getConfig } from './config.js'

const MOBILE_CONFIG = getConfig()

export const DEFAULT_MOBILE_TOKEN_FILE = path.join(MOBILE_CONFIG.dataDir, 'mobile_token.txt')
const MAX_MOBILE_JSON = 32 * 1024
const MAX_MOBILE_UPLOAD = 25 * 1024 * 1024
const MOBILE_EDIT_ID = /^[A-Za-z0-9_-]{6,80}$/u
const MIME = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif' }

function mobileJson(res, status, payload, extraHeaders = {}) {
  if (res.writableEnded || res.destroyed) return
  const body = Buffer.from(JSON.stringify(payload), 'utf8')
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': body.length,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    ...extraHeaders,
  })
  res.end(body)
}

function mobileError(res, error) {
  if (error instanceof LoraStoreError) {
    mobileJson(res, error.status || 500, { ok: false, error: { code: error.code || 'error', message: error.message || 'Request failed' } })
    return
  }
  mobileJson(res, 500, { ok: false, error: { code: 'internal-error', message: 'Server error' } })
}

async function readMobileJson(req) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > MAX_MOBILE_JSON) throw new LoraStoreError('payload-too-large', 413, 'Request body is too large')
    chunks.push(chunk)
  }
  let parsed
  try { parsed = JSON.parse(Buffer.concat(chunks).toString('utf8')) } catch {
    throw new LoraStoreError('invalid-json', 400, 'Request body must be valid JSON')
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) throw new LoraStoreError('invalid-request', 400, 'Request body must be a JSON object')
  return parsed
}

async function readMobileBinary(req, maxBytes = MAX_MOBILE_UPLOAD) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > maxBytes) throw new LoraStoreError('payload-too-large', 413, 'Image file is too large (max 25 MB)')
    chunks.push(chunk)
  }
  return Buffer.concat(chunks)
}

function detectImageBytes(buffer) {
  if (buffer.length >= 8 && buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) return { ext: '.png', mime: 'image/png' }
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return { ext: '.jpg', mime: 'image/jpeg' }
  if (buffer.length >= 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') return { ext: '.webp', mime: 'image/webp' }
  return null
}

function cookieValue(req, name) {
  const header = req.headers.cookie || ''
  for (const part of header.split(';')) {
    const index = part.indexOf('=')
    if (index < 0) continue
    if (part.slice(0, index).trim() === name) return decodeURIComponent(part.slice(index + 1).trim())
  }
  return ''
}

function sendImage(res, image, download) {
  if (res.writableEnded || res.destroyed) return
  const headers = {
    'Content-Type': image.mime || 'application/octet-stream',
    'Content-Length': image.data.length,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
  }
  if (download) {
    const safe = String(image.downloadName || 'Lu_image.png').replace(/[^A-Za-z0-9._-]/gu, '_')
    headers['Content-Disposition'] = `attachment; filename="${safe}"`
  }
  res.writeHead(200, headers)
  res.end(image.data)
}

const PAGE = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>鹿Lu · 手机生图</title>
<style>
:root{color-scheme:light;--bg:#F4F5F7;--surface:#FFFFFF;--surface2:#F8FAFC;--surface3:#F2F4F7;--border:#E4E7EC;--border2:#D0D5DD;--text:#101828;--text2:#475467;--text3:#667085;--blue:#2563EB;--blue-hover:#1D4ED8;--blue-soft:#EFF4FF;--on-blue:#FFFFFF;--danger:#B42318;--ok:#067647;--shadow:0 1px 2px rgba(16,24,40,.05);--shadow2:0 6px 16px -6px rgba(16,24,40,.12)}
:root[data-theme="night"]{color-scheme:dark;--bg:#0B1018;--surface:#121926;--surface2:#172132;--surface3:#1D2A3F;--border:#243149;--border2:#33435F;--text:#EEF3FA;--text2:#B3C0D3;--text3:#8E9DB4;--blue:#4F8DF7;--blue-hover:#6BA0FF;--blue-soft:rgba(79,141,247,.14);--on-blue:#061124;--danger:#FF9C93;--ok:#6EE7A8;--shadow:0 1px 2px rgba(0,0,0,.35);--shadow2:0 10px 24px -10px rgba(0,0,0,.55)}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
html,body{margin:0}
body{background:var(--bg);color:var(--text);font:15px/1.55 -apple-system,BlinkMacSystemFont,"Segoe UI","Microsoft YaHei UI","PingFang SC",sans-serif;-webkit-font-smoothing:antialiased}
button,input,textarea{font:inherit}
button:focus-visible,a:focus-visible,input:focus-visible,textarea:focus-visible,summary:focus-visible{outline:2px solid var(--blue);outline-offset:2px}
.wrap{max-width:720px;margin:0 auto;padding:16px 14px calc(32px + env(safe-area-inset-bottom))}
header{display:flex;align-items:center;gap:10px;margin:2px 2px 14px}
.brand{font-size:23px;font-weight:700;letter-spacing:-.02em;color:var(--text)}
.sub{color:var(--text3);font-size:12px;flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.themeBtn{min-height:34px!important;padding:0 12px!important;font-size:12px!important;flex:none}
.card{margin:0 0 12px;padding:15px;border:1px solid var(--border);border-radius:12px;background:var(--surface);box-shadow:var(--shadow)}
.cardTitle{font-size:13px;font-weight:650;color:var(--text);margin-bottom:10px}
.muted{color:var(--text3);font-size:12.5px}
.small{font-size:12px;line-height:1.55}
#activeBox{display:grid;grid-template-columns:1fr;gap:8px}
.slotCard{padding:10px 12px;border-radius:10px;background:var(--surface2);border:1px solid var(--border)}
.slotCard.filled{border-color:var(--blue-soft);background:var(--blue-soft)}
.slotTop{display:flex;justify-content:space-between;gap:8px;align-items:baseline}
.slotName{font-size:12.5px;color:var(--text);overflow-wrap:anywhere}
.slotCard:not(.filled) .slotName{color:var(--text3)}
.slotWeight{color:var(--blue);font-weight:650;font-size:12.5px;white-space:nowrap;font-variant-numeric:tabular-nums}
.slotRange{display:block;width:100%;margin-top:6px;accent-color:var(--blue);height:28px}
.modes{display:flex;gap:3px;padding:3px;margin:0 0 12px;border-radius:10px;background:var(--surface3);border:0}
.modeBtn{flex:1;min-height:40px;border:0;border-radius:8px;background:transparent;color:var(--text2);font-weight:600;cursor:pointer}
.modeBtn.active{background:var(--surface);color:var(--text);box-shadow:var(--shadow)}
textarea{display:block;width:100%;min-height:108px;padding:11px 12px;border:1px solid var(--border2);border-radius:10px;background:var(--surface);color:var(--text);outline:none;resize:vertical;line-height:1.6}
:root[data-theme="night"] textarea,:root[data-theme="night"] .search,:root[data-theme="night"] .loginBox input{background:var(--surface2)}
textarea:focus{border-color:var(--blue);box-shadow:0 0 0 3px color-mix(in srgb,var(--blue) 18%,transparent)}
textarea::placeholder,.search::placeholder{color:var(--text3);opacity:1}
.primary,button.ghost,a.primary,label.ghost{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:44px;padding:0 16px;border:1px solid var(--blue);border-radius:10px;background:var(--blue);color:var(--on-blue);font-weight:650;text-decoration:none;cursor:pointer;text-align:center}
.primary:hover:not(:disabled){background:var(--blue-hover);border-color:var(--blue-hover)}
.primary:disabled,button.ghost:disabled,label.ghost.disabled{opacity:.55;cursor:progress}
.ghost{background:var(--surface)!important;border:1px solid var(--border)!important;color:var(--text2)!important;font-weight:600!important}
.ghost:hover:not(:disabled){border-color:var(--border2)!important;color:var(--text)!important}
.wide{width:100%;margin-top:11px;min-height:46px}
.actions{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.status{min-height:20px;margin-top:9px;color:var(--blue);font-size:12.5px;overflow-wrap:anywhere}
.result{display:none;margin-top:13px}
.result img{display:block;width:100%;max-height:70vh;object-fit:contain;border-radius:10px;border:1px solid var(--border);background:var(--surface3)}
.result .actions{margin-top:9px}
.result .actions .primary,.result .actions .ghost{min-height:40px;font-size:13px;padding:0 12px}
#resultMeta,#editResultMeta{color:var(--text3);font-size:11.5px;margin-top:7px;overflow-wrap:anywhere}
.promptHead{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}
.promptHead .cardTitle{margin:0}
.clearBtn{min-height:32px;padding:0 11px;border-radius:8px;font-size:12px}
details.fold{margin:0 0 12px;border:1px solid var(--border);border-radius:12px;background:var(--surface);box-shadow:var(--shadow);overflow:hidden}
details.fold>summary{display:flex;align-items:center;justify-content:space-between;min-height:50px;padding:0 15px;cursor:pointer;list-style:none;font-size:13.5px;font-weight:650;color:var(--text)}
details.fold>summary::-webkit-details-marker{display:none}
details.fold>summary::after{content:"展开";color:var(--text3);font-size:11.5px;font-weight:500}
details.fold[open]>summary::after{content:"收起"}
.foldBody{padding:0 13px 14px;border-top:1px solid var(--border);padding-top:12px}
.search{display:block;width:100%;height:42px;padding:0 12px;border:1px solid var(--border);border-radius:9px;background:var(--surface);color:var(--text);outline:none;margin-bottom:10px}
.search:focus{border-color:var(--blue);box-shadow:0 0 0 3px color-mix(in srgb,var(--blue) 16%,transparent)}
.loraTabs,.tagTabs{display:flex;gap:6px;overflow-x:auto;padding:1px 1px 8px;margin-bottom:6px;-webkit-overflow-scrolling:touch}
.loraTab{flex:none;min-height:32px;padding:0 12px;border:1px solid var(--border);border-radius:999px;background:var(--surface);color:var(--text2);font-size:12px;font-weight:550;cursor:pointer}
.loraTab.active{background:var(--blue);color:var(--on-blue);border-color:var(--blue);font-weight:650}
.loraList{display:grid;grid-template-columns:1fr;gap:7px;max-height:46vh;overflow:auto;-webkit-overflow-scrolling:touch}
.loraItem{display:flex;align-items:center;gap:10px;width:100%;min-height:62px;padding:7px 9px;border:1px solid var(--border);border-radius:10px;background:var(--surface);color:inherit;text-align:left;cursor:pointer}
.loraItem:hover:not(:disabled){border-color:var(--border2);background:var(--surface2)}
.loraItem.selected{border-color:var(--blue);background:var(--blue-soft)}
.loraItem.disabled{opacity:.5;cursor:not-allowed}
.loraThumb{flex:none;width:44px;height:56px;border-radius:8px;overflow:hidden;background:var(--surface3);color:var(--text2);display:flex;align-items:center;justify-content:center;font-weight:700;font-size:16px}
.loraThumb img{display:block;width:100%;height:100%;object-fit:cover}
.loraBody{display:flex;flex-direction:column;gap:2px;min-width:0}
.loraTitle{color:var(--text);font-size:13px;font-weight:600;line-height:1.4;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.loraCat{color:var(--text3);font-size:11px}
.loraItem.selected .loraCat{color:var(--blue);font-weight:600}
.loraTrigger{color:var(--text3);font-size:10.5px;font-family:ui-monospace,Consolas,monospace;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tagList{display:flex;flex-wrap:wrap;gap:6px;max-height:42vh;overflow:auto;-webkit-overflow-scrolling:touch;padding-bottom:2px}
.tagChip{display:inline-flex;flex-direction:column;align-items:flex-start;gap:1px;max-width:100%;min-height:40px;padding:6px 10px;border:1px solid var(--border);border-radius:9px;background:var(--surface);color:var(--text);text-align:left;cursor:pointer}
.tagChip:hover{border-color:var(--border2)}
.tagChip.active{border-color:var(--blue);background:var(--blue-soft);color:var(--blue)}
.tagZh{font-size:12.5px;font-weight:600;line-height:1.4}
.tagEn{display:block;max-width:235px;color:var(--text3);font-size:10px;font-family:ui-monospace,Consolas,monospace;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tagChip.active .tagEn{color:var(--text2)}
.history{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.histItem{position:relative;display:block;width:100%;padding:0;overflow:hidden;border:1px solid var(--border);border-radius:9px;background:var(--surface3);text-decoration:none;color:inherit;text-align:left;cursor:pointer}
.histItem.selected{outline:2px solid var(--blue);outline-offset:1px;border-color:transparent}
.histItem img{display:block;width:100%;aspect-ratio:3/4;object-fit:cover}
.histCap{position:absolute;left:0;right:0;bottom:0;padding:4px 6px;background:rgba(16,24,40,.72);color:#fff;font-size:9.5px;line-height:1.4;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.editSourceRow{display:flex;align-items:center;gap:10px;min-height:72px}
.editSourceImg{display:none;width:60px;height:76px;flex:none;object-fit:cover;border:1px solid var(--border);border-radius:9px;background:var(--surface3)}
.editSourceInfo{display:flex;flex-direction:column;gap:3px;min-width:0}
.editBadge{align-self:flex-start;display:inline-flex;padding:1px 7px;border-radius:999px;background:var(--blue-soft);color:var(--blue);font-size:10.5px;font-weight:600}
.editBadge:empty{display:none}
.editSourceName{color:var(--text2);font-size:12px;line-height:1.4;overflow-wrap:anywhere}
.strengthRow{display:flex;align-items:center;gap:9px;margin-top:10px}
.strengthRow span{font-size:12px;color:var(--text2);white-space:nowrap;font-weight:550}
.strengthRow input{flex:1;min-width:80px;accent-color:var(--blue);height:30px}
.strengthRow b{color:var(--text);font-size:12.5px;min-width:36px;text-align:right;font-variant-numeric:tabular-nums}
footer{color:var(--text3);font-size:11.5px;line-height:1.6;padding:4px 3px 0;overflow-wrap:anywhere}
.login{min-height:100vh;display:flex;align-items:center;justify-content:center;padding:22px}
.loginBox{width:100%;max-width:380px;padding:24px;border:1px solid var(--border);border-radius:14px;background:var(--surface);box-shadow:var(--shadow2)}
.loginBox h1{margin:0 0 6px;font-size:22px;font-weight:700;color:var(--text)}
.loginBox p{margin:0 0 18px;color:var(--text2);font-size:13px;line-height:1.65}
.loginBox input{display:block;width:100%;height:46px;padding:0 12px;border:1px solid var(--border2);border-radius:9px;background:var(--surface);color:var(--text);font-size:16px;outline:none}
.loginBox input:focus{border-color:var(--blue);box-shadow:0 0 0 3px color-mix(in srgb,var(--blue) 16%,transparent)}
.loginBox button{width:100%;margin-top:10px}
#loginErr{min-height:18px;margin-top:8px;color:var(--danger);font-size:12px}
@media (min-width:560px){.history{grid-template-columns:repeat(4,minmax(0,1fr))}}
.idBadge{display:inline-block;padding:1px 6px;border-radius:5px;background:var(--blue);color:var(--on-blue);font-size:10px;font-weight:700;margin-right:5px}
.idBadge.prompt{background:#0F766E;color:#fff}.idBadge.off{background:var(--surface3);color:var(--text2)}
#identityDetail{margin-top:5px;color:var(--text2);font-size:12px;overflow-wrap:anywhere}
#identityModes{display:none;margin-top:8px;margin-bottom:0}
.charMeta{color:var(--text3);font-size:11px}
.charBadge{display:inline-block;margin-right:4px;padding:0 5px;border-radius:5px;background:var(--blue-soft);color:var(--blue);font-size:10px;font-weight:650}
.charBadge.anchor{background:rgba(15,118,110,.14);color:#0F766E}
:root[data-theme="night"] .charBadge.anchor{color:#5EEAD4}
@media (prefers-reduced-motion:reduce){*{scroll-behavior:auto!important}}

.histItemWrap { position: relative; min-width: 0; }
.histItemWrap .histItem { width: 100%; }
.histDelete { position: absolute; right: 5px; top: 5px; z-index: 4; display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; padding: 0; border: 1px solid rgba(255,255,255,.38); border-radius: 8px; background: rgba(16,24,40,.68); color: #fff; cursor: pointer; line-height: 1; }
.histDelete:hover, .histDelete:active { background: var(--danger); border-color: transparent; }
.histDelete svg { display: block; width: 14px; height: 14px; pointer-events: none; }
.histModal { position: fixed; inset: 0; z-index: 300; display: flex; align-items: center; justify-content: center; padding: 20px; background: rgba(16,24,40,.58); }
.histModalBox { width: 100%; max-width: 340px; padding: 18px; border: 1px solid var(--border); border-radius: 14px; background: var(--surface); box-shadow: var(--shadow2); color: var(--text); }
.histModalTitle { margin: 0 0 10px; color: var(--text); font-size: 16px; font-weight: 700; }
.histModalPreview { margin: 0 0 10px; border: 1px solid var(--border); border-radius: 10px; overflow: hidden; background: var(--surface3); text-align: center; }
.histModalPreview:empty { display: none; }
.histModalPreview img { display: block; width: 100%; max-height: 190px; object-fit: contain; }
.histModalText { color: var(--text2); font-size: 12.5px; line-height: 1.6; }
.histModalErr { min-height: 18px; margin-top: 6px; color: var(--danger); font-size: 12px; line-height: 1.5; }
.histModalActions { display: flex; gap: 8px; margin-top: 10px; }
.histModalBtn { flex: 1; min-height: 42px; font-size: 13px; }
.histModalDanger { background: var(--danger) !important; border-color: var(--danger) !important; color: #fff !important; }

</style>
</head>
<body>
<div id="login" class="login" style="display:none">
  <div class="loginBox">
    <h1>鹿Lu · 手机端</h1>
    <p>手机发一句话，电脑跑图，结果直接回传。<br>请输入电脑端「手机端」里显示的访问口令。</p>
    <input id="tokenInput" type="password" autocomplete="off" placeholder="访问口令" aria-label="访问口令">
    <button id="loginBtn" class="primary">连接电脑</button>
    <div id="loginErr"></div>
  </div>
</div>
<div id="app" class="wrap" style="display:none">
  <header><span class="brand">鹿Lu</span><span class="sub">手机发需求 · 电脑跑图 · 结果回传</span><button id="themeBtn" type="button" class="ghost themeBtn">切换到黑夜</button></header>
  <section class="card" id="identityCard">
    <div class="promptHead"><div class="cardTitle" style="margin:0">角色身份</div><button id="charToggle" type="button" class="ghost clearBtn">选角色</button></div>
    <div id="identityBox" class="muted small">正在读取角色身份…</div>
    <div id="identityDetail"></div>
    <div id="identityModes" class="modes" role="group" aria-label="角色身份模式">
      <button type="button" class="modeBtn" data-identity-mode="auto">自动</button>
      <button type="button" class="modeBtn" data-identity-mode="prompt">仅提示词</button>
      <button type="button" class="modeBtn" data-identity-mode="off">关闭</button>
    </div>
  </section>
  <section class="card">
    <div class="cardTitle">当前 LoRA 槽位 · 可直接调权重</div>
    <div id="activeBox"></div>
  </section>
  <div class="modes" role="tablist" aria-label="模式">
    <button id="modeGen" class="modeBtn active" type="button" role="tab">生图</button>
    <button id="modeEdit" class="modeBtn" type="button" role="tab">改图</button>
  </div>
  <div id="panelGen">
    <section class="card">
      <div class="promptHead"><div class="cardTitle" style="margin:0">想画什么？</div><button id="clearPrompt" type="button" class="ghost clearBtn">清空</button></div>
      <textarea id="prompt" placeholder="例如：樱花树下一个金发女孩回头微笑；也可以先点下面的标签" aria-label="画面需求"></textarea>
      <button id="genBtn" class="primary wide">生成</button>
      <div id="status" class="status" role="status"></div>
      <div id="result" class="result">
        <img id="resultImg" alt="生成结果">
        <div class="actions">
          <a id="saveLink" class="primary" download>保存图片</a>
          <button id="againBtn" type="button" class="ghost">改一句再生成</button>
          <button id="editFromGen" type="button" class="ghost">用这张改图</button>
        </div>
        <div id="resultMeta"></div>
      </div>
    </section>
    <details class="fold" id="loraFold">
      <summary><span>LoRA 选择 <span id="loraFoldCount" class="muted"></span></span></summary>
      <div class="foldBody">
        <input id="loraSearch" class="search" placeholder="搜 LoRA 名字 / 分类 / 触发词" aria-label="搜索 LoRA" autocomplete="off">
        <div id="loraTabs" class="loraTabs"></div>
        <div id="loraList" class="loraList"></div>
      </div>
    </details>
    <details class="fold" id="charFold">
      <summary><span>角色库 <span id="charFoldCount" class="muted"></span></span></summary>
      <div class="foldBody">
        <input id="charSearch" class="search" placeholder="搜角色中文名 / 英文名 / 作品" aria-label="搜索角色" autocomplete="off">
        <div id="charFilters" class="loraTabs"></div>
        <div id="charList" class="loraList"></div>
        <button id="charMore" type="button" class="ghost wide" style="display:none">加载更多</button>
      </div>
    </details>
    <details class="fold" id="tagFold">
      <summary><span>标签集 <span id="tagFoldCount" class="muted"></span></span></summary>
      <div class="foldBody">
        <input id="tagSearch" class="search" placeholder="搜标签中文名 / 英文提示词" aria-label="搜索标签" autocomplete="off">
        <div id="tagTabs" class="tagTabs"></div>
        <div id="tagList" class="tagList"></div>
        
      </div>
    </details>
  </div>
  <div id="panelEdit" style="display:none">
    <section class="card">
      <div class="cardTitle">改图底图</div>
      <div class="editSourceRow">
        <img id="editSourceImg" class="editSourceImg" alt="">
        <div class="editSourceInfo">
          <span id="editSourceBadge" class="editBadge"></span>
          <span id="editSourceName" class="editSourceName"></span>
          <span id="editSourceEmpty" class="muted">从下方历史里点一张，或上传/拍照一张</span>
        </div>
      </div>
      <div class="actions" style="margin-top:8px">
        <label class="ghost" for="editFile">上传 / 拍照</label>
        <input id="editFile" type="file" accept="image/png,image/jpeg,image/webp" style="display:none">
        <button id="editClearSource" type="button" class="ghost">移除底图</button>
      </div>
      <div class="cardTitle" style="margin-top:15px">怎么改？一句话</div>
      <textarea id="editInstruction" placeholder="比如：把她的外套换成白色宽松毛衣，背景换成樱花树下；或者：修清晰一点，去掉水印" aria-label="改图要求"></textarea>
      <div class="strengthRow"><span>改动幅度</span><input id="editStrength" type="range" min="0.2" max="0.85" step="0.05" value="0.55" aria-label="改动幅度"><b id="editStrengthVal">0.55</b></div>
      <div class="muted small">0.3–0.45 修图微调 · 0.55–0.7 换装换背景</div>
      <button id="editBtn" class="primary wide">开始改图</button>
      <div id="editStatus" class="status" role="status"></div>
      <div id="editResult" class="result">
        <img id="editResultImg" alt="改图结果">
        <div class="actions">
          <a id="editSave" class="primary" download>保存图片</a>
          <button id="editAgain" type="button" class="ghost">继续改这张</button>
        </div>
        <div id="editResultMeta"></div>
      </div>
    </section>
  </div>
  <section class="card">
    <div class="cardTitle" id="historyTitle">最近历史</div>
    <div id="history" class="history"></div>
  </section>
  <footer>同一局域网可用 · 生成前经 DSH 模型优化提示词</footer>
</div>
<div id="histDeleteModal" class="histModal" style="display:none" role="dialog" aria-modal="true" aria-label="删除历史图片">
  <div class="histModalBox">
    <div class="histModalTitle">删除这张历史图片？</div>
    <div id="histDeletePreview" class="histModalPreview"></div>
    <div class="histModalText">删除后手机端和电脑端的历史里都会移除，不可恢复。</div>
    <div id="histDeleteErr" class="histModalErr"></div>
    <div class="histModalActions">
      <button id="histDeleteCancel" type="button" class="ghost histModalBtn">取消</button>
      <button id="histDeleteOk" type="button" class="primary histModalBtn histModalDanger">删除</button>
    </div>
  </div>
</div>

<script>
(function(){
  var token = localStorage.getItem('lu_mobile_token') || '';
  var busy = false;
  var activeState = {};
  var loraItems = [];
  var loraFilter = 'all';
  var loraQuery = '';
  var weightTimers = {};
  var tagGroups = [];
  var tagItems = [];
  var tagGroup = '基础';
  var tagQuery = '';
  var activeTagOwners = {};
  var historyItems = [];
  var currentMode = 'gen';
  var currentJob = null;
  var identityState = null;
  var identityResolved = null;
  var charItems = [];
  var charTotal = 0;
  var charPage = 1;
  var charFilter = 'all';
  var charQuery = '';
  var charCounts = null;
  var charLoading = false;
  var charSearchTimer = null;
  var jobKind = 'generate';
  var editSource = null;
  var lastGenImage = null;
  var lastEditImage = null;
  function el(id){ return document.getElementById(id); }
  function authUrl(u){ if(!token) return u; return u + (u.indexOf('?') >= 0 ? '&' : '?') + 'token=' + encodeURIComponent(token); }
  async function api(path, opts){
    opts = opts || {};
    opts.headers = opts.headers || {};
    if (token) opts.headers['X-Lu-Token'] = token;
    var r = await fetch(path, opts);
    var d = await r.json().catch(function(){ return {}; });
    if (r.status === 401) { showLogin(); throw new Error('口令无效'); }
    if (!r.ok || d.ok === false) { throw new Error((d.error && d.error.message) || ('请求失败 ' + r.status)); }
    return d;
  }
  function showLogin(){ el('login').style.display = 'flex'; el('app').style.display = 'none'; }
  function showApp(){ el('login').style.display = 'none'; el('app').style.display = 'block'; }
  function setStatus(t){ el('status').textContent = t || ''; }
  function setEditStatus(t){ el('editStatus').textContent = t || ''; }
  function fmtWeight(w){ var n = Number(w); return isFinite(n) ? (Math.round(n * 100) / 100).toString() : ''; }
  function slotLabel(slot){ return slot === 'character' ? '角色' : (slot === 'style' ? '画风' : '加速'); }
  function sourceLabel(kind){ return kind === 'history' ? '来自历史' : (kind === 'job' ? '生成结果' : '本地上传'); }

  function renderActive(active){
    activeState = active || {};
    var box = el('activeBox'); box.innerHTML = '';
    ['character','style','accelerator'].forEach(function(slot){
      var a = activeState[slot];
      var card = document.createElement('div'); card.className = 'slotCard' + (a ? ' filled' : '');
      var top = document.createElement('div'); top.className = 'slotTop';
      var name = document.createElement('span'); name.className = 'slotName';
      name.textContent = slotLabel(slot) + '：' + (a ? (a.title || a.filename) : '未选择');
      top.appendChild(name);
      if (a) { var w = document.createElement('span'); w.className = 'slotWeight'; w.id = 'slotW_' + slot; w.textContent = fmtWeight(a.weight); top.appendChild(w); }
      card.appendChild(top);
      if (a) {
        var range = document.createElement('input'); range.type = 'range'; range.min = '0.2'; range.max = '1.5'; range.step = '0.05'; range.value = String(a.weight); range.className = 'slotRange';
        range.setAttribute('aria-label', slotLabel(slot) + ' 权重');
        range.addEventListener('input', function(){
          var val = parseFloat(range.value); if (el('slotW_' + slot)) el('slotW_' + slot).textContent = fmtWeight(val);
          a.weight = val; scheduleWeight(slot, val);
        });
        card.appendChild(range);
      }
      box.appendChild(card);
    });
  }
  function scheduleWeight(slot, weight){
    if (weightTimers[slot]) clearTimeout(weightTimers[slot]);
    weightTimers[slot] = setTimeout(async function(){
      try {
        var d = await api('/api/weight', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ slot: slot, weight: weight }) });
        activeState = d.active || activeState;
        if (currentMode === 'gen') setStatus('已保存' + slotLabel(slot) + '权重 ' + fmtWeight(d.weight)); else setEditStatus('已保存' + slotLabel(slot) + '权重 ' + fmtWeight(d.weight));
      } catch (e) { if (currentMode === 'gen') setStatus('保存权重失败：' + e.message); else setEditStatus('保存权重失败：' + e.message); }
    }, 350);
  }

  function renderLoras(){
    var tabs = el('loraTabs'); tabs.innerHTML = '';
    var counts = { all: loraItems.length, character: 0, style: 0, accelerator: 0, other: 0 };
    loraItems.forEach(function(it){ var key = it.slot || 'other'; if (counts[key] !== undefined) counts[key]++; });
    [['all','全部'],['character','角色'],['style','画风'],['accelerator','加速'],['other','其他']].forEach(function(pair){
      var b = document.createElement('button'); b.type = 'button'; b.className = 'loraTab' + (loraFilter === pair[0] ? ' active' : ''); b.textContent = pair[1] + ' ' + counts[pair[0]];
      b.addEventListener('click', function(){ loraFilter = pair[0]; renderLoras(); });
      tabs.appendChild(b);
    });
    el('loraFoldCount').textContent = '· ' + loraItems.length + ' 个';
    var q = loraQuery.trim().toLowerCase();
    var list = el('loraList'); list.innerHTML = '';
    var filtered = loraItems.filter(function(it){
      var slotKey = it.slot || 'other';
      if (loraFilter !== 'all' && slotKey !== loraFilter) return false;
      if (!q) return true;
      return ((it.title || '') + ' ' + (it.filename || '') + ' ' + (it.category || '') + ' ' + (it.trigger || '')).toLowerCase().indexOf(q) >= 0;
    });
    filtered.slice(0, 100).forEach(function(it){
      var act = !!(it.slot && activeState[it.slot] && activeState[it.slot].filename === it.filename);
      var b = document.createElement('button'); b.type = 'button'; b.className = 'loraItem' + (act ? ' selected' : '') + (it.slot ? '' : ' disabled');
      if (!it.slot) b.disabled = true;
      b.addEventListener('click', function(){ if (it.slot) selectLora(it); });
      var thumb = document.createElement('div'); thumb.className = 'loraThumb';
      if (it.coverUrl) {
        var img = document.createElement('img'); img.loading = 'lazy'; img.alt = ''; img.src = authUrl(it.coverUrl);
        img.addEventListener('error', function(){ img.style.display = 'none'; thumb.textContent = (it.title || '?').slice(0, 1); });
        thumb.appendChild(img);
      } else { thumb.textContent = (it.title || '?').slice(0, 1); }
      b.appendChild(thumb);
      var body = document.createElement('div'); body.className = 'loraBody';
      var title = document.createElement('span'); title.className = 'loraTitle'; title.textContent = it.title || it.name || it.filename; body.appendChild(title);
      var cat = document.createElement('span'); cat.className = 'loraCat';
      cat.textContent = act ? ('✓ 当前' + slotLabel(it.slot) + ' · 再点取消') : (it.category || '未分类');
      body.appendChild(cat);
      if (it.trigger) { var tr = document.createElement('span'); tr.className = 'loraTrigger'; tr.textContent = it.trigger; body.appendChild(tr); }
      b.appendChild(body); list.appendChild(b);
    });
    if (filtered.length === 0) { var m = document.createElement('div'); m.className = 'muted'; m.textContent = '没有匹配的 LoRA'; list.appendChild(m); }
  }
  async function refreshLoras(){
    var d = await api('/api/loras');
    loraItems = Array.isArray(d.items) ? d.items : [];
    if (d.active) activeState = d.active;
    renderLoras();
  }
  async function selectLora(item){
    try {
      var d = await api('/api/select', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ filename: item.filename }) });
      activeState = d.active || activeState;
      renderActive(activeState); renderLoras();
      if (item.slot === 'character') {
        try {
          if (d.deselected) { await refreshIdentity(); }
          else { await saveIdentity({ characterId: null }); }
        } catch (e2) {}
      }
      var msg = d.deselected ? ('已取消选择：' + (item.title || item.filename)) : ('已选择 ' + (item.title || item.filename));
      if (currentMode === 'gen') setStatus(msg); else setEditStatus(msg);
    } catch (e) { if (currentMode === 'gen') setStatus('选择失败：' + e.message); else setEditStatus('选择失败：' + e.message); }
  }

  function identityLabelText(id){
    if (!id || typeof id !== 'object') return '';
    if (id.kind === 'lora') return (id.source === 'manual' ? '角色LoRA·手动' : '角色LoRA·自动') + (id.displayName ? ' · ' + id.displayName : '') + (id.weight != null ? ' @' + fmtWeight(id.weight) : '');
    if (id.kind === 'prompt') return (id.source === 'forced-prompt' ? '提示词锚定·仅提示词' : '提示词锚定·未找到角色LoRA') + (id.displayName ? ' · ' + id.displayName : '') + '（' + ((id.anchors || []).length) + '项）';
    if (id.kind === 'none' || id.kind === 'off') return id.mode === 'off' ? '角色身份已关闭' : '';
    return '';
  }
  function renderIdentity(){
    var box = el('identityBox'); if (!box) return;
    var id = identityState || { mode: 'auto', characterId: null };
    var res = identityResolved || {};
    var kind = res.kind || 'none';
    var label = '未选择角色'; var detail = '在下方「角色库」选一名角色：有角色 LoRA 用 LoRA，没有就用提示词锚定。'; var cls = '';
    if (kind === 'lora') { label = (res.source === 'manual' ? '角色 LoRA · 手动' : '角色 LoRA · 自动') + (res.displayName ? ' · ' + res.displayName : ''); detail = (res.title || res.filename || '') + (res.weight != null ? ' @ ' + fmtWeight(res.weight) : '') + (res.source === 'manual' ? ' · 手动选卡优先' : ''); cls = 'lora'; }
    else if (kind === 'prompt') { label = (res.source === 'forced-prompt' ? '提示词锚定 · 仅提示词' : '提示词锚定 · 未找到角色 LoRA') + (res.displayName ? ' · ' + res.displayName : ''); detail = (res.anchors || []).join(' · '); cls = 'prompt'; }
    else if (res.mode === 'off') { label = '角色身份已关闭'; detail = '不指定角色，回到自由生成。'; cls = 'off'; }
    box.innerHTML = '';
    var badge = document.createElement('span'); badge.className = 'idBadge ' + cls; badge.textContent = id.mode === 'auto' ? 'AUTO' : (id.mode === 'prompt' ? 'PROMPT' : 'OFF'); box.appendChild(badge); box.appendChild(document.createTextNode(label));
    el('identityDetail').textContent = detail;
    var modes = el('identityModes'); modes.style.display = id.characterId ? 'flex' : 'none';
    Array.prototype.forEach.call(modes.querySelectorAll('[data-identity-mode]'), function(b){ b.classList.toggle('active', b.getAttribute('data-identity-mode') === id.mode); });
  }
  async function refreshIdentity(){
    try { var d = await api('/api/identity'); identityState = d.identity || null; identityResolved = d.resolved || null; renderIdentity(); } catch (e) {}
  }
  async function saveIdentity(patch){
    var d = await api('/api/identity', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(patch) });
    identityState = d.identity || identityState; identityResolved = d.resolved || identityResolved; renderIdentity(); return d;
  }
  function renderCharFilters(){
    var tabs = el('charFilters'); tabs.innerHTML = ''; if (!charCounts) return;
    [['all', '全部', charCounts.total], ['lora', '有 LoRA', charCounts.withLora], ['prompt', '仅锚点', charCounts.promptOnly], ['candidates', '待确认', charCounts.withCandidates || 0]].forEach(function(p){
      var b = document.createElement('button'); b.type = 'button'; b.className = 'loraTab' + (charFilter === p[0] ? ' active' : ''); b.textContent = p[1] + ' ' + p[2];
      b.addEventListener('click', function(){ charFilter = p[0]; loadChars(1, false); });
      tabs.appendChild(b);
    });
  }
  function renderChars(){
    el('charFoldCount').textContent = '· ' + charTotal + ' 位';
    renderCharFilters();
    var list = el('charList'); list.innerHTML = '';
    charItems.forEach(function(it){
      var selected = !!(identityState && identityState.characterId === it.id);
      var b = document.createElement('button'); b.type = 'button'; b.className = 'loraItem' + (selected ? ' selected' : '');
      b.addEventListener('click', function(){ selectCharacter(it); });
      var thumb = document.createElement('div'); thumb.className = 'loraThumb';
      if (it.thumbUrl) { var img = document.createElement('img'); img.loading = 'lazy'; img.alt = ''; img.src = authUrl(it.thumbUrl); img.addEventListener('error', function(){ img.style.display = 'none'; thumb.textContent = (it.zh || '?').slice(0, 1); }); thumb.appendChild(img); } else { thumb.textContent = (it.zh || '?').slice(0, 1); }
      b.appendChild(thumb);
      var body = document.createElement('div'); body.className = 'loraBody';
      var title = document.createElement('span'); title.className = 'loraTitle'; title.textContent = (it.zh || it.name) + ' · ' + it.name; body.appendChild(title);
      var meta = document.createElement('span'); meta.className = 'charMeta';
      var bl = document.createElement('span'); bl.className = 'charBadge' + (it.hasLora ? '' : ' anchor'); bl.textContent = it.hasLora ? ('LoRA ×' + it.loraCount) : ('锚点 ' + it.anchorCount); meta.appendChild(bl);
      meta.appendChild(document.createTextNode(it.work || ''));
      if (it.candidateCount > 0) { var bc = document.createElement('span'); bc.className = 'charBadge'; bc.style.marginLeft = '4px'; bc.textContent = '待确认 ' + it.candidateCount; meta.appendChild(bc); }
      body.appendChild(meta);
      b.appendChild(body); list.appendChild(b);
    });
    if (!charItems.length && !charLoading) { var m = document.createElement('div'); m.className = 'muted'; m.textContent = '没有匹配的角色'; list.appendChild(m); }
    el('charMore').style.display = charItems.length < charTotal ? 'block' : 'none';
    el('charMore').textContent = '加载更多（已显示 ' + charItems.length + ' / ' + charTotal + '）';
  }
  async function loadChars(page, append){
    if (charLoading) return; charLoading = true;
    try {
      var qs = '?page=' + page + '&pageSize=24&sort=pop&lora=' + encodeURIComponent(charFilter) + (charQuery.trim() ? '&q=' + encodeURIComponent(charQuery.trim()) : '');
      var d = await api('/api/characters' + qs);
      var incoming = Array.isArray(d.items) ? d.items : [];
      charItems = append ? charItems.concat(incoming) : incoming; charPage = page; charTotal = d.total || incoming.length; charCounts = d.counts || charCounts;
      renderChars();
    } catch (e) { el('charList').innerHTML = ''; var m = document.createElement('div'); m.className = 'muted'; m.textContent = '角色库加载失败：' + e.message; el('charList').appendChild(m); }
    finally { charLoading = false; }
  }
  async function selectCharacter(it){
    try {
      if (identityState && identityState.characterId === it.id) { await saveIdentity({ characterId: null }); loadChars(1, false); return; }
      if (activeState.character) {
        try { var d = await api('/api/select', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ filename: activeState.character.filename }) }); activeState = d.active || activeState; renderActive(activeState); renderLoras(); } catch (e0) {}
      }
      var mode = (identityState && identityState.mode === 'off') ? 'auto' : ((identityState && identityState.mode) || 'auto');
      await saveIdentity({ characterId: it.id, mode: mode });
      setStatus('已选角色：' + (it.zh || it.name) + ' · ' + (identityResolved && identityResolved.kind === 'lora' ? '角色 LoRA' : '提示词锚定'));
      loadChars(1, false);
    } catch (e) { setStatus('选择角色失败：' + e.message); }
  }

  function splitTokens(text){ return String(text || '').split(/[\\n,，]+/u).map(function(t){ return t.trim(); }).filter(Boolean); }
  function appendTagPrompt(text, prompt){
    var tokens = splitTokens(prompt); if (!tokens.length) return text;
    var existing = {}; splitTokens(text).forEach(function(t){ existing[t.toLowerCase()] = true; });
    var missing = []; tokens.forEach(function(t){ var k = t.toLowerCase(); if (!existing[k]) { existing[k] = true; missing.push(t); } });
    if (!missing.length) return text;
    var base = String(text || '').trim();
    if (!base) return missing.join(', ');
    return base + (/,|，$/.test(base) ? ' ' : ', ') + missing.join(', ');
  }
  function removePromptKeys(text, keys){
    if (!text || !keys.size) return text;
    var tokens = splitTokens(text); var kept = tokens.filter(function(t){ return !keys.has(t.toLowerCase()); });
    return kept.length === tokens.length ? text : kept.join(', ');
  }
  function syncTagOwners(){
    var text = el('prompt').value;
    var activeIds = Object.keys(activeTagOwners);
    if (!activeIds.length) return;
    if (text.trim() === '') { activeTagOwners = {}; renderTags(); return; }
    var present = {}; splitTokens(text).forEach(function(t){ present[t.toLowerCase()] = true; });
    var changed = false;
    activeIds.forEach(function(id){
      var owned = activeTagOwners[id] || [];
      if (owned.length > 0) { if (!owned.some(function(k){ return present[k]; })) { delete activeTagOwners[id]; changed = true; } }
      else { var tag = tagItems.find(function(t){ return t.id === id; }); if (tag && !splitTokens(tag.prompt).some(function(t){ return present[t.toLowerCase()]; })) { delete activeTagOwners[id]; changed = true; } }
    });
    if (changed) renderTags();
  }
  function toggleTag(tag){
    var isActive = Object.prototype.hasOwnProperty.call(activeTagOwners, tag.id);
    var ta = el('prompt');
    if (isActive) {
      var owned = activeTagOwners[tag.id] || [];
      var others = {}; Object.keys(activeTagOwners).forEach(function(id){ if (id !== tag.id) (activeTagOwners[id] || []).forEach(function(k){ others[k] = true; }); });
      var removable = new Set(owned.filter(function(k){ return !others[k]; }));
      ta.value = removePromptKeys(ta.value, removable);
      delete activeTagOwners[tag.id];
    } else {
      var present = {}; splitTokens(ta.value).forEach(function(t){ present[t.toLowerCase()] = true; });
      var added = []; splitTokens(tag.prompt).forEach(function(t){ var k = t.toLowerCase(); if (!present[k]) { present[k] = true; added.push(k); } });
      ta.value = appendTagPrompt(ta.value, tag.prompt);
      activeTagOwners[tag.id] = added;
    }
    renderTags();
  }
  function renderTags(){
    var tabs = el('tagTabs'); tabs.innerHTML = '';
    var counts = { all: tagItems.length };
    tagItems.forEach(function(t){ var g = t.group || '其他'; counts[g] = (counts[g] || 0) + 1; });
    var keys = ['all'].concat(tagGroups);
    var effective = tagQuery.trim() ? 'all' : tagGroup;
    keys.forEach(function(key){
      var b = document.createElement('button'); b.type = 'button'; b.className = 'loraTab' + (effective === key ? ' active' : '');
      var label = key === 'all' ? '全部' : key;
      b.textContent = label + ' ' + (counts[key] || 0);
      b.addEventListener('click', function(){ tagGroup = key === 'all' ? 'all' : key; tagQuery = ''; el('tagSearch').value = ''; renderTags(); });
      tabs.appendChild(b);
    });
    el('tagFoldCount').textContent = '· ' + tagItems.length + ' 个';
    var q = tagQuery.trim().toLowerCase();
    var list = el('tagList'); list.innerHTML = '';
    var filtered = tagItems.filter(function(t){
      if (!q && tagGroup !== 'all' && t.group !== tagGroup) return false;
      if (!q) return true;
      return ((t.zh || '') + ' ' + (t.prompt || '') + ' ' + (t.group || '')).toLowerCase().indexOf(q) >= 0;
    });
    filtered.forEach(function(t){
      var active = Object.prototype.hasOwnProperty.call(activeTagOwners, t.id);
      var b = document.createElement('button'); b.type = 'button'; b.className = 'tagChip' + (active ? ' active' : ''); b.setAttribute('aria-pressed', active ? 'true' : 'false'); b.title = t.zh + ' — ' + t.prompt + (active ? ' · 再点取消' : '');
      var zh = document.createElement('span'); zh.className = 'tagZh'; zh.textContent = t.zh; b.appendChild(zh);
      var en = document.createElement('span'); en.className = 'tagEn'; en.textContent = t.prompt; b.appendChild(en);
      b.addEventListener('click', function(){ toggleTag(t); });
      list.appendChild(b);
    });
    if (!filtered.length) { var m = document.createElement('div'); m.className = 'muted'; m.textContent = '没有匹配的标签'; list.appendChild(m); }
  }
  async function refreshTags(){
    var d = await api('/api/tags');
    tagGroups = Array.isArray(d.groups) ? d.groups : [];
    tagItems = Array.isArray(d.tags) ? d.tags : [];
    if (tagGroup !== 'all' && tagGroups.indexOf(tagGroup) < 0) tagGroup = tagGroups.length ? tagGroups[0] : 'all';
    renderTags();
  }

  var pendingHistoryDelete = null;
  function closeHistoryDelete(){ pendingHistoryDelete = null; el('histDeleteModal').style.display = 'none'; }
  function askHistoryDelete(item){
    pendingHistoryDelete = item;
    el('histDeleteErr').textContent = '';
    var prev = el('histDeletePreview'); prev.innerHTML = '';
    var pimg = document.createElement('img'); pimg.src = authUrl(item.image); pimg.alt = ''; prev.appendChild(pimg);
    el('histDeleteModal').style.display = 'flex';
  }
  async function confirmHistoryDelete(){
    if (!pendingHistoryDelete) return;
    var item = pendingHistoryDelete;
    var okBtn = el('histDeleteOk'); okBtn.disabled = true; okBtn.textContent = '删除中…';
    try {
      await api('/api/history?id=' + encodeURIComponent(item.id), { method: 'DELETE' });
      if (editSource && editSource.kind === 'history' && editSource.id === item.id) { editSource = null; updateEditSourceUI(); }
      historyItems = historyItems.filter(function(h){ return h.id !== item.id; });
      renderHistory(historyItems);
      if (currentMode === 'gen') setStatus('已删除这张历史图片'); else setEditStatus('已删除这张历史图片');
      closeHistoryDelete();
    } catch (e) {
      el('histDeleteErr').textContent = '删除失败：' + (e && e.message ? e.message : '未知错误');
    } finally { okBtn.disabled = false; okBtn.textContent = '删除'; }
  }
  function historyDeleteButton(item){
    var btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'histDelete'; btn.title = '删除这张历史图片'; btn.setAttribute('aria-label', '删除这张历史图片');
    btn.innerHTML = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.8 4.2h10.4M6.2 4.2V2.8h3.6v1.4M4.2 4.2l.6 8.2h6.4l.6-8.2M6.7 6.6v3.8M9.3 6.6v3.8"/></svg>';
    btn.addEventListener('click', function(ev){ ev.preventDefault(); ev.stopPropagation(); askHistoryDelete(item); });
    return btn;
  }
  el('histDeleteCancel').addEventListener('click', function(){ if (el('histDeleteOk').disabled) return; closeHistoryDelete(); });
  el('histDeleteOk').addEventListener('click', confirmHistoryDelete);
  el('histDeleteModal').addEventListener('click', function(ev){ if (ev.target === ev.currentTarget && !el('histDeleteOk').disabled) closeHistoryDelete(); });
  document.addEventListener('keydown', function(ev){ if (ev.key === 'Escape' && el('histDeleteModal').style.display !== 'none' && !el('histDeleteOk').disabled) closeHistoryDelete(); });
  function renderHistory(list){
    historyItems = Array.isArray(list) ? list : [];
    var box = el('history'); box.innerHTML = '';
    el('historyTitle').textContent = currentMode === 'edit' ? '最近历史 · 点一张作为改图底图' : '最近历史';
    if (!historyItems.length) { var m = document.createElement('div'); m.className = 'muted'; m.textContent = '还没有历史'; box.appendChild(m); return; }
    historyItems.forEach(function(item){
      var img = document.createElement('img'); img.src = authUrl(item.image); img.loading = 'lazy'; img.alt = '';
      var cap = document.createElement('span'); cap.className = 'histCap';
      cap.textContent = (item.mode === 'edit' ? '改图 · ' : '') + new Date(item.finishedAt || item.createdAt).toLocaleString();
      var wrap = document.createElement('div'); wrap.className = 'histItemWrap';
      if (currentMode === 'edit') {
        var b = document.createElement('button'); b.type = 'button'; b.className = 'histItem' + (editSource && editSource.kind === 'history' && editSource.id === item.id ? ' selected' : '');
        b.appendChild(img); b.appendChild(cap);
        b.addEventListener('click', function(){
          editSource = { kind: 'history', id: item.id, url: item.image, filename: item.filename || 'history' };
          updateEditSourceUI(); renderHistory(historyItems); setEditStatus('已选择历史图片作为底图');
          el('editInstruction').scrollIntoView({ behavior: 'smooth', block: 'center' });
        });
        wrap.appendChild(b);
      } else {
        var a = document.createElement('a'); a.className = 'histItem'; a.href = authUrl(item.image); a.target = '_blank'; a.rel = 'noreferrer';
        a.appendChild(img); a.appendChild(cap); wrap.appendChild(a);
      }
      wrap.appendChild(historyDeleteButton(item));
      box.appendChild(wrap);
    });
  }
  function updateEditSourceUI(){
    if (editSource) {
      el('editSourceImg').src = authUrl(editSource.url); el('editSourceImg').style.display = 'block';
      el('editSourceEmpty').style.display = 'none';
      el('editSourceBadge').textContent = sourceLabel(editSource.kind);
      el('editSourceName').textContent = editSource.filename || '';
    } else {
      el('editSourceImg').style.display = 'none'; el('editSourceImg').removeAttribute('src');
      el('editSourceEmpty').style.display = 'inline';
      el('editSourceBadge').textContent = ''; el('editSourceName').textContent = '';
    }
  }
  function switchMode(mode){
    currentMode = mode;
    el('panelGen').style.display = mode === 'gen' ? 'block' : 'none';
    el('panelEdit').style.display = mode === 'edit' ? 'block' : 'none';
    el('modeGen').classList.toggle('active', mode === 'gen');
    el('modeEdit').classList.toggle('active', mode === 'edit');
    renderHistory(historyItems);
  }

  async function refreshState(){
    var d = await api('/api/state');
    if (d.identity !== undefined) { identityState = d.identity; identityResolved = d.identityResolved || null; renderIdentity(); }
    renderActive(d.active); renderHistory(d.history); updateEditSourceUI();
    if (loraItems.length === 0) await refreshLoras(); else renderLoras();
    if (tagItems.length === 0) await refreshTags(); else renderTags();
  }
  function showResult(job){
    if (!job || !job.images || !job.images.length) return;
    var im = job.images[0]; lastGenImage = { jobId: job.id, url: im.url, filename: im.filename || 'generated.png' };
    el('result').style.display = 'block';
    el('resultImg').src = authUrl(im.url);
    el('saveLink').href = authUrl(im.downloadUrl || im.url);
    el('resultMeta').textContent = [identityLabelText(job.identity), 'seed ' + job.seed, job.steps + ' steps'].filter(Boolean).join(' · ');
  }
  function showEditResult(job){
    if (!job || !job.images || !job.images.length) return;
    var im = job.images[0]; lastEditImage = { jobId: job.id, url: im.url, filename: im.filename || 'edited.png' };
    el('editResult').style.display = 'block';
    el('editResultImg').src = authUrl(im.url);
    el('editSave').href = authUrl(im.downloadUrl || im.url);
    el('editResultMeta').textContent = 'seed ' + job.seed + ' · ' + job.steps + ' steps';
  }
  async function pollJob(){
    if (!currentJob) return;
    try {
      var d = await api('/api/job?id=' + encodeURIComponent(currentJob)); var job = d.job;
      if (job.status === 'done') {
        busy = false;
        if (jobKind === 'edit') { el('editBtn').disabled = false; el('editBtn').textContent = '开始改图'; setEditStatus('改图完成'); showEditResult(job); }
        else { el('genBtn').disabled = false; el('genBtn').textContent = '生成'; setStatus('生成完成'); showResult(job); }
        refreshState();
        return;
      }
      if (job.status === 'error') {
        busy = false; var msg = (job.error && job.error.message) || '未知错误';
        if (jobKind === 'edit') { el('editBtn').disabled = false; el('editBtn').textContent = '开始改图'; setEditStatus('改图失败：' + msg); }
        else { el('genBtn').disabled = false; el('genBtn').textContent = '生成'; setStatus('生成失败：' + msg); }
        return;
      }
      var phase = (job.phase || '处理中') + '…';
      if (jobKind === 'edit') setEditStatus(phase); else setStatus(phase);
      setTimeout(pollJob, 1200);
    } catch (e) {
      busy = false;
      if (jobKind === 'edit') { el('editBtn').disabled = false; el('editBtn').textContent = '开始改图'; setEditStatus('查询失败：' + e.message); }
      else { el('genBtn').disabled = false; el('genBtn').textContent = '生成'; setStatus('查询失败：' + e.message); }
    }
  }
  async function startGenerate(){
    var text = el('prompt').value.trim();
    if (!text) { setStatus('先写一句想画什么，或点下面的标签'); return; }
    if (busy) return;
    busy = true; el('result').style.display = 'none'; el('genBtn').disabled = true; el('genBtn').textContent = '提交中…'; setStatus('正在优化提示词并提交…');
    try {
      var d = await api('/api/generate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: text }) });
      jobKind = 'generate'; currentJob = d.jobId; el('genBtn').textContent = '生成中…'; pollJob();
    } catch (e) { busy = false; el('genBtn').disabled = false; el('genBtn').textContent = '生成'; setStatus('失败：' + e.message); }
  }
  async function startEdit(){
    if (!editSource) { setEditStatus('先从历史里点一张，或上传/拍照一张作为底图'); return; }
    var text = el('editInstruction').value.trim();
    if (!text) { setEditStatus('先写一句话说明想怎么改'); return; }
    if (busy) return;
    busy = true; el('editResult').style.display = 'none'; el('editBtn').disabled = true; el('editBtn').textContent = '提交中…'; setEditStatus('正在优化改图提示词并提交…');
    try {
      var payload = { instruction: text, strength: parseFloat(el('editStrength').value) };
      if (editSource.kind === 'history') payload.sourceHistoryId = editSource.id;
      else if (editSource.kind === 'job') payload.sourceJobId = editSource.id;
      else payload.sourceInputId = editSource.id;
      var d = await api('/api/edit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      jobKind = 'edit'; currentJob = d.jobId; el('editBtn').textContent = '改图中…'; pollJob();
    } catch (e) { busy = false; el('editBtn').disabled = false; el('editBtn').textContent = '开始改图'; setEditStatus('失败：' + e.message); }
  }
  async function uploadEditFile(file){
    if (!file) return;
    if (!/^image\\/(png|jpeg|webp)$/u.test(file.type)) { setEditStatus('只支持 PNG / JPEG / WebP 图片'); return; }
    if (file.size > 25 * 1024 * 1024) { setEditStatus('图片太大（最多 25 MB）'); return; }
    setEditStatus('正在上传底图…');
    try {
      var r = await fetch('/api/edit/upload', { method: 'POST', headers: { 'X-Lu-Token': token, 'Content-Type': file.type }, body: file });
      var d = await r.json().catch(function(){ return {}; });
      if (r.status === 401) { showLogin(); throw new Error('口令无效'); }
      if (!r.ok || d.ok === false) throw new Error((d.error && d.error.message) || ('上传失败 ' + r.status));
      editSource = { kind: 'upload', id: d.id, url: d.url, filename: d.filename || file.name };
      updateEditSourceUI(); renderHistory(historyItems); setEditStatus('底图已上传，可以写改图要求了');
    } catch (e) { setEditStatus('上传失败：' + e.message); }
  }

  var mobileTheme = 'day';
  try { var savedTheme = localStorage.getItem('lu_mobile_theme'); if (savedTheme === 'day' || savedTheme === 'night') mobileTheme = savedTheme; } catch (e) {}
  function applyMobileTheme(){
    document.documentElement.setAttribute('data-theme', mobileTheme);
    var btn = el('themeBtn'); if (btn) btn.textContent = mobileTheme === 'day' ? '切换到黑夜' : '切换到白天';
  }
  applyMobileTheme();
  el('themeBtn').addEventListener('click', function(){ mobileTheme = mobileTheme === 'day' ? 'night' : 'day'; try { localStorage.setItem('lu_mobile_theme', mobileTheme); } catch (e) {} applyMobileTheme(); });
  el('charToggle').addEventListener('click', function(){ el('charFold').open = true; if (charItems.length === 0) loadChars(1, false); try { el('charFold').scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {} });
  el('charMore').addEventListener('click', function(){ loadChars(charPage + 1, true); });
  el('charSearch').addEventListener('input', function(){ charQuery = el('charSearch').value; if (charSearchTimer) clearTimeout(charSearchTimer); charSearchTimer = setTimeout(function(){ loadChars(1, false); }, 300); });
  el('charFold').addEventListener('toggle', function(){ if (el('charFold').open && charItems.length === 0) loadChars(1, false); });
  Array.prototype.forEach.call(document.querySelectorAll('[data-identity-mode]'), function(b){ b.addEventListener('click', async function(){ try { await saveIdentity({ mode: b.getAttribute('data-identity-mode') }); setStatus('角色身份模式：' + b.textContent); } catch (e) { setStatus('保存身份模式失败：' + e.message); } }); });
  el('loginBtn').addEventListener('click', async function(){
    token = el('tokenInput').value.trim();
    if (!token) { el('loginErr').textContent = '请输入访问口令'; return; }
    el('loginErr').textContent = '';
    try { localStorage.setItem('lu_mobile_token', token); await refreshState(); showApp(); }
    catch (e) { el('loginErr').textContent = e.message || '口令无效'; }
  });
  el('tokenInput').addEventListener('keydown', function(e){ if (e.key === 'Enter') el('loginBtn').click(); });
  el('modeGen').addEventListener('click', function(){ switchMode('gen'); });
  el('modeEdit').addEventListener('click', function(){ switchMode('edit'); });
  el('genBtn').addEventListener('click', startGenerate);
  el('editBtn').addEventListener('click', startEdit);
  el('againBtn').addEventListener('click', function(){ el('prompt').focus(); el('prompt').select(); });
  el('clearPrompt').addEventListener('click', function(){ el('prompt').value = ''; activeTagOwners = {}; renderTags(); setStatus(''); el('prompt').focus(); });
  el('prompt').addEventListener('input', syncTagOwners);
  el('loraSearch').addEventListener('input', function(){ loraQuery = el('loraSearch').value; renderLoras(); });
  el('tagSearch').addEventListener('input', function(){ tagQuery = el('tagSearch').value; renderTags(); });
  el('editStrength').addEventListener('input', function(){ el('editStrengthVal').textContent = fmtWeight(el('editStrength').value); });
  el('editClearSource').addEventListener('click', function(){ editSource = null; updateEditSourceUI(); renderHistory(historyItems); setEditStatus(''); });
  el('editFile').addEventListener('change', async function(){ var f = el('editFile').files && el('editFile').files[0]; el('editFile').value = ''; await uploadEditFile(f); });
  el('editFromGen').addEventListener('click', function(){ if (lastGenImage) { editSource = { kind: 'job', id: lastGenImage.jobId, url: lastGenImage.url, filename: lastGenImage.filename }; updateEditSourceUI(); switchMode('edit'); el('editInstruction').focus(); setEditStatus('已把生成结果设为底图，写一句话开始改图'); } });
  el('editAgain').addEventListener('click', function(){ if (lastEditImage) { editSource = { kind: 'job', id: lastEditImage.jobId, url: lastEditImage.url, filename: lastEditImage.filename }; updateEditSourceUI(); renderHistory(historyItems); el('editInstruction').focus(); el('editInstruction').select(); setEditStatus('已把改图结果设为底图，可以继续改'); } });
  if (token) { refreshState().then(showApp).catch(function(){ showLogin(); }); } else { showLogin(); }
})();
</script>
</body>
</html>
`

export class MobileServer {
  constructor({ store, generator, historyStore, tagStore = null, characterStore = null, port = 8787, host = '0.0.0.0', tokenFile = DEFAULT_MOBILE_TOKEN_FILE, editDir = path.join(MOBILE_CONFIG.dataDir, 'edit_inputs') } = {}) {
    this.store = store
    this.generator = generator
    this.historyStore = historyStore
    this.tagStore = tagStore
    this.characterStore = characterStore
    this.editDir = editDir
    this.port = Number(port) || 8787
    this.host = host
    this.tokenFile = tokenFile
    this.server = null
    this.actualPort = this.port
    this.running = false
    this.error = null
    this.token = ''
  }

  async _loadToken() {
    try {
      const existing = (await fs.readFile(this.tokenFile, 'utf8')).trim()
      if (existing.length >= 16) { this.token = existing; return }
    } catch {}
    const token = randomBytes(18).toString('base64url')
    await fs.mkdir(path.dirname(this.tokenFile), { recursive: true })
    await fs.writeFile(this.tokenFile, token + '\n', { encoding: 'utf8', mode: 0o600 })
    this.token = token
  }

  async start() {
    if (this.server) return this
    await this._loadToken()
    const createServer = () => http.createServer((req, res) => {
      this._handle(req, res).catch((error) => {
        if (res.headersSent) { res.destroy(); return }
        try { mobileError(res, error) } catch {}
      })
    })
    // Preferred port first; if it is taken on this machine, walk a short range and finally let the
    // OS assign a free port. The real port is reported through info().port / urls.
    const preferred = Number(this.port) || 8787
    const candidates = [preferred]
    if (preferred !== 0) for (let offset = 1; offset <= 10; offset += 1) candidates.push(preferred + offset)
    candidates.push(0)
    let lastError = null
    for (const port of candidates) {
      const server = createServer()
      try {
        await new Promise((resolve, reject) => {
          const onError = (error) => { server.off('listening', onListening); this.error = error.message; reject(error) }
          const onListening = () => { server.off('error', onError); resolve() }
          server.once('error', onError)
          server.once('listening', onListening)
          server.listen(port, this.host)
        })
        this.server = server
        this.actualPort = server.address().port
        this.running = true
        this.error = null
        return this
      } catch (error) {
        lastError = error
        try { server.close() } catch {}
        // Only a busy port is retried; any other listen error (bad host etc.) stops here.
        if (!error || error.code !== 'EADDRINUSE') break
      }
    }
    this.running = false
    this.error = lastError ? lastError.message : 'mobile server failed to start'
    throw lastError || new Error(this.error)
  }

  async stop() {
    const server = this.server
    this.server = null
    this.running = false
    if (!server) return
    await new Promise((resolve) => server.close(() => resolve()))
  }

  info() {
    const urls = []
    if (this.running) {
      const port = this.actualPort || this.port
      for (const entries of Object.values(os.networkInterfaces())) {
        for (const entry of entries || []) {
          if (entry.family !== 'IPv4' || entry.internal || String(entry.address).startsWith('169.254.')) continue
          urls.push(`http://${entry.address}:${port}/`)
        }
      }
    }
    return { running: this.running, host: this.host, port: this.actualPort || this.port, urls: [...new Set(urls)], token: this.token, error: this.error || null }
  }

  _authorized(req, url) {
    const supplied = req.headers['x-lu-token'] || url.searchParams.get('token') || cookieValue(req, 'lu_token')
    if (typeof supplied !== 'string' || supplied.length === 0 || this.token.length === 0) return false
    const a = Buffer.from(this.token)
    const b = Buffer.from(supplied)
    return a.length === b.length && timingSafeEqual(a, b)
  }

  async _handle(req, res) {
    const url = new URL(req.url ?? '/', 'http://lu-mobile.local')
    const pathname = url.pathname
    if (req.method === 'GET' && (pathname === '/' || pathname === '/m' || pathname === '/index.html')) {
      const body = Buffer.from(PAGE, 'utf8')
      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Length': body.length,
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'no-referrer',
        'Content-Security-Policy': "default-src 'self'; img-src 'self' data: blob:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'",
      })
      res.end(body)
      return
    }
    if (pathname === '/favicon.ico') { res.writeHead(204); res.end(); return }
    if (!pathname.startsWith('/api/')) { mobileJson(res, 404, { ok: false, error: { code: 'not-found', message: 'Not found' } }); return }
    if (!this._authorized(req, url)) {
      mobileJson(res, 401, { ok: false, error: { code: 'unauthorized', message: '手机访问口令无效，请在电脑端鹿Lu面板重新查看' } })
      return
    }
    if (pathname === '/api/history') {
      if (req.method !== 'DELETE') { mobileJson(res, 405, { ok: false, error: { code: 'method-not-allowed', message: 'Use DELETE' } }); return }
      if (!this.historyStore || typeof this.historyStore.remove !== 'function') { mobileJson(res, 404, { ok: false, error: { code: 'not-found', message: 'History is unavailable' } }); return }
      const id = url.searchParams.get('id') || ''
      if (id === '') { mobileJson(res, 400, { ok: false, error: { code: 'invalid-request', message: 'id must be a non-empty string' } }); return }
      try {
        const result = await this.historyStore.remove(id)
        mobileJson(res, 200, { ok: true, ...result })
      } catch (error) {
        mobileJson(res, 404, { ok: false, error: { code: 'history-not-found', message: (error && error.message) || '找不到这张历史记录' } })
      }
      return
    }
    if (pathname === '/api/state') {
      if (req.method !== 'GET') { mobileJson(res, 405, { ok: false, error: { code: 'method-not-allowed', message: 'Use GET' } }); return }
      const [inventory, records] = await Promise.all([this.store.inventory(), this.historyStore.list()])
      const byName = new Map((inventory.items || []).map((item) => [item.filename, item]))
      const active = {}
      for (const slot of ['character', 'style', 'accelerator']) {
        const chosen = inventory.active && inventory.active[slot]
        if (!chosen) continue
        const item = byName.get(chosen.filename)
        active[slot] = { filename: chosen.filename, weight: chosen.weight, title: (item && item.title) || chosen.filename }
      }
      const history = (records || []).slice(0, 24).map((record) => {
        const first = Array.isArray(record.images) && record.images.length > 0 ? record.images[0] : null
        const id = encodeURIComponent(record.id)
        return {
          id: record.id,
          createdAt: record.createdAt || null,
          finishedAt: record.finishedAt || null,
          mode: record.mode === 'edit' ? 'edit' : 'generate',
          text: record.text || '',
          identity: record.identity && typeof record.identity === 'object' ? record.identity : null,
          filename: first && first.filename ? first.filename : '',
          image: `/api/history-image?id=${id}&index=0`,
          download: `/api/history-image?id=${id}&index=0&download=1`,
        }
      })
      let identity = null
      let identityResolved = null
      if (this.characterStore) {
        try {
          identity = await this.characterStore.getIdentity()
          identityResolved = await this.characterStore.resolveIdentity({ inventory })
        } catch {}
      }
      mobileJson(res, 200, { ok: true, total: inventory.total || 0, active, history, identity, identityResolved })
      return
    }
    if (pathname === '/api/characters') {
      if (req.method !== 'GET') { mobileJson(res, 405, { ok: false, error: { code: 'method-not-allowed', message: 'Use GET' } }); return }
      if (!this.characterStore) { mobileJson(res, 200, { ok: false, total: 0, items: [], error: 'characters-unavailable' }); return }
      const data = await this.characterStore.list({
        q: url.searchParams.get('q') || '', work: url.searchParams.get('work') || '',
        lora: url.searchParams.get('lora') || 'all', page: url.searchParams.get('page') || 1,
        pageSize: url.searchParams.get('pageSize') || 24, sort: url.searchParams.get('sort') || 'pop',
      })
      data.items = (data.items || []).map((item) => ({ ...item, thumbUrl: item.thumbUrl ? '/api/character-thumb?file=' + encodeURIComponent(item.thumbUrl.split('file=')[1] || '') : null }))
      mobileJson(res, 200, data)
      return
    }
    if (pathname === '/api/identity') {
      if (!this.characterStore) { mobileJson(res, 503, { ok: false, error: { code: 'characters-unavailable', message: '角色库尚未就绪' } }); return }
      if (req.method === 'GET') {
        mobileJson(res, 200, { ok: true, identity: await this.characterStore.getIdentity(), resolved: await this.characterStore.resolveIdentity() })
        return
      }
      if (req.method !== 'POST') { mobileJson(res, 405, { ok: false, error: { code: 'method-not-allowed', message: 'Use GET or POST' } }); return }
      const body = await readMobileJson(req)
      const saved = await this.characterStore.setIdentity({ mode: body.mode, characterId: body.characterId, weight: body.weight })
      mobileJson(res, 200, { ...saved, resolved: await this.characterStore.resolveIdentity() })
      return
    }
    if (pathname === '/api/character-thumb') {
      if (req.method !== 'GET') { mobileJson(res, 405, { ok: false, error: { code: 'method-not-allowed', message: 'Use GET' } }); return }
      if (!this.characterStore) { mobileJson(res, 404, { ok: false, error: { code: 'not-found', message: 'Not found' } }); return }
      const thumb = await this.characterStore.readThumb(url.searchParams.get('file') || '')
      sendImage(res, { data: thumb.data, mime: thumb.mime }, false)
      return
    }
    if (pathname === '/api/loras') {
      if (req.method !== 'GET') { mobileJson(res, 405, { ok: false, error: { code: 'method-not-allowed', message: 'Use GET' } }); return }
      const inventory = await this.store.inventory()
      const items = (inventory.items || []).map((item) => ({
        filename: item.filename,
        name: item.name || item.filename,
        title: item.title || item.name || item.filename,
        category: item.category || '',
        slot: item.slot || null,
        weight: typeof item.weight === 'number' ? item.weight : null,
        trigger: Array.isArray(item.triggers) && item.triggers.length > 0 ? String(item.triggers[0]).slice(0, 120) : '',
        coverUrl: typeof item.coverUrl === 'string' && item.coverUrl.includes('/cover?')
          ? '/api' + item.coverUrl.slice(item.coverUrl.indexOf('/cover?'))
          : null,
      }))
      mobileJson(res, 200, { ok: true, total: items.length, items, active: inventory.active || {} })
      return
    }
    if (pathname === '/api/cover') {
      if (req.method !== 'GET') { mobileJson(res, 405, { ok: false, error: { code: 'method-not-allowed', message: 'Use GET' } }); return }
      if (typeof this.store.readCover !== 'function') throw new LoraStoreError('not-found', 404, 'Cover is unavailable')
      const cover = await this.store.readCover(url.searchParams.get('file') || '')
      sendImage(res, { data: cover.data, mime: cover.mime }, false)
      return
    }
    if (pathname === '/api/select') {
      if (req.method !== 'POST') { mobileJson(res, 405, { ok: false, error: { code: 'method-not-allowed', message: 'Use POST' } }); return }
      const body = await readMobileJson(req)
      if (typeof body.filename !== 'string' || body.filename === '') throw new LoraStoreError('invalid-request', 400, 'filename must be a non-empty string')
      const result = await this.store.select(body.filename)
      mobileJson(res, 200, { ok: true, active: result.active || {}, selected: result.selected || null, deselected: result.deselected === true })
      return
    }
    if (pathname === '/api/weight') {
      if (req.method !== 'POST') { mobileJson(res, 405, { ok: false, error: { code: 'method-not-allowed', message: 'Use POST' } }); return }
      const body = await readMobileJson(req)
      if (typeof body.slot !== 'string' || typeof body.weight !== 'number') throw new LoraStoreError('invalid-request', 400, 'slot and numeric weight are required')
      const result = await this.store.setWeight(body.slot, body.weight)
      mobileJson(res, 200, { ok: true, active: result.active || {}, slot: result.slot || body.slot, weight: result.weight })
      return
    }
    if (pathname === '/api/tags') {
      if (req.method !== 'GET') { mobileJson(res, 405, { ok: false, error: { code: 'method-not-allowed', message: 'Use GET' } }); return }
      if (this.tagStore === null || typeof this.tagStore.list !== 'function') {
        mobileJson(res, 200, { ok: true, groups: [], tags: [], total: 0 })
        return
      }
      const tags = await this.tagStore.list()
      mobileJson(res, 200, { ok: true, groups: tags.groups || [], tags: tags.tags || [], total: tags.total || 0 })
      return
    }
    if (pathname === '/api/edit/upload') {
      if (req.method !== 'POST') { mobileJson(res, 405, { ok: false, error: { code: 'method-not-allowed', message: 'Use POST' } }); return }
      const data = await readMobileBinary(req)
      const kind = detectImageBytes(data)
      if (kind === null) throw new LoraStoreError('invalid-request', 400, 'Only PNG, JPEG or WebP images can be uploaded')
      await fs.mkdir(this.editDir, { recursive: true })
      const id = randomBytes(12).toString('hex')
      await fs.writeFile(path.join(this.editDir, id + kind.ext), data)
      mobileJson(res, 200, { ok: true, id, url: `/api/edit-input?id=${id}`, filename: 'upload' + kind.ext })
      return
    }
    if (pathname === '/api/edit-input') {
      if (req.method !== 'GET') { mobileJson(res, 405, { ok: false, error: { code: 'method-not-allowed', message: 'Use GET' } }); return }
      const id = url.searchParams.get('id') || ''
      if (!MOBILE_EDIT_ID.test(id)) throw new LoraStoreError('invalid-request', 400, 'Invalid edit input id')
      let found = null
      for (const ext of ['.png', '.jpg', '.jpeg', '.webp']) {
        try { found = { data: await fs.readFile(path.join(this.editDir, id + ext)), ext }; break } catch (error) { if (error?.code !== 'ENOENT') throw error }
      }
      if (found === null) throw new LoraStoreError('not-found', 404, 'Edit input image not found')
      const mime = found.ext === '.png' ? 'image/png' : (found.ext === '.webp' ? 'image/webp' : 'image/jpeg')
      sendImage(res, { data: found.data, mime }, false)
      return
    }
    if (pathname === '/api/edit') {
      if (req.method !== 'POST') { mobileJson(res, 405, { ok: false, error: { code: 'method-not-allowed', message: 'Use POST' } }); return }
      if (typeof this.generator.startEdit !== 'function') throw new LoraStoreError('not-found', 404, 'Image editing is unavailable')
      const body = await readMobileJson(req)
      if (typeof body.instruction !== 'string' || body.instruction.trim() === '') throw new LoraStoreError('empty-request', 400, '先写一句话说明想怎么改图。')
      const level = typeof body.strength === 'number' && Number.isFinite(body.strength) ? body.strength : 0.55
      let inputData = null
      let inputExt = '.png'
      let inputFilename = 'source'
      if (typeof body.sourceJobId === 'string' && body.sourceJobId !== '') {
        const img = await this.generator.image(body.sourceJobId, 0)
        inputData = img.data
        inputFilename = img.filename || 'generated'
        inputExt = img.mime === 'image/jpeg' ? '.jpg' : (img.mime === 'image/webp' ? '.webp' : '.png')
      } else if (typeof body.sourceHistoryId === 'string' && body.sourceHistoryId !== '') {
        if (!this.historyStore) throw new LoraStoreError('not-found', 404, 'History is unavailable')
        const img = await this.historyStore.image(body.sourceHistoryId, 0)
        inputData = img.data
        inputFilename = img.filename || 'history'
        inputExt = img.mime === 'image/jpeg' ? '.jpg' : (img.mime === 'image/webp' ? '.webp' : '.png')
      } else if (typeof body.sourceInputId === 'string' && body.sourceInputId !== '') {
        const id = body.sourceInputId
        if (!MOBILE_EDIT_ID.test(id)) throw new LoraStoreError('invalid-request', 400, 'Invalid edit input id')
        for (const ext of ['.png', '.jpg', '.jpeg', '.webp']) {
          try { inputData = await fs.readFile(path.join(this.editDir, id + ext)); inputExt = ext; inputFilename = 'upload' + ext; break } catch (error) { if (error?.code !== 'ENOENT') throw error }
        }
        if (inputData === null) throw new LoraStoreError('not-found', 404, 'Uploaded edit image not found')
      } else {
        throw new LoraStoreError('invalid-request', 400, 'sourceHistoryId, sourceInputId or sourceJobId is required')
      }
      const jobId = await this.generator.startEdit({ inputData, inputExt, inputFilename, instruction: body.instruction, strength: level })
      mobileJson(res, 200, { ok: true, jobId })
      return
    }
    if (pathname === '/api/generate') {
      if (req.method !== 'POST') { mobileJson(res, 405, { ok: false, error: { code: 'method-not-allowed', message: 'Use POST' } }); return }
      const body = await readMobileJson(req)
      if (typeof body.text !== 'string' || body.text.trim() === '') throw new LoraStoreError('empty-request', 400, '先写一句想画什么。')
      if (body.text.length > 4000) throw new LoraStoreError('invalid-request', 400, '提示词太长（最多 4000 字符）。')
      const jobId = await this.generator.start(body.text.trim())
      mobileJson(res, 200, { ok: true, jobId })
      return
    }
    if (pathname === '/api/job') {
      if (req.method !== 'GET') { mobileJson(res, 405, { ok: false, error: { code: 'method-not-allowed', message: 'Use GET' } }); return }
      const id = url.searchParams.get('id') || ''
      const job = this.generator.getJob(id)
      if (job === null) throw new LoraStoreError('not-found', 404, 'Job not found')
      const images = (job.images || []).map((image, index) => ({
        index,
        filename: image.filename || '',
        url: `/api/image?job=${encodeURIComponent(job.id)}&index=${index}`,
        downloadUrl: `/api/image?job=${encodeURIComponent(job.id)}&index=${index}&download=1`,
      }))
      mobileJson(res, 200, { ok: true, job: { id: job.id, status: job.status, phase: job.phase || '', mode: job.mode === 'edit' ? 'edit' : 'generate', error: job.error || null, seed: job.seed ?? null, steps: job.steps ?? null, identity: job.identity && typeof job.identity === 'object' ? job.identity : null, images } })
      return
    }
    if (pathname === '/api/image') {
      if (req.method !== 'GET') { mobileJson(res, 405, { ok: false, error: { code: 'method-not-allowed', message: 'Use GET' } }); return }
      const id = url.searchParams.get('job') || ''
      const indexText = url.searchParams.get('index') || '0'
      if (!/^\d+$/u.test(indexText)) throw new LoraStoreError('invalid-request', 400, 'index must be a non-negative integer')
      const image = await this.generator.image(id, Number(indexText))
      sendImage(res, image, url.searchParams.get('download') === '1')
      return
    }
    if (pathname === '/api/history-image') {
      if (req.method !== 'GET') { mobileJson(res, 405, { ok: false, error: { code: 'method-not-allowed', message: 'Use GET' } }); return }
      const id = url.searchParams.get('id') || ''
      const indexText = url.searchParams.get('index') || '0'
      if (!/^\d+$/u.test(indexText)) throw new LoraStoreError('invalid-request', 400, 'index must be a non-negative integer')
      const image = await this.historyStore.image(id, Number(indexText))
      sendImage(res, image, url.searchParams.get('download') === '1')
      return
    }
    mobileJson(res, 404, { ok: false, error: { code: 'not-found', message: 'Unknown endpoint' } })
  }
}
