import path from 'path'
import LineWrapper from 'stream-line-wrapper'
import { tmpName as asyncTmpName } from 'tmp'
import { formatRsyncCommand, isRsyncSupported } from './commands/rsync'
import { formatSshCommand } from './commands/ssh'
import { formatTarCommand } from './commands/tar'
import { formatCdCommand } from './commands/cd'
import { formatMkdirCommand } from './commands/mkdir'
import { formatScpCommand } from './commands/scp'
import { formatRawCommand } from './commands/raw'
import { formatRmCommand } from './commands/rm'
import { joinCommandArgs } from './commands/util'
import { parseRemote, formatRemote } from './remote'
import { exec, series, deprecateV3, deprecateV5 } from './util'
import {
  ConnectionOptions,
  CopyOptions,
  ExecCommandOptions,
  ExecResult,
  MultipleExecResult,
  ParsedRemote,
  RunOptions,
} from './types'

const tmpName = async (options: { postfix?: string } = {}) =>
  new Promise<string>((resolve, reject) =>
    asyncTmpName(options, (err, name) => {
      if (err) reject(err)
      else resolve(name)
    }),
  )

/**
 * Materialize a connection to a remote server.
 */
class Connection {
  options: ConnectionOptions

  remote: ParsedRemote

  /**
   * Initialize a new `Connection` with `options`.
   */
  constructor(options: ConnectionOptions = {}) {
    this.options = options
    this.remote = parseRemote(options.remote)
    this.remote = {
      ...this.remote,
      user: this.remote.user || 'deploy',
    }
  }

  /**
   * Run a command remotely using SSH.
   * All exec options are also available.
   */
  async run(command: string, options: RunOptions = {}): Promise<ExecResult> {
    const { tty: ttyOption, cwd, ...cmdOptions } = options
    let tty = ttyOption
    if (command.startsWith('sudo') && typeof ttyOption === 'undefined') {
      deprecateV3('You should set "tty" option explictly when you use "sudo".')
      tty = true
    }
    this.log('Running "%s" on host "%s".', command, this.remote.host)
    const cmd = this.buildSSHCommand(command, { tty, cwd })
    return this.runLocally(cmd, cmdOptions)
  }

  /**
   * Run a copy command using either rsync or scp.
   * All exec options are also available.
   *
   * @deprecated
   */
  async copy(
    src: string,
    dest: string,
    options: CopyOptions = {},
  ): Promise<ExecResult | MultipleExecResult> {
    const { direction, ...copyOptions } = options
    deprecateV5(
      '"copy" method is deprecated, please use "copyToRemote", "copyFromRemote", "scpCopyToRemote" or "scpCopyFromRemote".',
    )
    if (direction === 'remoteToLocal')
      return this.autoCopyFromRemote(src, dest, copyOptions)

    return this.autoCopyToRemote(src, dest, copyOptions)
  }

  /**
   * Run a copy from the local to the remote using rsync.
   * All exec options are also available.
   */
  async copyToRemote(
    src: string,
    dest: string,
    options: CopyOptions = {},
  ): Promise<ExecResult> {
    const remoteDest = `${formatRemote(this.remote)}:${dest}`
    return this.rsyncCopy(src, remoteDest, options)
  }

  /**
   * Run a copy from the remote to the local using rsync.
   * All exec options are also available.
   */
  async copyFromRemote(
    src: string,
    dest: string,
    options: CopyOptions = {},
  ): Promise<ExecResult> {
    const remoteSrc = `${formatRemote(this.remote)}:${src}`
    return this.rsyncCopy(remoteSrc, dest, options)
  }

  /**
   * Run a copy from the local to the remote using scp.
   * All exec options are also available.
   */
  async scpCopyToRemote(
    src: string,
    dest: string,
    options: CopyOptions = {},
  ): Promise<MultipleExecResult> {
    const { ignores, ...cmdOptions } = options
    const archive = path.basename(await tmpName({ postfix: '.tar.gz' }))
    const srcDir = path.dirname(src)
    const remoteDest = `${formatRemote(this.remote)}:${dest}`

    const compress = joinCommandArgs([
      formatCdCommand({ folder: srcDir }),
      '&&',
      formatTarCommand({
        mode: 'compress',
        file: path.basename(src),
        archive,
        excludes: ignores,
      }),
    ])

    const createDestFolder = formatMkdirCommand({ folder: dest })

    const copy = joinCommandArgs([
      formatCdCommand({ folder: srcDir }),
      '&&',
      formatScpCommand({
        port: this.remote.port,
        key: this.options.key,
        src: archive,
        dest: remoteDest,
      }),
    ])

    const cleanSrc = joinCommandArgs([
      formatCdCommand({ folder: srcDir }),
      '&&',
      formatRmCommand({ file: archive }),
    ])

    const extract = joinCommandArgs([
      formatCdCommand({ folder: dest }),
      '&&',
      formatTarCommand({ mode: 'extract', archive }),
    ])

    const cleanDest = joinCommandArgs([
      formatCdCommand({ folder: dest }),
      '&&',
      formatRmCommand({ file: archive }),
    ])

    return this.aggregate([
      () => this.runLocally(compress, cmdOptions),
      () => this.run(createDestFolder, cmdOptions),
      () => this.runLocally(copy, cmdOptions),
      () => this.runLocally(cleanSrc, cmdOptions),
      () => this.run(extract, cmdOptions),
      () => this.run(cleanDest, cmdOptions),
    ])
  }

  /**
   * Run a copy from the remote to the local using scp.
   * All exec options are also available.
   */
  async scpCopyFromRemote(
    src: string,
    dest: string,
    options: CopyOptions = {},
  ): Promise<MultipleExecResult> {
    const { ignores, ...cmdOptions } = options
    const archive = path.basename(await tmpName({ postfix: '.tar.gz' }))
    const srcDir = path.dirname(src)
    const srcArchive = path.join(srcDir, archive)
    const remoteSrcArchive = `${formatRemote(this.remote)}:${srcArchive}`

    const compress = joinCommandArgs([
      formatCdCommand({ folder: srcDir }),
      '&&',
      formatTarCommand({
        mode: 'compress',
        file: path.basename(src),
        archive,
        excludes: ignores,
      }),
    ])

    const createDestFolder = formatMkdirCommand({ folder: dest })

    const copy = formatScpCommand({
      port: this.remote.port,
      key: this.options.key,
      src: remoteSrcArchive,
      dest,
    })

    const cleanSrc = joinCommandArgs([
      formatCdCommand({ folder: srcDir }),
      '&&',
      formatRmCommand({ file: archive }),
    ])

    const extract = joinCommandArgs([
      formatCdCommand({ folder: dest }),
      '&&',
      formatTarCommand({ mode: 'extract', archive }),
    ])

    const cleanDest = joinCommandArgs([
      formatCdCommand({ folder: dest }),
      '&&',
      formatRmCommand({ file: archive }),
    ])

    return this.aggregate([
      () => this.run(compress, cmdOptions),
      () => this.runLocally(createDestFolder, cmdOptions),
      () => this.runLocally(copy, cmdOptions),
      () => this.run(cleanSrc, cmdOptions),
      () => this.runLocally(extract, cmdOptions),
      () => this.runLocally(cleanDest, cmdOptions),
    ])
  }

  /**
   * Build an SSH command.
   */
  buildSSHCommand(
    command: string,
    options: { tty?: boolean; cwd?: string } = {},
  ) {
    return formatSshCommand({
      port: this.remote.port,
      key: this.options.key,
      strict: this.options.strict,
      tty: this.options.tty,
      extraSshOptions: this.remote.extraSshOptions,
      verbosityLevel: this.options.verbosityLevel,
      remote: formatRemote(this.remote),
      command: formatRawCommand({ command, asUser: this.options.asUser }),
      ...options,
    })
  }

  /**
   * Abstract method to copy using rsync.
   */
  async rsyncCopy(
    src: string,
    dest: string,
    options: CopyOptions = {},
  ): Promise<ExecResult> {
    const { rsync, ignores, ...cmdOptions } = options
    this.log('Copy "%s" to "%s" via rsync', src, dest)

    const sshCommand = formatSshCommand({
      port: this.remote.port,
      key: this.options.key,
      strict: this.options.strict,
      extraSshOptions: this.remote.extraSshOptions,
      tty: this.options.tty,
    })

    const cmd = formatRsyncCommand({
      asUser: this.options.asUser,
      src,
      dest,
      remoteShell: sshCommand,
      additionalArgs: typeof rsync === 'string' ? [rsync] : rsync,
      excludes: ignores,
    })

    return this.runLocally(cmd, cmdOptions)
  }

  /**
   * Automatic copy to remote method.
   * Choose rsync and fallback to scp if not available.
   */
  async autoCopyToRemote(
    src: string,
    dest: string,
    options: CopyOptions = {},
  ): Promise<ExecResult | MultipleExecResult> {
    const rsyncAvailable = await isRsyncSupported()
    const method = rsyncAvailable ? 'copyToRemote' : 'scpCopyToRemote'
    return this[method](src, dest, options)
  }

  /**
   * Automatic copy from remote method.
   * Choose rsync and fallback to scp if not available.
   */
  async autoCopyFromRemote(
    src: string,
    dest: string,
    options: CopyOptions = {},
  ): Promise<ExecResult | MultipleExecResult> {
    const rsyncAvailable = await isRsyncSupported()
    const method = rsyncAvailable ? 'copyFromRemote' : 'scpCopyFromRemote'
    return this[method](src, dest, options)
  }

  /**
   * Aggregate some exec tasks.
   */
  async aggregate(
    tasks: Array<() => Promise<ExecResult>>,
  ): Promise<MultipleExecResult> {
    const results = await series(tasks)

    return results.reduce<MultipleExecResult>(
      (aggregate, result) => ({
        stdout: String(aggregate.stdout) + String(result.stdout),
        stderr: String(aggregate.stderr) + String(result.stderr),
        children: [...aggregate.children, result.child],
      }),
      {
        stdout: '',
        stderr: '',
        children: [],
      },
    )
  }

  /**
   * Log using logger.
   */
  log(...args: unknown[]) {
    if (this.options.log) this.options.log(...args)
  }

  /**
   * Method used to run a command locally.
   */
  async runLocally(
    cmd: string,
    options: ExecCommandOptions = {},
  ): Promise<ExecResult> {
    const { stdout, stderr, ...cmdOptions } = options
    const stdoutPipe = stdout || this.options.stdout
    const stderrPipe = stderr || this.options.stderr

    return exec(cmd, cmdOptions, child => {
      if (stdoutPipe && child.stdout)
        child.stdout
          .pipe(new LineWrapper({ prefix: `@${this.remote.host} ` }))
          .pipe(stdoutPipe)

      if (stderrPipe && child.stderr)
        child.stderr
          .pipe(new LineWrapper({ prefix: `@${this.remote.host}-err ` }))
          .pipe(stderrPipe)
    })
  }
}

export default Connection
