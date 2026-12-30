import { ChildProcess, ExecOptions } from 'child_process'
import { Writable } from 'stream'

export type StdioOutput = string | Buffer

export interface ExecResult {
  stdout: StdioOutput
  stderr: StdioOutput
  child: ChildProcess
}

export interface MultipleExecResult {
  stdout: StdioOutput
  stderr: StdioOutput
  children: ChildProcess[]
}

export interface ExecError extends Error {
  stdout: StdioOutput
  stderr: StdioOutput
  child: ChildProcess
  code?: number | string
}

export type ChildModifier = (child: ChildProcess) => void

export type ExecCommandOptions = Omit<ExecOptions, 'cwd'> & {
  cwd?: string
  stdout?: Writable | NodeJS.WritableStream
  stderr?: Writable | NodeJS.WritableStream
}

export interface RemoteObject {
  user?: string
  host: string
  port?: number
  extraSshOptions?: Record<string, string | number | boolean>
}

export type Remote = string | RemoteObject

export interface ParsedRemote {
  user?: string
  host: string
  port?: number
  extraSshOptions?: Record<string, string | number | boolean>
}

export interface ConnectionOptions {
  remote?: Remote
  stdout?: Writable | NodeJS.WritableStream
  stderr?: Writable | NodeJS.WritableStream
  key?: string
  log?: (...args: unknown[]) => void
  asUser?: string
  verbosityLevel?: number
  strict?: boolean | string
  tty?: boolean
}

export interface RunOptions extends ExecCommandOptions {
  tty?: boolean
  cwd?: string
}

export interface CopyOptions extends ExecCommandOptions {
  direction?: string
  ignores?: string[]
  rsync?: string[] | string
}
