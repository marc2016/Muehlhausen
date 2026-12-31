import { afterEach, expect, test, vi } from 'vitest'

import { session } from './account'
import {
  canUsePasskeys,
  deviceName,
  passkeys,
  signInWithPasskey,
} from './passkey'

const ANNA = { id: 7, name: 'Anna', role: 'player' }

afterEach(() => vi.unstubAllGlobals())

/** A browser whose device does `work`, and a server that gives these answers. */
function stub(work: () => Promise<unknown>, ...answers: object[]) {
  const fetch = vi.fn(
    async (_path: string, _init: RequestInit) =>
      new Response(JSON.stringify(answers.shift())),
  )
  vi.stubGlobal('fetch', fetch)
  vi.stubGlobal('localStorage', { setItem: () => {}, getItem: () => null })
  vi.stubGlobal('navigator', {
    userAgent: 'iPhone',
    credentials: { get: work, create: work },
  })
  vi.stubGlobal('PublicKeyCredential', {
    parseRequestOptionsFromJSON: (options: object) => options,
    parseCreationOptionsFromJSON: (options: object) => options,
  })
  return fetch
}
const QUESTION = { ticket: 't', options: { publicKey: {} } }
const body = (call: [string, RequestInit]) =>
  JSON.parse(call[1].body as string) as object

test('the answer of the device signs the player in', async () => {
  const fetch = stub(async () => ({ id: 'key' }), QUESTION, ANNA)
  expect(canUsePasskeys()).toBe(true)
  await signInWithPasskey()
  expect(session.account).toEqual(ANNA)
  expect(body(fetch.mock.calls[1])).toEqual({
    ticket: 't',
    credential: { id: 'key' },
  })
})

test('a new passkey gets the name of the device', async () => {
  const fetch = stub(async () => ({ id: 'key' }), QUESTION, [])
  await passkeys.add('geheim')
  expect(body(fetch.mock.calls[0])).toEqual({ password: 'geheim' })
  expect(body(fetch.mock.calls[1])).toMatchObject({ name: 'iPhone' })
})

test.each([
  ['NotAllowedError', 'Abgebrochen'],
  ['InvalidStateError', 'schon einen Passkey'],
  ['SecurityError', 'dieser Adresse'],
  ['NotSupportedError', 'Dein Gerät'],
])('%s of the device becomes a sentence', async (name, sentence) => {
  const fetch = stub(async () => {
    throw new DOMException('', name)
  }, QUESTION)
  await expect(signInWithPasskey()).rejects.toThrow(sentence)
  expect(fetch).toHaveBeenCalledTimes(1)
})

test('old browsers have no passkeys', () => {
  expect(canUsePasskeys()).toBe(false)
})

test('devices have names', () => {
  expect(deviceName('Mozilla/5.0 (Linux; Android 16; Pixel 10)')).toBe(
    'Android-Gerät',
  )
  expect(deviceName('Mozilla/5.0 (Windows NT 10.0; Win64; x64)')).toBe(
    'Windows-Computer',
  )
  expect(deviceName('?')).toBe('Passkey')
})
