import { type Role, ROLES } from '../account/account'
import { type WeatherName, WEATHERS } from '../map/weather'
import { SEASONS, type SeasonName } from '../map/art'
import { REAL_DAY } from '../map/calendar'
import { type Lying, LYING } from '../map/snow'
import type { Entry } from './api'

const count = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`
const minutes = (n: number) => {
  const hours = Math.floor(n / 60),
    rest = n % 60
  return [
    hours && count(hours, 'Stunde', 'Stunden'),
    (rest || !hours) && count(rest, 'Minute', 'Minuten'),
  ]
    .filter(Boolean)
    .join(' und ')
}

/** The season, what the clocks showed and the length of a day; - for what follows the real time. */
function timeText(detail: string) {
  const [season, start, day, snow] = detail.split(' '),
    texts = [
      season === '-'
        ? 'Jahreszeit nach dem Datum'
        : `Jahreszeit ${SEASONS[season as SeasonName]?.n ?? season}`,
      start === '-'
        ? 'echte Uhrzeit'
        : new Date(+start).toLocaleString('de-DE', {
            timeZone: 'UTC',
            dateStyle: 'medium',
            timeStyle: 'short',
          }) + ' Uhr',
    ]
  if (snow) texts.push(`Schnee: ${LYING[snow as Lying] ?? snow}`)
  if (+day !== REAL_DAY) texts.push(`ein Tag dauert ${minutes(+day)}`)
  return texts.join(', ')
}

/** What each action did. */
export function sentence({ actor, action, target, detail }: Entry): string {
  const who = actor ?? 'Ein gelöschtes Konto',
    // Scripts with the admin code have no account either.
    anyone = actor ?? 'Jemand',
    place = detail ? ` (${detail})` : '',
    whom = target ?? 'einem gelöschten Konto',
    them = target ?? 'ein gelöschtes Konto'
  switch (action) {
    case 'block':
      return `${who} hat ${them} gesperrt.`
    case 'unblock':
      return `${who} hat ${them} entsperrt.`
    case 'mute':
      return `${who} hat ${them} für ${detail === '60' ? '1 Stunde' : `${Math.round(+detail! / 60)} Stunden`} stummgeschaltet.`
    case 'unmute':
      return `${who} lässt ${them} wieder im Chat schreiben.`
    case 'role':
      return `${who} hat ${whom} die Rolle ${ROLES[detail as Role] ?? detail} gegeben.`
    case 'gift':
      return `${who} hat ${actor && actor === target ? 'sich selbst' : whom} ${(+detail!).toLocaleString('de-DE')} Taler geschenkt.`
    case 'name':
      return `${who} hat ${them} umbenannt.`
    case 'password':
      return `${who} hat ${whom} ein neues Passwort gegeben.`
    case 'password-link':
      return `${who} hat ${whom} einen Link für ein neues Passwort geschickt.`
    case 'sign-out':
      return `${who} hat ${them} überall abgemeldet.`
    case 'delete':
      return `${who} hat ein Konto gelöscht.`
    case 'open':
      return `${who} hat neue Konten erlaubt.`
    case 'close':
      return `${who} hat neue Konten gestoppt.`
    case 'time':
      return `${who} hat Zeit oder Jahreszeit im Dorf eingestellt${detail ? `: ${timeText(detail)}` : ''}.`
    case 'weather': {
      if (!detail)
        return `${who} lässt das Wetter im Dorf wieder von selbst wechseln.`
      const [kind, time] = detail.split(' ')
      return `${who} hat das Wetter im Dorf${time ? ` für ${minutes(+time)}` : ''} auf „${WEATHERS[kind as WeatherName] ?? kind}“ gestellt.`
    }
    case 'note':
      return `${anyone} hat eine Notiz angelegt${place}.`
    case 'note-changed':
      return `${anyone} hat eine Notiz geändert${place}.`
    case 'note-deleted':
      return `${anyone} hat eine Notiz gelöscht${place}.`
    case 'code':
      return `${who} ist mit dem Admin-Code Admin geworden.`
    case 'letter':
      return target
        ? `${who} hat ${target} die E-Mail „${detail}“ geschrieben.`
        : `${who} hat die E-Mail „${detail}“ verschickt.`
    case 'retry':
      return detail
        ? `${who} hat die E-Mail „${detail}“ noch einmal an alle geschickt, bei denen sie nicht ankam.`
        : `${who} hat eine E-Mail noch einmal verschickt.`
    case 'mail-server':
      return detail
        ? `${who} hat den Mailserver ${detail} eingestellt.`
        : `${who} hat die Einstellungen für den Mailserver entfernt.`
    case 'test-mail':
      return detail
        ? `${who} wollte eine Testmail verschicken, das ging schief.`
        : `${who} hat eine Testmail verschickt.`

    case 'register':
      return `${who} hat ein neues Konto angelegt.`
    case 'sign-in':
      return `${who} hat sich ${detail ? 'mit einem Passkey ' : ''}angemeldet.`
    case 'leave':
      return `${who} hat sich abgemeldet.`
    case 'locked':
      return `Für ${them} wurde zu oft ein falsches Passwort eingegeben.`
    case 'wrong-code':
      return `${who} hat einen falschen Admin-Code eingegeben.`
    case 'new-password':
      return `${who} hat das eigene Passwort geändert.`
    case 'forgotten':
      return `Für ${them} wurde ein Link für ein neues Passwort angefordert.`
    case 'reset':
      return `${who} hat über den Link ein neues Passwort gesetzt.`
    case 'address':
      return `${who} hat eine neue E-Mail-Adresse eingetragen.`
    case 'confirmed':
      return `${who} hat die E-Mail-Adresse bestätigt.`
    case 'passkey':
      return `${who} hat einen Passkey angelegt.`
    case 'no-passkey':
      return `${who} hat einen Passkey entfernt.`
    case 'gone':
      return 'Jemand hat das eigene Konto gelöscht.'
    case 'visit':
      return +detail!
        ? `${who} ist ins Dorf gekommen und ${minutes(+detail!)} geblieben.`
        : `${who} ist ins Dorf gekommen.`
    case 'start':
      return `Der Server ist gestartet, Version ${detail}.`
    default:
      return `${who}: ${action}`
  }
}
