import { ask } from '../account/account'
import type { TimeNews } from '../map/calendar'

export interface Overview {
  accounts: number
  maxAccounts: number
  blocked: number
  newThisWeek: number
  seenToday: number
  seenThisWeek: number
  withAddress: number
  games: number
  present: number
  maxPlayers: number
  registration: boolean
  mail: boolean
  notes: number
  version: string
  startedAt: string
  days: { day: string; accounts: number }[]
}

export type Range = 'week' | 'month' | 'year'

export interface Day {
  day: string
  players: number
  seconds: number
  /** All there were at its end. */
  accounts: number
}

/** Sums without names. */
export interface Statistics {
  /** The first day on which anything was counted. */
  since: string | null
  players: number
  peak: number
  days: Day[]
  /** The seconds played by weekday, from Monday, and hour. */
  week: number[][]
  /** The visits by length, from the shortest. */
  lengths: number[]
  rides: { kind: string; seconds: number }[]
}

export interface MailState {
  ready: boolean
  missing: string[]
  host: string | null
  from: string | null
  publicUrl: string
  lastFailure: { at: string; error: string } | null
  news: number
  all: number
  /** Were the settings made here, and not in the file on the machine? */
  stored: boolean
  settings: MailSettings & { hasPassword: boolean }
}

export interface MailSettings {
  publicUrl: string
  host: string
  port: number
  tls: boolean
  user: string
  from: string
}

export type Audience = 'one' | 'news' | 'all'

export interface Letter {
  id: number
  subject: string
  text: string
  audience: Audience
  author: string | null
  at: string
  sent: number
  open: number
  failed: number
}

/** What the log tells apart. */
export const AREAS = {
  admin: 'Admins und Moderatoren',
  account: 'Konten',
  village: 'Besuche im Dorf',
  server: 'Server',
}

export interface Entry {
  id: number
  at: string
  area: keyof typeof AREAS
  actor: string | null
  action: string
  target: string | null
  detail: string | null
}

const before = (id?: number) => (id ? `?before=${id}` : '')
/** The mail server may take its time. */
const MAIL_PATIENCE = 45_000

export const api = {
  overview: () => ask<Overview>('GET', 'admin/overview'),
  statistics: (range: Range) =>
    ask<Statistics>('GET', `admin/statistics?range=${range}`),
  time: () => ask<TimeNews>('GET', 'time'),
  mail: () => ask<MailState>('GET', 'admin/mail'),
  setMail: (settings: MailSettings & { password: string }) =>
    ask<MailState>('PUT', 'admin/mail', settings),
  resetMail: () => ask<MailState>('DELETE', 'admin/mail'),
  testMail: (address: string) =>
    ask<{ error: string | null }>(
      'POST',
      'admin/mail/test',
      { address },
      undefined,
      MAIL_PATIENCE,
    ),
  letters: (id?: number) => ask<Letter[]>('GET', `admin/letters${before(id)}`),
  write: (letter: {
    subject: string
    text: string
    audience: Audience
    account?: number
  }) => ask<void>('POST', 'admin/letters', letter),
  troubles: (id: number) =>
    ask<{ name: string; state: string; error: string | null }[]>(
      'GET',
      `admin/letters/${id}/troubles`,
    ),
  retry: (id: number) => ask<void>('POST', `admin/letters/${id}/retry`),
  log: (filter: { area: string; search: string }, id?: number) =>
    ask<Entry[]>(
      'GET',
      `admin/log?${new URLSearchParams({ ...filter, ...(id && { before: `${id}` }) })}`,
    ),
}
