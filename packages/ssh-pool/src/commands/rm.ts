import { joinCommandArgs, requireArgs } from './util'
import { formatRawCommand } from './raw'

export interface FormatRmCommandOptions {
  asUser?: string
  file?: string
}

export function formatRmCommand({ asUser, file }: FormatRmCommandOptions) {
  requireArgs(['file'], { file }, 'rm')
  return formatRawCommand({
    asUser,
    command: joinCommandArgs(['rm', file as string]),
  })
}
