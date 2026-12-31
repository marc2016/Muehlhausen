import { session, users } from '../account/account'
import { addApp } from '../phone/apps'
import { onPhone } from '../phone/case'
import { sheet } from '../sheet'
import { Chat, type ChatNews, left, LONGEST, type Message } from './chat'

/** How long a new message stays over the map, in milliseconds. */
const READ = 8000
/** So many new messages stand there at once. */
const AT_ONCE = 2
const BUBBLE = 'M1 1h10v8H6v1H5v1H3V9H1zM3 3v1h6V3zM3 5v1h4V5z'
/** For how many minutes moderators mute somebody. */
const MUTES = { '1 Stunde': 60, '1 Tag': 1440, '30 Tage': 43_200 }

/** The chat of the players, as far as it can be seen. */
export interface ChatView {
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
 * Adds the ways into the chat: a button to `box` for large screens, an app on
 * the phone, the Enter key and each new message. `say` sends a text and returns whether
 * there was a connection; `freeze` lets go of all keys, because the game does not hear
 * when they come up while the player types.
 */
export function createChat(
  box: Element,
  say: (text: string) => boolean,
  freeze: () => void,
): ChatView {
  const chat = new Chat(),
    fresh = document.createElement('div'),
    way = button(
      'Chat',
      () => {
        way.blur()
        open()
      },
      'chat',
    ),
    mayMute = session.account?.role !== 'player'
  let connected = false,
    sheetOpen: ReturnType<typeof sheet> | undefined,
    removeApp: (() => void) | undefined,
    /** Puts the phone with the chat away. */
    leave = () => {},
    /** What the server has not confirmed yet. */
    sent = ''
  fresh.className = 'chat-new'
  fresh.setAttribute('role', 'status')
  way.className = 'notes-open'
  way.title = 'Chat (Eingabetaste)'
  way.setAttribute('aria-keyshortcuts', 'Enter')

  const field = () => sheetOpen!.find<HTMLInputElement>('input'),
    title = () => (chat.unread ? `Chat (${chat.unread})` : 'Chat')
  const count = (unread: number) => {
    chat.unread = unread
    way.textContent = title()
  }

  /** The phone shows something else, or nothing. */
  const gone = () => {
    chat.draft = field().value
    sheetOpen = undefined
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

  /** Shows all messages anew. Whoever reads further up stays there. */
  const fill = () => {
    if (!sheetOpen) return
    const { find } = sheetOpen,
      view = find('.chat-view'),
      atEnd = view.scrollHeight - view.scrollTop - view.clientHeight < 30,
      { messages, others } = chat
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

  const open = (typing = matchMedia('(pointer: fine)').matches) => {
    if (!connected) return
    if (!sheetOpen) {
      freeze()
      fresh.replaceChildren()
      sheetOpen = sheet(
        'Chat',
        `<div class="chat-view" tabindex="0">
           <details class="chat-hidden"><summary></summary><div class="notes-row"></div></details>
           <p class="chat-none">Alle im Dorf lesen mit. Gespeichert wird nichts.</p>
           <ol role="log" aria-label="Nachrichten"></ol>
         </div>
         <div class="chat-choice"></div>
         <p class="notes-state" role="status"></p>
         <form><input maxlength="${LONGEST}" aria-label="Nachricht" placeholder="Nachricht an alle" autocomplete="off" enterkeyhint="send"><button data-icon="send">Senden</button></form>`,
        () => leave(),
      )
      const { panel, find } = sheetOpen
      panel.classList.add('chat')
      field().value = chat.draft
      find('form').onsubmit = (event) => {
        event.preventDefault()
        const text = field().value.trim()
        // Enter opens the chat, so without a text it closes it.
        if (!text) return leave()
        if (!say(text)) return
        sent = text
        field().value = ''
        sheetOpen!.say('')
        find('.chat-view').scrollTop = find('.chat-view').scrollHeight
      }
      count(0)
      panel.removeAttribute('role')
      leave = onPhone('Chat', panel, gone)
      fill()
      find('.chat-view').scrollTop = find('.chat-view').scrollHeight
    }
    if (typing) field().focus()
  }

  /** Shows a new message over the map for a while. */
  const announce = ({ account, name, text }: Message) => {
    const b = button('', () => open(), 'chat')
    b.dataset.account = String(account)
    const lines = document.createElement('div')
    lines.append(span('chat-name', name), ' ', text)
    b.append(lines)
    fresh.append(b)
    while (fresh.childElementCount > AT_ONCE) fresh.firstChild!.remove()
    setTimeout(() => b.remove(), READ)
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
  document.body.append(fresh)

  return {
    online(now) {
      if (now === connected) return
      connected = now
      if (now) {
        box.append(way)
        removeApp = addApp({
          id: 'chat',
          order: 3,
          label: () => 'Chat',
          icon: () => BUBBLE,
          colour: '#4a8f3a',
          count: () => chat.unread,
          run: () => open(),
        })
      } else {
        way.remove()
        removeApp?.()
      }
      sheetOpen?.say(now ? '' : 'Gerade keine Verbindung zu den anderen.')
    },
    hear(news) {
      if (news.type === 'hush') {
        chat.hush(news.account)
        fresh
          .querySelectorAll(`[data-account="${news.account}"]`)
          .forEach((b) => b.remove())
        fill()
      } else if (news.type === 'unsaid') {
        sheetOpen?.say(
          news.reason === 'muted'
            ? `Du bist stummgeschaltet, ${left(news.minutes)}.`
            : 'Nicht so schnell. Warte ein paar Sekunden.',
        )
        // The player need not type it again.
        if (sheetOpen) field().value ||= sent
        else chat.draft ||= sent
      } else if (chat.add(news)) {
        if (sheetOpen) return fill()
        if (news.account === session.account?.id) return
        count(chat.unread + 1)
        announce(news)
      }
    },
    remove() {
      leave()
      removeEventListener('keydown', onKey)
      removeApp?.()
      way.remove()
      fresh.remove()
      count(0)
    },
  }
}
