import type { EventEmitter } from 'events'
import OrchestratorImplementation from 'orchestrator'

type TaskCallback = (...args: unknown[]) => unknown

export interface OrchestratorTask {
  fn: TaskCallback
  dep: string[]
  running?: boolean
  blocking?: boolean
}

interface OrchestratorInstance extends EventEmitter {
  tasks: Record<string, OrchestratorTask>
  task(name: string, depsOrFn?: string[] | TaskCallback, fn?: TaskCallback): void
  start(...tasks: Array<string | string[]>): void
  _readyToRunTask(...args: unknown[]): boolean
}

// Describe the runtime class locally so consumers do not need types for orchestrator.
const Orchestrator: new () => OrchestratorInstance = OrchestratorImplementation

export default Orchestrator
