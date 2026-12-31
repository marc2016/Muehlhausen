import { type Account, ask, enter, Refused, WRONG_PASSWORD } from './account'

/** A key on the player's device. The server knows its public half only. */
export interface Passkey {
  id: number
  name: string
  createdAt: string
  usedAt: string | null
}

/** What the device is asked, and the ticket that goes back with its answer. */
interface Question<Options> {
  ticket: string
  options: { publicKey: Options }
}

/** Browsers offer passkeys with TLS or on the own computer only, and old ones not at all. */
export const canUsePasskeys = () =>
  typeof PublicKeyCredential !== 'undefined' &&
  'parseRequestOptionsFromJSON' in PublicKeyCredential

/** Lets the device ask for the finger, the face or the PIN. */
async function device(work: () => Promise<Credential | null>) {
  try {
    const credential = await work()
    if (credential) return credential
  } catch (error) {
    const { name } = error as Error
    if (name === 'InvalidStateError')
      throw new Refused('Auf diesem Gerät gibt es schon einen Passkey.')
    if (name === 'SecurityError')
      throw new Refused('Unter dieser Adresse gehen Passkeys nicht.')
    if (name !== 'NotAllowedError' && name !== 'AbortError')
      throw new Refused('Dein Gerät kann hier keinen Passkey benutzen.')
  }
  // Browsers do not say whether the player stopped it or there was no passkey.
  throw new Refused('Abgebrochen, oder es gibt hier keinen passenden Passkey.')
}

export async function signInWithPasskey() {
  const { ticket, options } = await ask<
      Question<PublicKeyCredentialRequestOptionsJSON>
    >('POST', 'session/passkey/options', {}),
    credential = await device(() =>
      navigator.credentials.get({
        publicKey: PublicKeyCredential.parseRequestOptionsFromJSON(
          options.publicKey,
        ),
      }),
    )
  enter(await ask<Account>('POST', 'session/passkey', { ticket, credential }))
}

export const passkeys = {
  list: () => ask<Passkey[]>('GET', 'account/passkeys'),
  async add(password: string) {
    const { ticket, options } = await ask<
        Question<PublicKeyCredentialCreationOptionsJSON>
      >('POST', 'account/passkeys/options', { password }, WRONG_PASSWORD),
      credential = await device(() =>
        navigator.credentials.create({
          publicKey: PublicKeyCredential.parseCreationOptionsFromJSON(
            options.publicKey,
          ),
        }),
      )
    return ask<Passkey[]>('POST', 'account/passkeys', {
      ticket,
      name: deviceName(navigator.userAgent),
      credential,
    })
  },
  remove: (id: number) => ask<Passkey[]>('DELETE', `account/passkeys/${id}`),
}

/** By this players tell their passkeys apart. */
export function deviceName(agent: string) {
  const names: [RegExp, string][] = [
    [/iPhone/, 'iPhone'],
    [/iPad/, 'iPad'],
    [/Android/, 'Android-Gerät'],
    [/Windows/, 'Windows-Computer'],
    [/Macintosh/, 'Mac'],
    [/CrOS/, 'Chromebook'],
    [/Linux/, 'Linux-Computer'],
  ]
  return names.find(([pattern]) => pattern.test(agent))?.[1] ?? 'Passkey'
}
