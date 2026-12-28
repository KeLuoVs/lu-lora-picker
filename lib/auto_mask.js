import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { fileURLToPath } from 'node:url'

const execFileAsync = promisify(execFile)
const PYTHON = 'E:/AI/ComfyUI/.venv/Scripts/python.exe'
const SCRIPT = fileURLToPath(new URL('./auto_edit_mask.py', import.meta.url))

/**
 * Paint an automatic white-on-black local-edit mask for the user's instruction.
 * Returns { mode:'local'|'hands'|'global', regions, label, painted, maskFile? }.
 * Only the script writes the mask file; errors are surfaced to the caller.
 */
export async function detectAutoEditMask({ imagePath, instruction, outPath }) {
  const { stdout } = await execFileAsync(PYTHON, [SCRIPT, '--image', imagePath, '--instruction', instruction, '--out', outPath], {
    timeout: 45000,
    maxBuffer: 2 * 1024 * 1024,
    windowsHide: true,
    env: { ...process.env, PYTHONUTF8: '1', PYTHONIOENCODING: 'utf-8' },
  })
  const line = String(stdout || '').split(/\r?\n/u).reverse().find((item) => item.startsWith('AUTO_MASK_RESULT='))
  if (!line) throw new Error('自动蒙版脚本没有返回结果')
  const parsed = JSON.parse(line.slice('AUTO_MASK_RESULT='.length))
  if (parsed.mode === 'local') parsed.maskFile = outPath
  return parsed
}
