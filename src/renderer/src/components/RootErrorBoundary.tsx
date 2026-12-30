/**
 * Last line of defence, around the whole app in every window. The
 * boundaries further in catch nearly everything; this one handles a crash
 * in the shell around them.
 *
 * Nobody can click on the projector, stage or lower-thirds windows, so
 * those reload themselves. Main then replays the current slide, mode and
 * theme (attachProjectorReplay in main/ipc/output.ts). The delay stops a
 * crash that repeats on load from becoming a tight reload loop.
 */

import { useEffect, type ReactNode } from 'react'
import { windowKind } from '../lib/windowKind'
import { readUrlParams } from '../output/LowerThirdsView'
import { ErrorBoundary } from './ErrorBoundary'
import { Button } from './ui/Button'

export const RELOAD_DELAY_MS = 2000

interface RootErrorBoundaryProps {
  reload?: () => void
  children?: ReactNode
}

export function RootErrorBoundary({
  reload = () => window.location.reload(),
  children
}: RootErrorBoundaryProps): JSX.Element {
  const kind = windowKind()
  return (
    <ErrorBoundary
      area={`${kind} window`}
      fallback={() =>
        kind === 'operator' ? (
          <OperatorCrash reload={reload} />
        ) : (
          <ProjectorCrash
            background={kind === 'lowerthirds' ? readUrlParams().chroma : '#000000'}
            reload={reload}
          />
        )
      }
    >
      {children}
    </ErrorBoundary>
  )
}

function ProjectorCrash({
  background,
  reload
}: {
  background: string
  reload: () => void
}): JSX.Element {
  useEffect(() => {
    const id = setTimeout(reload, RELOAD_DELAY_MS)
    return () => clearTimeout(id)
  }, [reload])
  return <div className="h-screen w-screen" style={{ background }} />
}

function OperatorCrash({ reload }: { reload: () => void }): JSX.Element {
  const reloadAtHome = (): void => {
    // Reloading on /service/:id would start that service again from its
    // first slide, live on the projector.
    window.location.hash = '#/'
    reload()
  }
  return (
    <div
      role="alert"
      className="flex h-screen w-screen flex-col items-center justify-center gap-3 bg-app px-6 text-center text-foreground"
    >
      <h1 className="text-[20px] font-semibold">Present hit a problem</h1>
      <p className="max-w-md text-[14px] text-soft">
        Reload to go back to Home. If a service was running, you will need to start it again.
      </p>
      <Button type="button" className="mt-2" onClick={reloadAtHome}>
        Reload
      </Button>
    </div>
  )
}
