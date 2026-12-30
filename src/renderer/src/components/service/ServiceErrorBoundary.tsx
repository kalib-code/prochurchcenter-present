/**
 * Keeps a live service controllable when the Service Mode page crashes.
 *
 * The service itself lives in useServiceStore, outside the page, so it
 * keeps running: the projector still shows its slide, remote cues still
 * work, and "Try again" returns to the same slide. The recovery screen
 * keeps the Service Mode keys alive, and any slide change retries the page.
 */

import { useCallback, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { useKeyboard } from '../../hooks/useKeyboard'
import { useServiceStore } from '../../stores/useServiceStore'
import { ErrorBoundary } from '../ErrorBoundary'
import { Button } from '../ui/Button'

export function ServiceErrorBoundary({ children }: { children?: ReactNode }): JSX.Element {
  const position = useServiceStore(({ state }) =>
    state.mode === 'running' ? `${state.itemIndex}:${state.slideIndex}` : state.mode
  )
  return (
    <ErrorBoundary
      area="Service Mode"
      resetKeys={[position]}
      fallback={(retry) => <ServiceRecovery onRetry={retry} />}
    >
      {children}
    </ErrorBoundary>
  )
}

function ServiceRecovery({ onRetry }: { onRetry: () => void }): JSX.Element {
  const navigate = useNavigate()
  const running = useServiceStore((s) => s.state.mode === 'running')
  const nextSlide = useServiceStore((s) => s.nextSlide)
  const exit = useServiceStore((s) => s.exit)

  // Same confirm + exit + navigate path as ServiceMode's own exit.
  const leave = useCallback((): void => {
    if (running && !window.confirm('Exit service mode?')) return
    exit()
    navigate('/')
  }, [running, exit, navigate])

  useKeyboard({ enabled: running, onExit: leave })

  return (
    <div
      role="alert"
      className="flex h-screen w-screen flex-col items-center justify-center gap-3 bg-app px-6 text-center text-foreground"
    >
      <h1 className="text-[20px] font-semibold">This screen hit a problem</h1>
      <p className="max-w-md text-[14px] text-soft">
        {running
          ? 'Your service is still running. Try again to return to the same slide. The usual keys still work: Space for next, B for blackout.'
          : 'Try again, or go back to Home.'}
      </p>
      <div className="mt-2 flex gap-2">
        <Button type="button" onClick={onRetry}>
          Try again
        </Button>
        {running && (
          <Button type="button" variant="secondary" onClick={nextSlide}>
            Next slide
          </Button>
        )}
        <Button type="button" variant="ghost" onClick={leave}>
          {running ? 'Exit service' : 'Go to Home'}
        </Button>
      </div>
    </div>
  )
}
