const PREFIX = 'muehlhausen.'

/** The browser's storage can be switched off; the game then goes on without. */
export function remember(key: string, value: string) {
  try {
    localStorage.setItem(PREFIX + key, value)
  } catch {
    // Nothing is kept in this browser.
  }
}

export function recall(key: string): string | null {
  try {
    return localStorage.getItem(PREFIX + key)
  } catch {
    return null
  }
}

export function forget(key: string, prefix = PREFIX) {
  try {
    localStorage.removeItem(prefix + key)
  } catch {
    // Nothing was kept in this browser.
  }
}
