/* eslint-disable no-console, no-underscore-dangle */
import { ChildProcess } from 'child_process'
import { Writable } from 'stream'
import { ConnectionPool, exec, ExecResult, Remote } from '@alicez413/ssh-pool'
import LineWrapper from 'stream-line-wrapper'
import chalk from 'chalk'
import prettyTime from 'pretty-hrtime'
import Orchestrator from './orchestrator'
import type { OrchestratorTask } from './orchestrator'

export interface ShipitServerObject {
  user?: string
  host: string
  port?: number
  extraSshOptions?: Record<string, string | number | boolean>
}

export interface ShipitConfig {
  servers?: string | ShipitServerObject | Array<string | ShipitServerObject>
  key?: string
  asUser?: string
  strict?: boolean | string
  verboseSSHLevel?: number
  ignores?: string[]
  rsync?: string[] | string
  [key: string]: unknown
}

export interface ShipitGlobalConfig {
  default?: ShipitConfig
  [environment: string]: ShipitConfig | undefined
}

export interface ShipitOptions {
  environment?: string
  stdout?: Writable | NodeJS.WriteStream
  stderr?: Writable | NodeJS.WriteStream
  log?: (...args: unknown[]) => void
  [key: string]: unknown
}

interface OrchestratorError extends Error {
  err?: {
    showStack?: boolean
    stack?: string
    toString: () => string
  }
  hrDuration?: [number, number]
  task?: string
}

/**
 * Format orchestrator error.
 */
function formatError(e: OrchestratorError) {
  if (!e.err) {
    return e.message
  }

  // PluginError
  if (typeof e.err.showStack === 'boolean') {
    return e.err.toString()
  }

  // normal error
  if (e.err.stack) {
    return e.err.stack
  }

  // unknown (string, number, etc.)
  return new Error(String(e.err)).stack
}

class Shipit extends Orchestrator {
  /**
   * Provide type hints for the function exported by a shipitfile.
   */
  static defineConfig(initialize: (shipit: Shipit) => unknown) {
    return initialize
  }

  config: ShipitConfig

  globalConfig: ShipitGlobalConfig

  options: ShipitOptions

  environment?: string

  pool!: ConnectionPool

  constructor(options: ShipitOptions = {}) {
    super()

    const defaultOptions: ShipitOptions = {
      stdout: process.stdout,
      stderr: process.stderr,
      log: console.log.bind(console),
    }

    this.config = {}
    this.globalConfig = {}
    this.options = { ...defaultOptions, ...options }
    this.environment = options.environment

    this.initializeEvents()

    if (this.options.stdout === process.stdout)
      process.stdout.setMaxListeners(100)

    if (this.options.stderr === process.stderr)
      process.stderr.setMaxListeners(100)
  }

  /**
   * Initialize the `shipit`.
   *
   * @returns {Shipit} for chaining
   */
  initialize() {
    if (!this.environment || !this.globalConfig[this.environment])
      throw new Error(`Environment '${this.environment}' not found in config`)

    this.emit('init')
    return this.initSshPool()
  }

  /**
   * Initialize events.
   */
  initializeEvents() {
    this.on('task_start', (e: { task: string }) => {
      // Specific log for noop functions.
      if (this.tasks[e.task].fn.toString() === 'function () {}') return

      this.log('\nRunning', `'${chalk.cyan(e.task || '')}' task...`)
    })

    this.on('task_stop', (e: { task: string; hrDuration: [number, number] }) => {
      const task = this.tasks[e.task]
      // Specific log for noop functions.
      if (task.fn.toString() === 'function () {}') {
        this.log(
          'Finished',
          `'${chalk.cyan(e.task || '')}'`,
          chalk.cyan(`[ ${task.dep.join(', ')} ]`),
        )
        return
      }

      const time = prettyTime(e.hrDuration)
      this.log(
        'Finished',
        `'${chalk.cyan(e.task || '')}'`,
        'after',
        chalk.magenta(time),
      )
    })

    this.on('task_err', (e: OrchestratorError) => {
      const msg = formatError(e)
      const time = prettyTime(e.hrDuration as [number, number])
      this.log(
        `'${chalk.cyan(e.task || '')}'`,
        chalk.red('errored after'),
        chalk.magenta(time),
      )
      this.log(msg)
    })

    this.on('task_not_found', (err: { task: string }) => {
      this.log(chalk.red(`Task '${err.task}' is not in your shipitfile`))
      this.log(
        'Please check the documentation for proper shipitfile formatting',
      )
    })
  }

  /**
   * Initialize SSH connections.
   *
   * @returns {Shipit} for chaining
   */
  initSshPool() {
    if (!this.config.servers) throw new Error('Servers not filled')

    const servers = Array.isArray(this.config.servers)
      ? this.config.servers
      : [this.config.servers]

    const options = {
      ...this.options,
      key: this.config.key,
      asUser: this.config.asUser,
      strict: this.config.strict,
      verbosityLevel:
        this.config.verboseSSHLevel === undefined
          ? 0
          : this.config.verboseSSHLevel,
    }

    this.pool = new ConnectionPool(servers as Remote[], options)

    this.emit('init:after_ssh_pool')
    return this
  }

  /**
   * Initialize shipit configuration.
   */
  initConfig(config: ShipitGlobalConfig = {}) {
    this.globalConfig = config
    this.config = {
      ...config.default,
      ...(this.environment ? config[this.environment] : undefined),
    }
    return this
  }

  /**
   * Run a command locally.
   */
  local(
    command: string,
    options: {
      stdout?: Writable | NodeJS.WriteStream
      stderr?: Writable | NodeJS.WriteStream
      cwd?: string
      [key: string]: unknown
    } = {},
  ) {
    const { stdout, stderr, ...cmdOptions } = options
    this.log('Running "%s" on local.', command)
    const prefix = '@ '
    return exec(command, cmdOptions as { cwd?: string }, (child: ChildProcess) => {
      if (this.options.stdout && child.stdout)
        child.stdout.pipe(new LineWrapper({ prefix })).pipe(this.options.stdout)

      if (this.options.stderr && child.stderr)
        child.stderr.pipe(new LineWrapper({ prefix })).pipe(this.options.stderr)
    })
  }

  /**
   * Run a command remotely.
   */
  async remote(
    command: string,
    options?: Record<string, unknown>,
  ): Promise<ExecResult[]> {
    return this.pool.run(command, options)
  }

  /**
   * Copy from local to remote or vice versa.
   */
  async remoteCopy(
    src: string,
    dest: string,
    options?: Record<string, unknown>,
  ) {
    const defaultOptions = {
      ignores: this.config && this.config.ignores ? this.config.ignores : [],
      rsync: this.config && this.config.rsync ? this.config.rsync : [],
    }
    const copyOptions = { ...defaultOptions, ...options }

    return this.pool.copy(src, dest, copyOptions)
  }

  /**
   * Run a copy from the local to the remote using rsync.
   * All exec options are also available.
   */
  async copyToRemote(
    src: string,
    dest: string,
    options?: Record<string, unknown>,
  ) {
    const defaultOptions = {
      ignores: this.config && this.config.ignores ? this.config.ignores : [],
      rsync: this.config && this.config.rsync ? this.config.rsync : [],
    }
    const copyOptions = { ...defaultOptions, ...options }
    return this.pool.copyToRemote(src, dest, copyOptions)
  }

  /**
   * Run a copy from the remote to the local using rsync.
   * All exec options are also available.
   */
  async copyFromRemote(
    src: string,
    dest: string,
    options?: Record<string, unknown>,
  ) {
    const defaultOptions = {
      ignores: this.config && this.config.ignores ? this.config.ignores : [],
      rsync: this.config && this.config.rsync ? this.config.rsync : [],
    }
    const copyOptions = { ...defaultOptions, ...options }
    return this.pool.copyFromRemote(src, dest, copyOptions)
  }

  /**
   * Log.
   */
  log(...args: unknown[]) {
    if (this.options.log) this.options.log(...args)
  }

  /**
   * Create a new blocking task.
   */
  blTask(
    name: string,
    ...rest: Array<string[] | ((...args: unknown[]) => unknown)>
  ): OrchestratorTask {
    this.task(name, ...(rest as [string[]?, ((...args: unknown[]) => unknown)?]))
    const task = this.tasks[name]
    task.blocking = true
    return task
  }

  /**
   * Test if we are ready to run a task.
   * Implement blocking task.
   */
  _readyToRunTask(...args: unknown[]) {
    if (
      Object.keys(this.tasks).some(key => {
        const task = this.tasks[key]
        return task.running === true && task.blocking === true
      })
    )
      return false

    return super._readyToRunTask(...args) // eslint-disable-line no-underscore-dangle
  }
}

export default Shipit
