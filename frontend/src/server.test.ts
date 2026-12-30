import { afterEach, expect, test, vi } from 'vitest'

import { fetchServerInfo, serverStatusText } from './server'

const info = { name: 'Mühlhausen', version: '1.2.3', commit: 'abc' }

afterEach(() => {
  vi.unstubAllGlobals()
})

test('shows the version of a server that answers', async () => {
  const fetch = vi.fn(async () => Response.json(info))
  vi.stubGlobal('fetch', fetch)

  const answer = await fetchServerInfo()

  expect(fetch).toHaveBeenCalledWith('/api/info', expect.anything())
  expect(serverStatusText(answer)).toBe('Verbunden mit Server 1.2.3')
})

test.each([
  ['the network fails', () => Promise.reject(new TypeError('failed'))],
  [
    'the frontend cannot reach it',
    async () => new Response('Bad Gateway', { status: 502 }),
  ],
  ['the answer is not JSON', async () => new Response('<html>')],
])('says that the server is not reachable when %s', async (_name, answer) => {
  vi.stubGlobal('fetch', vi.fn(answer))

  expect(serverStatusText(await fetchServerInfo())).toBe(
    'Server nicht erreichbar',
  )
})
