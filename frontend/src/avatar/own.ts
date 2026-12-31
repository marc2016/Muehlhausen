import { ask, session } from '../account/account'
import { type Look, P } from '../map/art'
import { forget, recall, remember } from '../storage'
import { type Avatar, lookFrom, readAvatar } from './avatar'

/** The player's own figure. Without an avatar it is the usual one. */
export const own: { avatar: Avatar | null; look: Look } = {
  avatar: null,
  look: P.du,
}

const key = () => `avatar-${session.account?.id ?? 'guest'}`

function wear(avatar: Avatar | null) {
  own.avatar = avatar
  own.look = avatar ? lookFrom(avatar) : P.du
}

function kept() {
  try {
    return readAvatar(JSON.parse(recall(key()) ?? 'null'))
  } catch {
    return null
  }
}

/** Puts on the player's avatar. Returns whether they still have to build one. */
export async function dress(online: boolean): Promise<boolean> {
  wear(kept())
  if (!online || !session.account) return false
  try {
    wear(readAvatar(await ask('GET', 'account/avatar')))
  } catch {
    // The browser's copy has to do, and nobody is asked for what may exist.
    return false
  }
  if (!own.avatar) return true
  remember(key(), JSON.stringify(own.avatar))
  return false
}

export async function saveAvatar(avatar: Avatar) {
  if (session.account) await ask('PUT', 'account/avatar', avatar)
  remember(key(), JSON.stringify(avatar))
  wear(avatar)
}

/** Forgets the figure in this browser. */
export const undress = () => forget(key())
