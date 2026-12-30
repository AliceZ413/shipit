import { joinCommandArgs, requireArgs } from './util'
import { formatRawCommand } from './raw'

export interface FormatMkdirCommandOptions {
  asUser?: string
  folder?: string
}

export function formatMkdirCommand({
  asUser,
  folder,
}: FormatMkdirCommandOptions) {
  requireArgs(['folder'], { folder }, 'mkdir')
  return formatRawCommand({
    asUser,
    command: joinCommandArgs(['mkdir', '-p', folder as string]),
  })
}
