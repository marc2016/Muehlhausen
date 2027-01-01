import { ask, session } from '../account/account'
import { forget, recall, remember } from '../storage'

/** What a player wants to hear of while the game is closed. */
export interface Wishes {
  arrivals: boolean
  messages: boolean
}

/** Why this browser cannot do it, or whether it does. */
export type State = 'install' | 'never' | 'denied' | 'off' | 'on'

const KEY = 'push'

/** What was chosen in this browser, and for which account. After a new password the server does not know it. */
interface Kept extends Wishes {
  account: number
}

export function wishes(): Wishes | null {
  try {
    const kept = JSON.parse(recall(KEY) ?? 'null') as Kept | null
    return kept && kept.account === session.account?.id
      ? { arrivals: !!kept.arrivals, messages: !!kept.messages }
      : null
  } catch {
    return null
  }
}

export function pushState(): State {
  const can =
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  if (!can) {
    // On iPhones and iPads only what is on the home screen can do it.
    const apple =
      /iPhone|iPad|iPod/.test(navigator.userAgent) ||
      (navigator.userAgent.includes('Macintosh') &&
        navigator.maxTouchPoints > 1)
    return apple &&
      !matchMedia('(display-mode: fullscreen), (display-mode: standalone)')
        .matches
      ? 'install'
      : 'never'
  }
  if (Notification.permission === 'denied') return 'denied'
  return wishes() && Notification.permission === 'granted' ? 'on' : 'off'
}

const bytes = (text: string) =>
  Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (letter) =>
    letter.charCodeAt(0),
  )

async function subscribe(key: string): Promise<PushSubscription> {
  // The address is that of the game, so this works in a folder, too.
  await navigator.serviceWorker.register('./sw.js')
  const { pushManager } = await navigator.serviceWorker.ready,
    options = { userVisibleOnly: true, applicationServerKey: bytes(key) },
    old = await pushManager.getSubscription(),
    known = old?.options.applicationServerKey
  if (
    old &&
    known &&
    `${new Uint8Array(known)}` === `${options.applicationServerKey}`
  )
    return old
  // It belongs to another server, such as one that was set up anew.
  await old?.unsubscribe()
  return pushManager.subscribe(options)
}

/** Lets the server send notifications here, or changes of what. */
export async function switchOn(chosen: Wishes): Promise<void> {
  const { account } = session
  if (!account) return
  // First and at once, because browsers only ask right after a tap.
  if (
    Notification.permission !== 'granted' &&
    (await Notification.requestPermission()) !== 'granted'
  )
    throw new Error('Dein Gerät hat Mitteilungen nicht erlaubt.')
  const { key } = await ask<{ key: string }>('GET', 'push')
  let it: PushSubscription
  try {
    it = await subscribe(key)
  } catch {
    throw new Error('Dieser Browser nimmt gerade keine Mitteilungen an.')
  }
  const { endpoint, keys } = it.toJSON()
  await ask<void>('PUT', 'push', {
    endpoint,
    key: keys?.p256dh,
    secret: keys?.auth,
    ...chosen,
  })
  remember(KEY, JSON.stringify({ account: account.id, ...chosen }))
}

export async function switchOff(): Promise<void> {
  await ask<void>('DELETE', 'push')
  forget(KEY)
  const registration = await navigator.serviceWorker.getRegistration('./')
  await (await registration?.pushManager.getSubscription())?.unsubscribe()
}

/** At the start of the game: the server learns a new address, and old notifications go away. */
export async function renewPush(): Promise<void> {
  const chosen = wishes()
  if (!chosen || pushState() !== 'on') return
  try {
    await switchOn(chosen)
    const registration = await navigator.serviceWorker.ready
    for (const one of await registration.getNotifications()) one.close()
  } catch {
    // The next start tries it again.
  }
}
