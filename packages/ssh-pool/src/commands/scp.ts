import { joinCommandArgs, requireArgs } from './util'

export interface FormatScpCommandOptions {
  port?: number | string
  key?: string
  src?: string
  dest?: string
}

export function formatScpCommand({
  port,
  key,
  src,
  dest,
}: FormatScpCommandOptions) {
  requireArgs(['src', 'dest'], { src, dest }, 'scp')
  let args: Array<string | number> = ['scp']
  if (port) args = [...args, '-P', port]
  if (key) args = [...args, '-i', key]
  args = [...args, src as string, dest as string]
  return joinCommandArgs(args)
}
