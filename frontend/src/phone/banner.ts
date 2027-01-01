import { notForGame, showKey } from '../map/action-keys'
import { sound } from '../sound/sound'
import { type App, allApps } from './apps'
import { icon } from './case'
import { type Entry, news, type Topic, TOPICS } from './news'

/** So long a notification can be read, in milliseconds. While it is covered, that waits. */
const READ = 8000
const STEP = 250
/** These do what its buttons do. */
const KEYS = ['U', 'Y']

/** For a topic whose app is gone, because the connection is lost. */
const BELL = 'M5 0h2v1h2v1h1v5h1v1h1v1H0V8h1V7h1V2h1V1h2zM4 10h4v1H4z'

/** The app to which a topic belongs, as long as the phone has it. */
export const appOf = (topic: Topic): App | undefined =>
  allApps().find(({ id }) => id === TOPICS[topic].app)

/** The picture of a topic. */
export function topicFace(topic: Topic): HTMLElement {
  const it = document.createElement('span'),
    about: { app: string; icon?: string; colour?: string } = TOPICS[topic],
    app = appOf(topic)
  it.className = 'app-face'
  it.innerHTML = icon(about.icon ?? app?.icon() ?? BELL)
  it.style.background = about.colour ?? app?.colour ?? '#6c727e'
  return it
}

/** The title and the text, always as text: nobody may write a piece of the page. */
export function wordsOf({ title, topic, text }: Entry): HTMLElement {
  const it = document.createElement('span'),
    head = document.createElement('b'),
    words = document.createElement('span')
  it.className = 'news-words'
  head.textContent = title ?? TOPICS[topic].label
  words.textContent = text
  it.append(head, ' ', words)
  return it
}

/**
 * Lets notifications slide out of the button of the phone, one at a time. Returns a
 * function that takes them away.
 */
export function createBanner(side: Element, phone: HTMLElement): () => void {
  const box = document.createElement('div')
  let shown: Entry | undefined,
    left = 0
  box.className = 'news'
  box.setAttribute('role', 'status')
  side.append(box)

  const close = () => {
    shown = undefined
    box.replaceChildren()
    phone.classList.remove('phone-rings')
  }
  const act = (entry: Entry, run?: () => void) => {
    close()
    news.see(entry.id)
    run?.()
  }
  const show = (entry: Entry) => {
    const main = document.createElement('button'),
      acts = document.createElement('div')
    shown = entry
    left = READ
    main.type = 'button'
    main.className = 'news-main'
    main.append(topicFace(entry.topic), wordsOf(entry))
    main.onclick = () => act(entry, entry.open)
    acts.className = 'news-acts'
    acts.append(
      ...(entry.acts ?? []).map(({ icon, label, run }, n) => {
        const b = document.createElement('button')
        b.type = 'button'
        b.dataset.icon = icon
        b.textContent = label
        showKey(b, KEYS[n])
        b.onclick = () => act(entry, run)
        return b
      }),
    )
    box.replaceChildren(main, ...(entry.acts?.length ? [acts] : []))
    phone.classList.remove('phone-rings')
    // Reading the size starts the movement anew.
    void phone.offsetWidth
    phone.classList.add('phone-rings')
    sound.effect('ping', 0.6)
  }
  const onKey = (event: KeyboardEvent) => {
    if (notForGame(event) || !shown || !box.checkVisibility()) return
    const n = KEYS.indexOf(event.key.toUpperCase())
    if (n < 0) return
    box.querySelectorAll<HTMLElement>('.news-acts button')[n]?.click()
  }
  const timer = setInterval(() => {
    if (
      !shown ||
      !box.checkVisibility() ||
      box.matches(':hover, :focus-within')
    )
      return
    left -= STEP
    if (left <= 0) close()
  }, STEP)
  addEventListener('keydown', onKey)
  news.onShow = show
  news.onChange = () => {
    // It was withdrawn, or the player has seen it elsewhere.
    const id = shown?.id
    if (id && !news.list.some((one) => one.id === id && !one.seen)) close()
  }
  return () => {
    clearInterval(timer)
    removeEventListener('keydown', onKey)
    news.onShow = news.onChange = undefined
    box.remove()
  }
}
