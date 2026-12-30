import { joinCommandArgs, requireArgs } from './util'

function formatExcludes(excludes: string[]) {
  return excludes.reduce<string[]>(
    (args, current) => [...args, '--exclude', `"${current}"`],
    [],
  )
}

export interface FormatTarCommandOptions {
  file?: string
  archive?: string
  excludes?: string[]
  mode?: string
}

export function formatTarCommand({
  file,
  archive,
  excludes,
  mode,
}: FormatTarCommandOptions) {
  let args = ['tar']
  switch (mode) {
    case 'compress': {
      requireArgs(['file', 'archive'], { file, archive }, 'tar')
      if (excludes) args = [...args, ...formatExcludes(excludes)]
      args = [...args, '-czf', archive as string, file as string]
      return joinCommandArgs(args)
    }
    case 'extract': {
      requireArgs(['archive'], { file, archive }, 'tar')
      args = [...args, '-xzf', archive as string]
      return joinCommandArgs(args)
    }
    default:
      throw new Error(
        `mode "${mode}" is not valid in "tar" command (valid values: ["extract", "compress"])`,
      )
  }
}
