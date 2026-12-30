import { EventEmitter } from 'events'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { BrowserWindow } from 'electron'
import { recoverFromProcessCrash, RECOVERY_DELAY_MS } from './crashRecovery'

function fakeWindow(): {
  win: BrowserWindow
  crash: (reason: string) => void
  destroy: () => void
} {
  const webContents = new EventEmitter()
  let destroyed = false
  return {
    win: { webContents, isDestroyed: () => destroyed } as unknown as BrowserWindow,
    crash: (reason) => webContents.emit('render-process-gone', {}, { reason, exitCode: 1 }),
    destroy: () => {
      destroyed = true
    }
  }
}

describe('recoverFromProcessCrash', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it.each(['crashed', 'oom', 'killed'])('loads the window again after "%s"', (reason) => {
    const { win, crash } = fakeWindow()
    const load = vi.fn()
    recoverFromProcessCrash(win, 'output', load)
    crash(reason)
    expect(load).not.toHaveBeenCalled()
    vi.advanceTimersByTime(RECOVERY_DELAY_MS)
    expect(load).toHaveBeenCalledTimes(1)
  })

  it('recovers from every crash, not just the first', () => {
    const { win, crash } = fakeWindow()
    const load = vi.fn()
    recoverFromProcessCrash(win, 'output', load)
    crash('crashed')
    vi.advanceTimersByTime(RECOVERY_DELAY_MS)
    crash('crashed')
    vi.advanceTimersByTime(RECOVERY_DELAY_MS)
    expect(load).toHaveBeenCalledTimes(2)
  })

  it('ignores a normal exit', () => {
    const { win, crash } = fakeWindow()
    const load = vi.fn()
    recoverFromProcessCrash(win, 'output', load)
    crash('clean-exit')
    vi.advanceTimersByTime(RECOVERY_DELAY_MS)
    expect(load).not.toHaveBeenCalled()
  })

  it('does nothing if the window was closed in the meantime', () => {
    const { win, crash, destroy } = fakeWindow()
    const load = vi.fn()
    recoverFromProcessCrash(win, 'output', load)
    crash('crashed')
    destroy()
    vi.advanceTimersByTime(RECOVERY_DELAY_MS)
    expect(load).not.toHaveBeenCalled()
  })
})
