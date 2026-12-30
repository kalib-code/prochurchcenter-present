/**
 * SlideRenderer for the live windows (projector, stage monitor). A slide
 * that can't be drawn shows as black instead of taking the window down,
 * and the next slide, mode or theme change is drawn normally.
 */

import type { ComponentProps } from 'react'
import { ErrorBoundary } from './ErrorBoundary'
import { SlideRenderer } from './SlideRenderer'

export function SafeSlideRenderer(props: ComponentProps<typeof SlideRenderer>): JSX.Element {
  return (
    <ErrorBoundary
      area="slide"
      resetKeys={[props.payload, props.mode, props.theme]}
      fallback={() => <div className="h-full w-full bg-black" />}
    >
      <SlideRenderer {...props} />
    </ErrorBoundary>
  )
}
