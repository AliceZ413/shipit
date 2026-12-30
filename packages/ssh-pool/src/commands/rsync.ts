import which from 'which'
import { wrapCommand, joinCommandArgs, requireArgs } from './util'

export async function isRsyncSupported() {
  return new Promise<boolean>(resolve => which('rsync', err => resolve(!err)))
}

function formatExcludes(excludes: string[]) {
  return excludes.reduce<string[]>(
    (args, current) => [...args, '--exclude', `"${current}"`],
    [],
  )
}

export interface FormatRsyncCommandOptions {
  asUser?: string
  src?: string
  dest?: string
  excludes?: string[]
  additionalArgs?: string[]
  remoteShell?: string
}

export function formatRsyncCommand({
  asUser,
  src,
  dest,
  excludes,
  additionalArgs,
  remoteShell,
}: FormatRsyncCommandOptions) {
  requireArgs(['src', 'dest'], { src, dest }, 'rsync')
  let args = ['rsync', '--archive', '--compress']
  if (asUser)
    args = [...args, '--rsync-path', wrapCommand(`sudo -u ${asUser} rsync`)]
  if (additionalArgs) args = [...args, ...additionalArgs]
  if (excludes) args = [...args, ...formatExcludes(excludes)]
  if (remoteShell) args = [...args, '--rsh', wrapCommand(remoteShell)]
  args = [...args, src as string, dest as string]
  return joinCommandArgs(args)
}
