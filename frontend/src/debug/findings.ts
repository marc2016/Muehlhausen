import { type Figures, type Part, PARTS } from './meter'

/** Everything the display knows. */
export interface State extends Figures {
  /** The street and the metres from the left and the top of the map. */
  place: string
  /** Pictures in the scenes. */
  things: number
  textures: number
  /** Bytes of graphics memory for the drawn pictures. */
  memory: number
  /** Bytes of the pictures and the map that the game keeps for later. */
  kept: number
  webgl: boolean
  /** Pixels of the screen, such as "1170 x 2532". */
  screen: string
  zoom: string
  /** Is there a server that the game should be connected to? */
  server: boolean
  /** Players online, or null without a connection. */
  players: number | null
  /** Milliseconds until the server answered, null if it did not, undefined if not known yet. */
  answer?: number | null
  errors: { count: number; last: string }
  version: string
}

/** Something that may be a problem. */
export interface Finding {
  grave: boolean
  text: string
}

const MB = 1024 * 1024
/** Phones close pages that take much more. */
const MUCH_MEMORY = 400 * MB
const SLOW_ANSWER = 250
/** So many stutters since the display was opened are no accident. */
const OFTEN = 5

const ms = (value: number) =>
  `${value.toLocaleString('de-DE', { maximumFractionDigits: value < 10 ? 1 : 0 })} ms`
const times = (count: number) => (count === 1 ? 'einmal' : `${count}-mal`)
const where = (part: Part | null) =>
  part ? `"${part}"` : 'Browser oder Grafikchip'

/** What may be wrong, the worst first. */
export function findings(state: State): Finding[] {
  const { fps, work, longest, stutters, longestPart, errors, answer } = state,
    found: Finding[] = [],
    add = (grave: boolean, text: string) => found.push({ grave, text })
  if (errors.count)
    add(true, `Fehler im Programm (${errors.count}): ${errors.last}`)
  if (fps !== null && fps < 50) {
    const rate = `nur ${Math.round(fps)} Bilder pro Sekunde`
    if (fps > 28 && fps < 32 && work < 15 && longest < 40)
      add(
        false,
        `Gleichmäßig ${rate}: Wahrscheinlich begrenzt das Gerät, zum Beispiel im Stromsparmodus.`,
      )
    else {
      // At 50 frames per second, a frame has 20 milliseconds.
      const heavy = PARTS.reduce((a, b) =>
        state.parts[b] > state.parts[a] ? b : a,
      )
      add(
        fps < 30,
        `Es ruckelt: ${rate}. ${
          work > 500 / fps
            ? `Am längsten dauert "${heavy}".`
            : 'Das Spiel selbst rechnet wenig, es liegt eher am Browser oder Grafikchip.'
        }`,
      )
    }
  }
  // Where every frame is slow, only one that stands out is worth a word.
  if (stutters && fps && longest > 2000 / fps)
    add(
      longest > 200,
      `Gerade ${times(stutters)} gestockt, bis zu ${ms(longest)}. Ursache: ${where(longestPart)}.`,
    )
  else {
    // What happened behind the dark screen was not felt.
    const spots = state.spots.filter(({ loading }) => !loading),
      often = spots.reduce((sum, { count }) => sum + count, 0),
      [worst] = spots
    if (often >= OFTEN && fps && worst.longest > 2000 / fps)
      add(
        false,
        `Seit dem Öffnen ${times(often)} gestockt, am längsten ${ms(worst.longest)} (${worst.street}). Ursache: ${where(worst.part)}.`,
      )
  }
  if (!state.webgl)
    add(true, 'Der Browser zeichnet ohne Grafikchip (kein WebGL).')
  if (state.server && state.players === null)
    add(true, 'Keine Verbindung zu den Mitspielern.')
  if (state.server && answer === null) add(true, 'Der Server antwortet nicht.')
  if (state.server && answer && answer > SLOW_ANSWER)
    add(false, `Der Server antwortet langsam: ${ms(answer)}.`)
  if (state.memory > MUCH_MEMORY)
    add(
      false,
      `Viel Grafikspeicher: ${Math.round(state.memory / MB)} MB. Auf Handys kann das Spiel dadurch neu laden.`,
    )
  return found.sort((a, b) => +b.grave - +a.grave)
}

/** All figures as pairs of a name and a value. */
export function rows(state: State): [name: string, value: string][] {
  const { answer, errors, pauses } = state
  return [
    ['Rechenzeit je Bild', ms(state.work)],
    ...PARTS.map((part): [string, string] => [
      `- ${part}`,
      ms(state.parts[part]),
    ]),
    ...(state.spots.length
      ? state.spots
          .slice(0, 5)
          .map(({ street, count, longest, part }): [string, string] => [
            `Gestockt: ${street}`,
            `${times(count)}, bis ${ms(longest)}, ${where(part)}`,
          ])
      : [['Gestockt', 'nirgends'] as [string, string]]),
    ...(pauses.count
      ? [
          [
            'Pausen des Browsers',
            `${times(pauses.count)}, bis ${ms(pauses.longest)}, davon ${pauses.away} mit anderem Fenster im Vordergrund`,
          ] as [string, string],
        ]
      : []),
    ['Ort', state.place],
    ['Objekte', String(state.things)],
    [
      'Texturen',
      `${state.textures}, ${Math.round(state.memory / MB)} MB Grafikspeicher`,
    ],
    ['Gemerkte Bilder', `${Math.round(state.kept / MB)} MB Arbeitsspeicher`],
    [
      'Bildschirm',
      `${state.screen}, ${state.webgl ? 'WebGL' : 'ohne WebGL'}, Zoom ${state.zoom}`,
    ],
    [
      'Mitspieler',
      state.players === null ? 'offline' : `${state.players} online`,
    ],
    [
      'Server',
      !state.server
        ? 'Spiel ohne Server'
        : answer === undefined
          ? 'wird gemessen'
          : answer === null
            ? 'antwortet nicht'
            : `antwortet in ${ms(answer)}`,
    ],
    ['Fehler', errors.count ? `${errors.count}, ${errors.last}` : 'keine'],
    ['Version', state.version],
  ]
}

/** The line that is always visible. */
export const headline = ({ fps, longest }: State) =>
  fps === null
    ? 'Wird gemessen ...'
    : `${Math.round(fps)} Bilder/s, längstes ${ms(longest)}`

export const NOTHING = 'Keine Probleme erkannt.'

/** Everything as text to paste into a chat. */
export function report(state: State, device: string): string {
  const found = findings(state).map(({ text }) => `! ${text}`)
  return [
    'Debug-Informationen aus Mühlhausen',
    headline(state),
    ...(found.length ? found : [NOTHING]),
    ...rows(state).map((row) => row.join(': ')),
    `Gerät: ${device}`,
  ].join('\n')
}
