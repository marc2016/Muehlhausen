/** What the server says about itself at /api/info. */
export interface ServerInfo {
  name: string
  version: string
  commit: string
}

/** Asks the server who it is. Returns null when it does not answer properly. */
export async function fetchServerInfo(): Promise<ServerInfo | null> {
  try {
    const response = await fetch('/api/info', {
      signal: AbortSignal.timeout(5000),
    })
    return response.ok ? ((await response.json()) as ServerInfo) : null
  } catch {
    return null
  }
}

export function serverStatusText(info: ServerInfo | null): string {
  return info
    ? `Verbunden mit Server ${info.version}`
    : 'Server nicht erreichbar'
}
