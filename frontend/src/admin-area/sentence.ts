import { type Role, ROLES } from '../account/account'
import { type WeatherName, WEATHERS } from '../map/weather'
import type { Entry } from './api'

/** What each action did. */
export function sentence({ actor, action, target, detail }: Entry): string {
  const who = actor ?? 'Ein gelöschtes Konto',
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
      return `${who} hat Zeit oder Jahreszeit im Dorf eingestellt.`
    case 'weather':
      return detail
        ? `${who} hat das Wetter im Dorf auf „${WEATHERS[detail as WeatherName] ?? detail}“ gestellt.`
        : `${who} lässt das Wetter im Dorf wieder von selbst wechseln.`
    case 'code':
      return `${who} ist mit dem Admin-Code Admin geworden.`
    case 'letter':
      return target
        ? `${who} hat ${target} die E-Mail „${detail}“ geschrieben.`
        : `${who} hat die E-Mail „${detail}“ verschickt.`
    default:
      return `${who}: ${action}`
  }
}
