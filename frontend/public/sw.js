// Shows notifications while the game is closed. It does not touch what the game loads.

addEventListener('push', (event) => {
  let notice = {}
  try {
    notice = event.data.json()
  } catch {
    // Something has to be shown, or the browser takes the permission away.
  }
  event.waitUntil(
    registration.showNotification(notice.title || 'Mühlhausen', {
      body: notice.body || 'Im Dorf gibt es etwas Neues.',
      tag: notice.tag || undefined,
      icon: 'icon.png',
      lang: 'de',
    }),
  )
})

addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(
    clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((pages) => {
        // Only the game itself, not the admin area or the page for links in mails.
        const game = pages.find(({ url }) =>
          [registration.scope, `${registration.scope}index.html`].includes(
            url.split(/[?#]/)[0],
          ),
        )
        return game ? game.focus() : clients.openWindow(registration.scope)
      }),
  )
})
