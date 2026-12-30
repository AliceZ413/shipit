declare module 'orchestrator' {
  import { EventEmitter } from 'events'

  export interface OrchestratorTask {
    fn: (...args: unknown[]) => unknown
    dep: string[]
    running?: boolean
    blocking?: boolean
  }

  class Orchestrator extends EventEmitter {
    tasks: Record<string, OrchestratorTask>
    task(
      name: string,
      deps?: string[] | ((...args: unknown[]) => unknown),
      fn?: (...args: unknown[]) => unknown,
    ): void
    start(...tasks: Array<string | string[]>): void
    _readyToRunTask(...args: unknown[]): boolean
  }

  export = Orchestrator
}

declare module 'stream-line-wrapper' {
  import { Transform, TransformOptions } from 'stream'

  interface LineWrapperOptions extends TransformOptions {
    prefix?: string
  }

  class LineWrapper extends Transform {
    constructor(options?: LineWrapperOptions)
  }

  export = LineWrapper
}

declare module 'shipit-utils' {
  interface ShipitUtils {
    registerTask(
      shipit: unknown,
      taskName: string,
      depsOrFn: string[] | (() => unknown),
    ): void
  }

  const utils: ShipitUtils
  export = utils
}

declare module 'path2/posix' {
  interface Path2 {
    (...paths: string[]): string
    join(...paths: string[]): string
    sep: string
  }

  const path2: Path2
  export = path2
}

declare module 'rmfr' {
  function rmfr(path: string): Promise<void>
  export = rmfr
}
