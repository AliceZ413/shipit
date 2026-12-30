import { exec as baseExec, ExecException } from 'child_process'
import { ChildModifier, ExecCommandOptions, ExecError, ExecResult } from './types'

/* eslint-disable no-console */
export const series = async <T>(tasks: Array<() => Promise<T>>): Promise<T[]> =>
  new Promise((resolve, reject) => {
    const tasksCopy = [...tasks]
    const next = (results: T[]) => {
      if (tasksCopy.length === 0) {
        resolve(results)
        return
      }
      const task = tasksCopy.shift()
      if (!task) {
        resolve(results)
        return
      }
      task()
        .then(result => next([...results, result]))
        .catch(reject)
    }
    next([])
  })

const DEFAULT_CMD_OPTIONS = { maxBuffer: 1000 * 1024 }

export const exec = async (
  cmd: string,
  options: ExecCommandOptions = {},
  childModifier?: ChildModifier,
): Promise<ExecResult> =>
  new Promise((resolve, reject) => {
    const child = baseExec(
      cmd,
      { ...DEFAULT_CMD_OPTIONS, ...options },
      (error, stdout, stderr) => {
        if (error) {
          const execError = error as ExecError & ExecException
          /* eslint-disable no-param-reassign */
          execError.stdout = stdout
          execError.stderr = stderr
          execError.child = child
          /* eslint-enable no-param-reassign */
          reject(execError)
        } else {
          resolve({ child, stdout, stderr })
        }
      },
    )

    if (childModifier) childModifier(child)
  })

export function deprecateV3(...args: unknown[]) {
  console.warn(...args, 'It will break in v3.0.0.')
}

export function deprecateV5(...args: unknown[]) {
  console.warn(...args, 'It will break in v5.0.0.')
}
