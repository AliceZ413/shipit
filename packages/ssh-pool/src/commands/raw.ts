import { joinCommandArgs } from './util'
import { deprecateV3 } from '../util'

const SUDO_REGEXP = /sudo\s/

export interface FormatRawCommandOptions {
  asUser?: string
  command?: string
}

export function formatRawCommand({ asUser, command }: FormatRawCommandOptions) {
  let args: string[] = []
  if (asUser) args = [...args, 'sudo', '-u', asUser]
  // Deprecate
  if (asUser && command) {
    if (command.match(SUDO_REGEXP)) {
      deprecateV3(
        'You should not use "sudo" and "asUser" options together. Please remove "sudo" from command.',
      )
    }

    const commandWithoutSudo = command.replace(SUDO_REGEXP, '')
    args = [...args, 'bash', '-c', `'${commandWithoutSudo}'`]
  } else if (command) args = [...args, command]
  return joinCommandArgs(args)
}
