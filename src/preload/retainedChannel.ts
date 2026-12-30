/** The part of ipcRenderer this needs. */
interface MessageSource {
  on(channel: string, listener: (event: unknown, ...args: any[]) => void): unknown
}

/**
 * Subscribe function for a channel whose latest message is current state
 * (the slide on screen, the mode), not a one-off event.
 *
 * Main resends that state on did-finish-load, which can fire before React
 * has run the effects that subscribe. The message was then lost and a
 * reloaded projector window stayed empty until the next slide. Preload runs
 * before the page, so listening here never misses it; a new subscriber
 * gets the latest message straight away.
 */
export function retainedChannel<T>(
  source: MessageSource,
  channel: string
): (callback: (payload: T) => void) => () => void {
  const callbacks = new Set<(payload: T) => void>()
  let latest: { payload: T } | null = null

  source.on(channel, (_event: unknown, payload: T) => {
    latest = { payload }
    for (const callback of callbacks) callback(payload)
  })

  return (callback) => {
    callbacks.add(callback)
    if (latest) callback(latest.payload)
    return () => {
      callbacks.delete(callback)
    }
  }
}
