import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { session } from '../account/account'
import { pushState, renewPush, switchOff, switchOn, wishes } from './push'

const kept = new Map<string, string>(),
  asked: [string, string, unknown][] = [],
  subscription = {
    options: { applicationServerKey: new Uint8Array([1, 2, 3]).buffer },
    unsubscribe: vi.fn(),
    toJSON: () => ({
      endpoint: 'https://push',
      keys: { p256dh: 'p', auth: 'a' },
    }),
  },
  pushManager = {
    getSubscription: vi.fn(),
    subscribe: vi.fn(() => Promise.resolve(subscription)),
  },
  registration = { pushManager, getNotifications: () => Promise.resolve([]) }

beforeEach(() => {
  kept.clear()
  asked.length = 0
  subscription.unsubscribe.mockClear()
  pushManager.subscribe.mockClear()
  pushManager.getSubscription.mockResolvedValue(null)
  session.account = { id: 7, name: 'Anna', role: 'player', hasAddress: true }
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => kept.set(key, value),
    removeItem: (key: string) => kept.delete(key),
  })
  vi.stubGlobal('window', { PushManager: 1, Notification: 1 })
  vi.stubGlobal('Notification', {
    permission: 'granted',
    requestPermission: () => Promise.resolve('granted'),
  })
  vi.stubGlobal('navigator', {
    userAgent: '',
    serviceWorker: {
      register: () => Promise.resolve(registration),
      ready: Promise.resolve(registration),
      getRegistration: () => Promise.resolve(registration),
    },
  })
  vi.stubGlobal('fetch', (path: string, init: RequestInit) => {
    asked.push([init.method!, path, init.body && JSON.parse(String(init.body))])
    return Promise.resolve(
      init.method === 'GET'
        ? new Response('{"key":"AQID"}')
        : new Response(null, { status: 204 }),
    )
  })
})
afterEach(() => {
  session.account = null
  vi.unstubAllGlobals()
})

test('the server learns where it can send what', async () => {
  expect(pushState()).toBe('off')
  await switchOn({ arrivals: true, messages: false })
  expect(pushState()).toBe('on')
  expect(asked.at(-1)).toEqual([
    'PUT',
    '/api/push',
    {
      endpoint: 'https://push',
      key: 'p',
      secret: 'a',
      arrivals: true,
      messages: false,
    },
  ])
  await switchOff()
  expect(asked.at(-1)![0]).toBe('DELETE')
  expect(pushState()).toBe('off')
})

test('only the account that switched it on is renewed', async () => {
  await renewPush()
  expect(asked).toEqual([])
  await switchOn({ arrivals: false, messages: true })
  asked.length = 0
  session.account!.id = 8
  await renewPush()
  expect(wishes()).toBeNull()
  expect(asked).toEqual([])
  session.account!.id = 7
  await renewPush()
  expect(asked.map(([method]) => method)).toEqual(['GET', 'PUT'])
})

test('an address for another server is replaced', async () => {
  pushManager.getSubscription.mockResolvedValue(subscription)
  await switchOn({ arrivals: true, messages: true })
  expect(pushManager.subscribe).not.toHaveBeenCalled()
  pushManager.getSubscription.mockResolvedValue({
    ...subscription,
    options: { applicationServerKey: new Uint8Array([9]).buffer },
  })
  await switchOn({ arrivals: true, messages: true })
  expect(subscription.unsubscribe).toHaveBeenCalledOnce()
  expect(pushManager.subscribe).toHaveBeenCalledOnce()
})

test('an iPhone needs the game on the home screen', () => {
  vi.stubGlobal('window', {})
  const phone = (standalone: boolean) => {
    vi.stubGlobal('navigator', { userAgent: 'iPhone' })
    vi.stubGlobal('matchMedia', () => ({ matches: standalone }))
    return pushState()
  }
  expect(phone(false)).toBe('install')
  expect(phone(true)).toBe('never')
})
