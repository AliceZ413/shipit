import path from 'path'
import { joinCommandArgs, requireArgs } from './util'

const isWin = /^win/.test(process.platform)

export function formatCdCommand({ folder }: { folder?: string }) {
  requireArgs(['folder'], { folder }, 'cd')
  const args = ['cd', folder as string]
  const { root } = path.parse(folder as string)
  const drive = root.replace(path.sep, '')
  if (isWin && root !== '/') {
    args.push(`&& ${drive}`)
  }
  return joinCommandArgs(args)
}
