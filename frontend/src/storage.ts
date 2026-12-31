const PREFIX = 'muehlhausen.'

/**
 * The browser's storage can be switched off or full; the game then goes on without.
 * Returns whether the value is kept.
 */
export function remember(key: string, value: string): boolean {
  try {
    localStorage.setItem(PREFIX + key, value)
    return true
  } catch {
    // Nothing is kept in this browser.
    return false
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
