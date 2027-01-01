import { beforeEach, expect, test, vi } from 'vitest'

import { type Item, keepOldChoice, modeOf, News, setMode } from './news'

const kept = new Map<string, string>()
beforeEach(() => {
  kept.clear()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => kept.set(key, value),
  })
})

const item = (id: string, topic: Item['topic'] = 'chat'): Item => ({
  id,
  topic,
  text: id,
})
const ids = ({ list }: News) => list.map(({ id }) => id)

test('the newest comes first, and the same thing is told only once', () => {
  const news = new News()
  news.clock = () => '12:30'
  news.add(item('a:'))
  news.add(item('b:'))
  news.add(item('a:'))
  expect(ids(news)).toEqual(['a:', 'b:'])
  expect(news.list[0].time).toBe('12:30')
  for (let i = 0; i < 50; i++) news.add(item(`n:${i}:`))
  expect(news.list).toHaveLength(30)
})

test('each topic shows, only counts or stays silent', () => {
  const news = new News(),
    show = (news.onShow = vi.fn())
  news.add(item('chat:1:'))
  expect(show).toHaveBeenCalledOnce()
  news.add(item('todo:1:', 'todo'))
  expect(show).toHaveBeenCalledOnce()
  expect(news.unseen).toBe(2)
  setMode('chat', 'off')
  news.add(item('chat:2:'))
  expect(ids(news)).toEqual(['todo:1:', 'chat:1:'])
  expect(modeOf('todo')).toBe('count')
})

test('what was read elsewhere or no longer holds is not new', () => {
  const news = new News()
  for (const id of ['chat:all:1:5:', 'chat:all:12:6:', 'chat:friends:1:7:'])
    news.add(item(id))
  news.see('chat:friends:')
  expect(news.unseen).toBe(2)
  news.withdraw('chat:all:1:')
  expect(ids(news)).toEqual(['chat:friends:1:7:', 'chat:all:12:6:'])
  news.see()
  expect(news.unseen).toBe(0)
})

test('damaged choices do no harm, and the old one is kept', () => {
  kept.set('muehlhausen.news', '{"chat":"toString","calls":3}')
  expect(modeOf('chat')).toBe('show')
  kept.set('muehlhausen.news', 'x')
  expect(modeOf('calls')).toBe('show')
  kept.delete('muehlhausen.news')
  kept.set('muehlhausen.hidden', 'map,chat')
  keepOldChoice()
  expect(modeOf('chat')).toBe('count')
  setMode('chat', 'show')
  keepOldChoice()
  expect(modeOf('chat')).toBe('show')
  expect(modeOf('friends')).toBe('count')
})
