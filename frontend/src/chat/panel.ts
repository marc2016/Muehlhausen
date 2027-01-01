import { session, users } from '../account/account'
import { addApp } from '../phone/apps'
import { onPhone } from '../phone/case'
import { news } from '../phone/news'
import { sheet } from '../sheet'
import {
  Chat,
  type ChatNews,
  type Circle,
  left,
  LONGEST,
  type Message,
  readers,
} from './chat'

/** How often an open chat asks who of the friends reads along, in milliseconds. */
const ASK = 10_000
const BUBBLE = 'M1 1h10v8H6v1H5v1H3V9H1zM3 3v1h6V3zM3 5v1h4V5z'
const OFFLINE = 'Gerade keine Verbindung zu den anderen.'
/** For how many minutes moderators mute somebody. */
const MUTES = { '1 Stunde': 60, '1 Tag': 1440, '30 Tage': 43_200 }

/** What stands in the tab, in the field and in place of messages. */
const CIRCLES: Record<
  Circle,
  { label: string; icon: string; hint: string; none: string }
> = {
  all: {
    label: 'Alle',
    icon: 'chat',
    hint: 'An alle',
    none: 'Alle im Dorf lesen mit. Gespeichert wird nichts.',
  },
  friends: {
    label: 'Freunde',
    icon: 'friend',
    hint: 'An Freunde',
    none: 'Hier lesen nur deine Freunde mit: alle, die du in deinen Kontakten hast und die dich auch in ihren haben. Wer nicht im Dorf ist, hört davon, wenn Mitteilungen auf dem eigenen Gerät eingeschaltet sind. Gespeichert wird nichts.',
  },
}

/** What the chat needs to know about the player's friends. */
export interface Circles {
  /** The names of those in the village who read along, and of those who have not added the player. */
  friends(): { here: string[]; waiting: string[] }
  /** Asks the server for the list again. */
  load(): Promise<void>
  /** What leads to somebody, if they are a friend and in the village. */
  lead(account: number): (() => void) | undefined
}

/** The chat of the players, as far as it can be seen. */
export interface ChatView {
  /** Opens the tab of the friends to write to them. */
  write(): void
  /** Is there a connection to the others? */
  online(connected: boolean): void
  hear(news: ChatNews): void
  remove(): void
}

const button = (text: string, run: () => void, icon = '') => {
  const b = document.createElement('button')
  b.type = 'button'
  if (icon) b.dataset.icon = icon
  b.textContent = text
  b.onclick = run
  return b
}

const span = (className: string, text: string) => {
  const it = document.createElement('span')
  it.className = className
  it.textContent = text
  return it
}

/**
 * Adds the ways into the chat: an app on the phone, the Enter key and each new message. `say` sends a text to a circle and returns whether
 * there was a connection; `freeze` lets go of all keys, because the game does not hear
 * when they come up while the player types.
 */
export function createChat(
  say: (circle: Circle, text: string) => boolean,
  freeze: () => void,
  circles: Circles,
): ChatView {
  const chat = new Chat(),
    mayMute = session.account?.role !== 'player'
  let connected = false,
    sheetOpen: ReturnType<typeof sheet> | undefined,
    removeApp: (() => void) | undefined,
    /** Puts the phone with the chat away. */
    leave = () => {},
    /** What the server has not confirmed yet. */
    sent: { circle: Circle; text: string } = { circle: 'all', text: '' },
    /** The tab that is open or was open last. */
    circle: Circle = 'all',
    timer: ReturnType<typeof setInterval> | undefined,
    /** So many messages were told of. */
    told = 0

  const field = () => sheetOpen!.find<HTMLInputElement>('input')

  /** The phone shows something else, or nothing. */
  const gone = () => {
    chat.draft[circle] = field().value
    clearInterval(timer)
    sheetOpen = undefined
  }

  /** Says who reads along. */
  const tellReaders = () => {
    if (!sheetOpen) return
    const { here, waiting } = circles.friends(),
      line = sheetOpen.find('.chat-readers'),
      text = readers(here, waiting)
    line.hidden = circle !== 'friends'
    if (line.textContent !== text) line.textContent = text
  }

  const askReaders = () => {
    if (circle === 'friends') void circles.load().then(tellReaders)
  }

  /** Shows the tab of a circle with what was typed there. */
  const turnTo = (next: Circle) => {
    const { find, say: tell } = sheetOpen!
    circle = next
    chat.unread[circle] = 0
    news.see(`chat:${circle}:`)
    find('.chat-choice').replaceChildren()
    tell(connected ? '' : OFFLINE)
    field().value = chat.draft[circle]
    field().placeholder = CIRCLES[circle].hint
    find('.chat-none').textContent = CIRCLES[circle].none
    tellReaders()
    askReaders()
    fill()
    const view = find('.chat-view')
    view.scrollTop = view.scrollHeight
  }

  /** Nothing of what somebody wrote is told any longer. */
  const forget = (account: number) => {
    for (const it of Object.keys(CIRCLES))
      news.withdraw(`chat:${it}:${account}:`)
  }

  /** What the player can do about the writer of a message. */
  const choose = ({ account, name }: Message) => {
    const { find, say: tell } = sheetOpen!,
      choice = find('.chat-choice')
    tell('')
    const done = () => {
      choice.replaceChildren()
      // The pressed button is gone, but keys shall stay in the chat.
      find('.chat-view').focus()
    }
    choice.replaceChildren(
      span('', name),
      button(
        'Für mich ausblenden',
        () => {
          chat.hide(account, name)
          forget(account)
          done()
          fill()
          tell(
            `Du siehst nichts mehr von ${name}. Ganz oben machst du das rückgängig.`,
          )
        },
        'hidden',
      ),
      ...(mayMute
        ? Object.entries(MUTES).map(([label, minutes]) =>
            button(
              `${label} stumm`,
              async () => {
                done()
                const told = await users.mute(account, minutes).then(
                  () =>
                    `${name} kann ${label} lang nicht schreiben. Aufheben geht im Admin-Bereich.`,
                  (error: Error) => error.message,
                )
                sheetOpen?.say(told)
              },
              'mute',
            ),
          )
        : []),
      button('Abbrechen', done, 'cross'),
    )
  }

  const makeTabs = () =>
    (Object.keys(CIRCLES) as Circle[]).map((it) => {
      const b = button(
          CIRCLES[it].label,
          () => {
            if (it === circle) return
            chat.draft[circle] = field().value
            turnTo(it)
          },
          CIRCLES[it].icon,
        ),
        badge = span('badge', '')
      b.dataset.circle = it
      b.append(badge)
      return b
    })

  /** Shows which tab is open and what was missed in the other one. */
  const markTabs = () => {
    for (const it of Object.keys(CIRCLES) as Circle[]) {
      const b = sheetOpen!.find(`[data-circle=${it}]`),
        badge = b.querySelector<HTMLElement>('.badge')!
      b.setAttribute('aria-pressed', String(it === circle))
      badge.hidden = !chat.unread[it]
      badge.textContent = String(chat.unread[it] || '')
    }
  }

  /** Shows all messages anew. Whoever reads further up stays there. */
  const fill = () => {
    if (!sheetOpen) return
    const { find } = sheetOpen,
      view = find('.chat-view'),
      atEnd = view.scrollHeight - view.scrollTop - view.clientHeight < 30,
      { others } = chat,
      messages = chat.messages(circle)
    markTabs()
    find('.chat-hidden').hidden = !others.length
    find('.chat-hidden summary').textContent = `Ausgeblendet: ${others.length}`
    find('.chat-hidden div').replaceChildren(
      ...others.map(({ account, name }) =>
        button(
          `${name} wieder zeigen`,
          () => {
            chat.show(account)
            fill()
          },
          'eye',
        ),
      ),
    )
    find('.chat-none').hidden = !!messages.length
    find('ol').replaceChildren(
      ...messages.map((message) => {
        const row = document.createElement('li'),
          own = message.account === session.account?.id,
          name = own
            ? span('chat-name', message.name)
            : button(message.name, () => choose(message))
        name.classList.add('chat-name')
        // Always as text: nobody may write a piece of the page.
        row.append(name, ' ', message.text)
        return row
      }),
    )
    if (atEnd) view.scrollTop = view.scrollHeight
  }

  const open = (
    typing = matchMedia('(pointer: fine)').matches,
    to: Circle = circle,
  ) => {
    if (!connected) return
    if (!sheetOpen) {
      freeze()
      sheetOpen = sheet(
        'Chat',
        `<div class="chat-tabs" role="group" aria-label="Wer soll mitlesen?"></div>
         <p class="chat-readers" role="status" hidden></p>
         <div class="chat-view" tabindex="0">
           <details class="chat-hidden"><summary></summary><div class="notes-row"></div></details>
           <p class="chat-none"></p>
           <ol role="log" aria-label="Nachrichten"></ol>
         </div>
         <div class="chat-choice"></div>
         <p class="notes-state" role="status"></p>
         <form><input maxlength="${LONGEST}" aria-label="Nachricht" autocomplete="off" enterkeyhint="send"><button data-icon="send">Senden</button></form>`,
        () => leave(),
      )
      const { panel, find } = sheetOpen
      panel.classList.add('chat')
      find('.chat-tabs').append(...makeTabs())
      find('form').onsubmit = (event) => {
        event.preventDefault()
        const text = field().value.trim()
        // Enter opens the chat, so without a text it closes it.
        if (!text) return leave()
        if (!say(circle, text)) return
        sent = { circle, text }
        field().value = ''
        sheetOpen!.say('')
        find('.chat-view').scrollTop = find('.chat-view').scrollHeight
      }
      leave = onPhone('Chat', panel, gone)
      turnTo(to)
      timer = setInterval(askReaders, ASK)
    }
    if (typing) field().focus()
  }

  /** Tells the player of a new message. */
  const announce = (to: Circle, { account, name, text }: Message) => {
    const lead = circles.lead(account),
      answer = () => open(true, to)
    news.add({
      id: `chat:${to}:${account}:${++told}:`,
      topic: to === 'friends' ? 'friends' : 'chat',
      title: to === 'friends' ? `${name} (Freunde)` : name,
      text,
      acts: [
        ...(lead ? [{ icon: 'pin', label: 'Hinführen', run: lead }] : []),
        { icon: 'send', label: 'Antworten', run: answer },
      ],
      open: () => open(undefined, to),
    })
  }

  const onKey = (event: KeyboardEvent) => {
    if (
      event.key !== 'Enter' ||
      event.repeat ||
      // Something else has the key: a button, a field.
      event.target !== document.body ||
      (!sheetOpen &&
        document.querySelector('.phone, .notes, .stars, dialog[open]'))
    )
      return
    event.preventDefault()
    open(true)
  }
  addEventListener('keydown', onKey)

  return {
    write: () => open(true, 'friends'),
    online(now) {
      if (now === connected) return
      connected = now
      if (now) {
        removeApp = addApp({
          id: 'chat',
          order: 3,
          label: () => 'Chat',
          icon: () => BUBBLE,
          colour: '#4a8f3a',
          key: 'Enter',
          count: () => chat.unread.all + chat.unread.friends,
          run: () => open(),
        })
      } else removeApp?.()
      sheetOpen?.say(now ? '' : OFFLINE)
    },
    hear(message) {
      if (message.type === 'hush') {
        chat.hush(message.account)
        forget(message.account)
        fill()
      } else if (message.type === 'unsaid') {
        sheetOpen?.say(
          message.reason === 'muted'
            ? `Du bist stummgeschaltet, ${left(message.minutes)}.`
            : message.reason === 'alone'
              ? 'Das liest gerade niemand, weil keiner deiner Freunde im Dorf ist oder Mitteilungen bekommt.'
              : 'Nicht so schnell. Warte ein paar Sekunden.',
        )
        // The player need not type it again.
        if (sheetOpen && circle === sent.circle) field().value ||= sent.text
        else chat.draft[sent.circle] ||= sent.text
        if (message.reason === 'alone') askReaders()
      } else {
        const to = message.type === 'told' ? 'friends' : 'all'
        if (!chat.add(to, message)) return
        if (sheetOpen && to === circle) return fill()
        if (message.account === session.account?.id) return
        chat.unread[to]++
        // Whoever is in the chat sees the number at the other tab.
        if (sheetOpen) fill()
        else announce(to, message)
      }
    },
    remove() {
      leave()
      removeEventListener('keydown', onKey)
      removeApp?.()
    },
  }
}
