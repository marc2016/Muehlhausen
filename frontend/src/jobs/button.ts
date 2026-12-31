import type { Jobs } from './jobs'

/** The small button that takes on a job and, once it runs, cancels it. */
export function createJobButton(jobs: Jobs) {
  const button = document.createElement('button'),
    title = document.createElement('small'),
    label = document.createElement('span')
  button.type = 'button'
  button.className = 'play-job'
  button.hidden = true
  button.title = 'Taste K'
  button.setAttribute('aria-keyshortcuts', 'K')
  button.append(title, label)
  document.querySelector('.play-side')!.append(button)
  const press = () => (jobs.current ? jobs.cancel() : jobs.accept()),
    onKey = ({ key, repeat, ctrlKey, metaKey, altKey }: KeyboardEvent) => {
      if (repeat || ctrlKey || metaKey || altKey) return
      if (key.toLowerCase() === 'k') press()
    }
  button.onclick = () => {
    press()
    // Otherwise the space bar would press it again.
    button.blur()
  }
  addEventListener('keydown', onKey)
  return {
    /** Call it for every frame. */
    refresh() {
      const { current, offer } = jobs,
        job = current ?? offer,
        says = current ? 'Job abbrechen' : 'Job übernehmen'
      button.hidden = !job
      if (!job) return
      // Once it runs, the way and the to-do list say what it is.
      title.hidden = !!current
      if (title.textContent !== job.title) title.textContent = job.title
      if (label.textContent !== says) label.textContent = says
      label.dataset.icon = current ? 'cross' : 'check'
      button.classList.toggle('play-running', !!current)
    },
    remove() {
      removeEventListener('keydown', onKey)
      button.remove()
    },
  }
}
