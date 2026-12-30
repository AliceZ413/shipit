export interface RemoteExecResult {
  stdout?: string | Buffer
  stderr?: string | Buffer
}

export interface DeployConfig {
  deployTo: string
  branch?: string
  keepReleases?: number
  shallowClone?: boolean
  keepWorkspace?: boolean
  gitLogFormat?: string
  workspace?: string
  repositoryUrl?: string
  gitConfig?: Record<string, string>
  updateSubmodules?: boolean
  copy?: string | false
  rsyncFrom?: string
  dirToCopy?: string
  deleteOnRollback?: boolean
  ignores?: string[]
  rsync?: string[] | string
  deploy?: {
    remoteCopy?: Record<string, unknown> & { copyAsDir?: boolean; rsync?: string }
  }
  [key: string]: unknown
}

export interface LocalExecResult {
  stdout?: string
  stderr?: string
}

export interface DeployShipit {
  config: DeployConfig
  workspace?: string
  currentPath: string
  releasesPath: string
  releaseDirname: string
  releasePath: string
  previousRelease: string | null
  previousRevision: string | null
  currentRevision: string
  prevReleaseDirname?: string
  prevReleasePath?: string
  constructor: {
    prototype: DeployShipit
  }
  log: (...args: unknown[]) => void
  emit: (event: string, ...args: unknown[]) => boolean
  local: (
    command: string,
    options?: { cwd?: string; [key: string]: unknown },
  ) => Promise<LocalExecResult>
  remote: (
    command: string,
    options?: Record<string, unknown>,
  ) => Promise<RemoteExecResult[]>
  remoteCopy: (
    src: string,
    dest: string,
    options?: Record<string, unknown>,
  ) => Promise<unknown>
  getCurrentReleaseDirname: () => Promise<string | null>
  getReleases: () => Promise<string[] | null>
  getRevision: (releaseDir: string) => Promise<string>
  getPendingCommits: () => Promise<string | null>
}
