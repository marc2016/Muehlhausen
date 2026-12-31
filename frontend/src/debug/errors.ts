/** Errors of the program since the page was opened. */
export const errors = { count: 0, last: '' }

function keep(reason: unknown) {
  errors.count++
  errors.last = String(reason).slice(0, 200)
}

/** Has to be called early, because the display is opened after something went wrong. */
export function listenForErrors() {
  addEventListener('error', ({ error, message }) => keep(error ?? message))
  addEventListener('unhandledrejection', ({ reason }) => keep(reason))
}
