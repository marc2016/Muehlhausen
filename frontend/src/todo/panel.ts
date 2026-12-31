import { addApp } from '../phone/apps'
import { onPhone } from '../phone/case'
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

/** The list of what there is to do, as an app on the phone. The key J opens it as well. */
export function createTodoPanel(guide: Guide): TodoPanel {
  const { todo } = guide,
    panel = document.createElement('div')
  let open = false,
    /** Puts the phone with the list away. */
    leave = () => {}
  panel.className = 'todo phone-page'
  panel.innerHTML = `
    <p class="todo-about"></p>
    <ul class="todo-list"></ul>`
  const list = panel.querySelector('.todo-list')!,
    rows = new Map<string, { row: HTMLElement; far: HTMLElement; is: string }>()

  const cancel = (task: Task) => {
    todo.cancel(task)
    refresh()
  }
  const button = (icon: string, label: string, run: () => void) => {
    const b = document.createElement('button')
    b.type = 'button'
    b.dataset.icon = icon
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
        button('pin', 'Hinführen', () => {
          // Where it is may have changed since the row was made.
          guide.lead(todo.open.find(({ id }) => id === task.id) ?? task)
          leave()
        }),
      )
    if (task.cancel)
      row.append(button('cross', 'Abbrechen', () => cancel(task)))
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
    if (open) fill()
  }
  const show = () => {
    fill()
    leave = onPhone('Aufgaben', panel, () => (open = false))
    open = true
  }
  const onKey = (event: KeyboardEvent) => {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return
    if (event.key.toLowerCase() !== 'j') return
    if (open) leave()
    else show()
  }
  addEventListener('keydown', onKey)
  const removeApp = addApp({
    id: 'todo',
    order: 2,
    label: () => 'Aufgaben',
    icon: () =>
      'M1 1h3v3H1zM2 2v1h1V2zM5 2h6v1H5zM1 5h3v3H1zM5 6h6v1H5zM1 9h3v2H1zM5 9h6v1H5z',
    colour: '#e07a22',
    run: show,
    count: () => todo.open.length,
  })
  return {
    refresh,
    remove() {
      removeEventListener('keydown', onKey)
      leave()
      removeApp()
    },
  }
}
