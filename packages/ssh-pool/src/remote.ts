import { deprecateV3 } from './util'
import { ParsedRemote, Remote, RemoteObject } from './types'

export function parseRemote(remote?: Remote): ParsedRemote {
  if (remote && typeof remote === 'object' && remote.host) {
    return remote
  }
  if (typeof remote !== 'string') throw new Error('A remote must be a string')
  if (remote === '') throw new Error('A remote cannot be an empty string')

  const matches = remote.match(/(([^@:]+)@)?([^@:]+)(:(.+))?/)

  if (matches) {
    const [, , user, host, , port] = matches
    const options: RemoteObject = { user, host }
    if (port) options.port = Number(port)
    if (!user) {
      deprecateV3(
        'Default user "deploy" is deprecated, please specify it explictly.',
      )
      options.user = 'deploy'
    }
    return {
      user: options.user,
      host: options.host,
      port: options.port,
    }
  }

  return { user: 'deploy', host: remote }
}

export function formatRemote({ user, host }: { user?: string; host: string }) {
  return `${user}@${host}`
}
