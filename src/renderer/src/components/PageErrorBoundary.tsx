/**
 * Contains a page crash to the content area, so the sidebar keeps working
 * and opening another page recovers.
 */

import type { ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { ErrorBoundary } from './ErrorBoundary'
import { Button } from './ui/Button'

export function PageErrorBoundary({ children }: { children?: ReactNode }): JSX.Element {
  const { pathname } = useLocation()
  return (
    <ErrorBoundary
      area={`page ${pathname}`}
      resetKeys={[pathname]}
      fallback={(retry) => (
        <div
          role="alert"
          className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center"
        >
          <h1 className="text-[18px] font-semibold">This page hit a problem</h1>
          <p className="max-w-sm text-[13.5px] text-soft">
            Try again, or open another page from the sidebar.
          </p>
          <Button type="button" className="mt-2" onClick={retry}>
            Try again
          </Button>
        </div>
      )}
    >
      {children}
    </ErrorBoundary>
  )
}
