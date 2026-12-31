import type { Task, Todo } from './todo'

interface Guide {
  todo: Todo
  /** How many metres it is to a place. */
  far(at: NonNullable<Task['at']>): number
  /** Leads the player to a task that has a place. */
  lead(task: Task): void
}

export interface TodoPanel {
  /** Call it whenever the list has been put together anew. */
  refresh(): void
  remove(): void
}

/** The list of what there is to do, with its button below the one of the bag. */
export function createTodoPanel(side: Element, guide: Guide): TodoPanel {
  const { todo } = guide,
    toggle = document.createElement('button'),
    panel = document.createElement('div')
  toggle.type = 'button'
  toggle.className = 'todo-open'
  toggle.title = 'Aufgaben (Taste J)'
  toggle.setAttribute('aria-expanded', 'false')
  toggle.setAttribute('aria-keyshortcuts', 'J')
  toggle.innerHTML = `
    <span>Aufgaben</span>
    <svg viewBox="0 0 12 12" aria-hidden="true"><path fill-rule="evenodd" d="M1 1h3v3H1zM2 2v1h1V2zM5 2h6v1H5zM1 5h3v3H1zM5 6h6v1H5zM1 9h3v2H1zM5 9h6v1H5z"/></svg>
    <b></b>`
  panel.className = 'play-bag todo'
  panel.setAttribute('role', 'dialog')
  panel.setAttribute('aria-label', 'Aufgaben')
  panel.hidden = true
  panel.innerHTML = `
    <strong>Aufgaben</strong>
    <p class="todo-about">Das steht im Dorf gerade an. Manches erledigt sich auch von allein.</p>
    <ul class="todo-list"></ul>
    <button type="button" class="play-close">Schließen</button>`
  side.querySelector('.play-open')!.after(toggle)
  side.parentElement!.append(panel)
  const count = toggle.querySelector('b')!,
    list = panel.querySelector('.todo-list')!,
    rows = new Map<string, { row: HTMLElement; far: HTMLElement; is: string }>()

  const cancel = (task: Task) => {
    todo.cancel(task)
    refresh()
  }
  const button = (label: string, run: () => void) => {
    const b = document.createElement('button')
    b.type = 'button'
    b.textContent = label
    b.onclick = run
    return b
  }
  const build = (task: Task, over: boolean) => {
    const row = document.createElement('li'),
      words = document.createElement('div'),
      title = document.createElement(over ? 's' : 'b'),
      text = document.createElement('span'),
      far = document.createElement('i')
    title.textContent = task.title
    text.textContent = over ? 'Hat sich erledigt.' : task.text
    words.append(title, text, far)
    row.append(words)
    row.classList.toggle('todo-over', over)
    if (over) return { row, far }
    if (task.at)
      row.append(
        button('Hinführen', () => {
          // Where it is may have changed since the row was made.
          guide.lead(todo.open.find(({ id }) => id === task.id) ?? task)
          show(false)
        }),
      )
    if (task.cancel) row.append(button('Abbrechen', () => cancel(task)))
    return { row, far }
  }

  /** Changes only the rows that are different, so that no button goes away under a finger. */
  const fill = () => {
    const all = [
        ...todo.open.map((task) => ({ task, over: false })),
        ...todo.over.map((task) => ({ task, over: true })),
      ],
      ids = new Set(all.map(({ task }) => task.id))
    for (const [id, { row }] of rows)
      if (!ids.has(id)) {
        row.remove()
        rows.delete(id)
      }
    all.forEach(({ task, over }, n) => {
      const { id, title, text, at } = task,
        is = JSON.stringify([over, title, text, !!at, !!task.cancel])
      let shown = rows.get(id)
      if (shown?.is !== is) {
        const next = { ...build(task, over), is }
        shown?.row.replaceWith(next.row)
        rows.set(id, (shown = next))
      }
      const { row, far } = shown
      far.textContent =
        at && !over ? `${Math.round(guide.far(at) / 10) * 10} m` : ''
      if (list.children[n] !== row) list.insertBefore(row, list.children[n])
    })
    panel.querySelector('.todo-about')!.textContent = todo.open.length
      ? 'Das steht im Dorf gerade an. Manches erledigt sich auch von allein.'
      : 'Gerade ist nichts zu tun. Schau später noch einmal nach.'
  }
  const refresh = () => {
    const { length } = todo.open
    count.textContent = `${length}`
    count.hidden = !length
    toggle.setAttribute('aria-label', `Aufgaben, ${length} offen`)
    if (!panel.hidden) fill()
  }
  const show = (open: boolean) => {
    if (open) fill()
    panel.hidden = !open
    toggle.setAttribute('aria-expanded', String(open))
  }

  toggle.onclick = () => show(!!panel.hidden)
  panel.querySelector<HTMLElement>('.play-close')!.onclick = () => show(false)
  const onKey = (event: KeyboardEvent) => {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return
    const key = event.key.toLowerCase()
    if (key === 'j') show(!!panel.hidden)
    // The bag opens in the same place.
    else if (['escape', 'q', 'i'].includes(key)) show(false)
  }
  // As with the bag, a tap beside the list closes it.
  const onTouch = ({ target }: Event) => {
    if (
      !panel.hidden &&
      target instanceof Element &&
      !panel.contains(target) &&
      !target.closest('.todo-open, dialog')
    )
      show(false)
  }
  addEventListener('keydown', onKey)
  addEventListener('pointerdown', onTouch, true)
  refresh()
  return {
    refresh,
    remove() {
      removeEventListener('keydown', onKey)
      removeEventListener('pointerdown', onTouch, true)
      toggle.remove()
      panel.remove()
    },
  }
}
