import Connection from './Connection'
import ConnectionPool from './ConnectionPool'
import { exec } from './util'
import { isRsyncSupported } from './commands/rsync'

export { Connection, ConnectionPool, exec, isRsyncSupported }
export type {
  ConnectionOptions,
  CopyOptions,
  ExecResult,
  MultipleExecResult,
  Remote,
  RunOptions,
} from './types'
