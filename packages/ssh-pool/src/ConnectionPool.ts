/* eslint-disable func-names */
import Connection from './Connection'
import {
  ConnectionOptions,
  CopyOptions,
  ExecResult,
  MultipleExecResult,
  Remote,
  RunOptions,
} from './types'

class ConnectionPool {
  connections: Connection[]

  /**
   * Initialize a new `ConnectionPool` with `connections`.
   * All Connection options are also supported.
   */
  constructor(
    connections: Array<Connection | Remote>,
    options: ConnectionOptions = {},
  ) {
    this.connections = connections.map(connection => {
      if (connection instanceof Connection) return connection
      return new Connection({ remote: connection, ...options })
    })
  }

  run(command: string, options?: RunOptions): Promise<ExecResult[]> {
    return Promise.all(
      this.connections.map(connection => connection.run(command, options)),
    )
  }

  copy(
    src: string,
    dest: string,
    options?: CopyOptions,
  ): Promise<Array<ExecResult | MultipleExecResult>> {
    return Promise.all(
      this.connections.map(connection => connection.copy(src, dest, options)),
    )
  }

  copyToRemote(
    src: string,
    dest: string,
    options?: CopyOptions,
  ): Promise<ExecResult[]> {
    return Promise.all(
      this.connections.map(connection =>
        connection.copyToRemote(src, dest, options),
      ),
    )
  }

  copyFromRemote(
    src: string,
    dest: string,
    options?: CopyOptions,
  ): Promise<ExecResult[]> {
    return Promise.all(
      this.connections.map(connection =>
        connection.copyFromRemote(src, dest, options),
      ),
    )
  }

  scpCopyToRemote(
    src: string,
    dest: string,
    options?: CopyOptions,
  ): Promise<MultipleExecResult[]> {
    return Promise.all(
      this.connections.map(connection =>
        connection.scpCopyToRemote(src, dest, options),
      ),
    )
  }

  scpCopyFromRemote(
    src: string,
    dest: string,
    options?: CopyOptions,
  ): Promise<MultipleExecResult[]> {
    return Promise.all(
      this.connections.map(connection =>
        connection.scpCopyFromRemote(src, dest, options),
      ),
    )
  }
}

export default ConnectionPool
