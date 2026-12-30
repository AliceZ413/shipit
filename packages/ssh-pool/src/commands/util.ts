export function escapeCommand(command: string) {
  return command.replace(/"/g, '\\"').replace(/\$/g, '\\$')
}

export function wrapCommand(command: string) {
  return `"${escapeCommand(command)}"`
}

export function joinCommandArgs(args: Array<string | number>) {
  return args.join(' ')
}

export function requireArgs(
  requiredArgs: string[],
  args: Record<string, unknown>,
  command: string,
) {
  requiredArgs.forEach(required => {
    if (args[required] === undefined) {
      throw new Error(
        `"${required}" argument is required in "${command}" command`,
      )
    }
  })
}
