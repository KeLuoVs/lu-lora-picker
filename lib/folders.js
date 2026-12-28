import { execFile } from 'node:child_process'
import path from 'node:path'
import { LoraStoreError } from './store.js'

/** Whitelisted folders the panel may reveal in the OS file manager. */
export const IMAGE_FOLDERS = Object.freeze({
  output: 'E:/AI/ComfyUI/output/Anima',
  history: 'E:/dsh/ark/LoraPicker_data/history',
})

export function resolveImageFolder(key) {
  if (typeof key !== 'string' || !Object.prototype.hasOwnProperty.call(IMAGE_FOLDERS, key)) {
    throw new LoraStoreError('invalid-request', 400, 'folder must be output or history')
  }
  return path.resolve(IMAGE_FOLDERS[key])
}

/** Open a whitelisted local folder in Explorer/Finder/xdg-open without a shell. */
export async function openLocalFolder(key) {
  const folder = resolveImageFolder(key)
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
