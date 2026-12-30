import type { BrowserWindow } from 'electron'

/** Pause before loading again, so a crash on load can't loop tightly. */
export const RECOVERY_DELAY_MS = 1000

/**
 * Bring a window back when its whole renderer process dies (crash, out of
 * memory, killed by the OS). React error boundaries can't help there:
 * nothing is left running in the window.
 *
 * `load` puts the content back. Projector windows reload in place, and
 * their did-finish-load replay restores the current slide.
 */
export function recoverFromProcessCrash(
  win: BrowserWindow,
  name: string,
  load: () => void
): void {
  win.webContents.on('render-process-gone', (_event, { reason, exitCode }) => {
    if (reason === 'clean-exit') return
    console.error(`[window] ${name} process gone: ${reason} (exit code ${exitCode})`)
    setTimeout(() => {
      if (!win.isDestroyed()) load()
    }, RECOVERY_DELAY_MS)
  })
}
