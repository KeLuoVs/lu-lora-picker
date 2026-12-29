import { execFile } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { LoraStoreError } from './store.js'
import { getConfig } from './config.js'

/** Whitelisted folders the panel may reveal in the OS file manager (resolved from config). */
export function imageFolders() {
  const config = getConfig()
  return {
    output: path.join(config.comfyOutputDir, 'Anima'),
    history: path.join(config.dataDir, 'history'),
  }
}

export function resolveImageFolder(key) {
  const folders = imageFolders()
  if (typeof key !== 'string' || !Object.prototype.hasOwnProperty.call(folders, key)) {
    throw new LoraStoreError('invalid-request', 400, 'folder must be output or history')
  }
  return path.resolve(folders[key])
}

const WINDOWS_REVEAL_SCRIPT = `$ErrorActionPreference = 'Stop'
$folder = $env:LU_OPEN_FOLDER
if (-not $folder -or -not (Test-Path -LiteralPath $folder)) { exit 2 }
Add-Type -TypeDefinition 'using System; using System.Runtime.InteropServices; public static class LuWin { [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hWnd); [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow); [DllImport("user32.dll")] public static extern bool BringWindowToTop(IntPtr hWnd); [DllImport("user32.dll")] public static extern void keybd_event(byte bVk, byte bScan, uint dwFlags, UIntPtr dwExtraInfo); }'
$sh = New-Object -ComObject Shell.Application
$opened = $false
try { Start-Process -FilePath $folder -ErrorAction Stop; $opened = $true } catch {}
if (-not $opened) { Start-Process -FilePath 'explorer.exe' -ArgumentList ('"' + $folder + '"') }
$want = 'file:///' + ($folder -replace '\\', '/')
$want = $want -replace ' ', '%20'
for ($i = 0; $i -lt 30; $i++) {
  Start-Sleep -Milliseconds 220
  $hit = $null
  foreach ($w in @($sh.Windows())) {
    try { if ($w.LocationURL -ieq $want) { $hit = $w; break } } catch {}
  }
  if ($hit) {
    $h = [IntPtr]$hit.HWND
    [void][LuWin]::ShowWindow($h, 9)
    [LuWin]::keybd_event(0x12, 0, 0, [UIntPtr]::Zero)
    [LuWin]::keybd_event(0x12, 0, 2, [UIntPtr]::Zero)
    [void][LuWin]::SetForegroundWindow($h)
    [void][LuWin]::BringWindowToTop($h)
    Start-Sleep -Milliseconds 150
    break
  }
}
exit 0`

/** Open a whitelisted local folder in Explorer/Finder/xdg-open without a shell. */
export async function openLocalFolder(key) {
  const folder = resolveImageFolder(key)
  try { fs.mkdirSync(folder, { recursive: true }) } catch {}
  if (!fs.existsSync(folder)) throw new LoraStoreError('folder-missing', 404, `文件夹不存在：${folder}`)
  if (process.platform === 'win32') {
    // Windows Explorer often opens the window behind the app that launched it (or reuses an existing window),
    // which looks like "nothing happened". Launch it via a tiny PowerShell helper that also brings the
    // matching Explorer window to the foreground. Fall back to a plain explorer launch if PowerShell is missing.
    try {
      const encoded = Buffer.from(WINDOWS_REVEAL_SCRIPT, 'utf16le').toString('base64')
      await new Promise((resolve, reject) => {
        execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-WindowStyle', 'Hidden', '-EncodedCommand', encoded], {
          windowsHide: true,
          timeout: 15000,
          env: { ...process.env, LU_OPEN_FOLDER: folder },
        }, (error) => {
          if (error) reject(error)
          else resolve()
        })
      })
      return folder
    } catch {
      // Fall through to a plain explorer launch if PowerShell is unavailable.
    }
  }
  const command = process.platform === 'win32' ? 'explorer.exe' : (process.platform === 'darwin' ? 'open' : 'xdg-open')
  await new Promise((resolve, reject) => {
    let child
    try {
      child = execFile(command, [folder], { windowsHide: true }, (error) => {
        if (error && error.code === 'ENOENT') reject(error)
        else resolve()
      })
    } catch (error) {
      reject(error)
      return
    }
    child.on('error', (error) => reject(error))
  })
  return folder
}
