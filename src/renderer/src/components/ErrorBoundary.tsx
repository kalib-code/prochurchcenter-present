/**
 * ErrorBoundary — contains a render crash to one part of a window.
 *
 * Without a boundary React unmounts the whole tree when any component
 * throws while rendering, which blanks the window. Callers pick a
 * fallback that suits the window: black on the projector, a recovery
 * panel for the operator.
 *
 * `resetKeys`: when any entry changes, the children are tried again, so
 * moving on to the next slide or page recovers without a click.
 *
 * Only render-time errors are caught. React does not route errors from
 * event handlers, timers or promises here (they don't blank the window).
 */

import { Component, type ErrorInfo, type ReactNode } from 'react'

interface ErrorBoundaryProps {
  /** Names the crashed area in the console log. */
  area: string
  fallback: (retry: () => void) => ReactNode
  resetKeys?: readonly unknown[]
  children?: ReactNode
}

interface ErrorBoundaryState {
  crashed: boolean
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { crashed: false }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { crashed: true }
  }

  componentDidCatch(error: unknown, info: ErrorInfo): void {
    console.error(`[ErrorBoundary] ${this.props.area} crashed`, error, info.componentStack)
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps, prevState: ErrorBoundaryState): void {
    // prevState check: the update that CAUSED the crash usually changed a
    // reset key too. Resetting on it would retry the same broken content
    // forever.
    if (!this.state.crashed || !prevState.crashed) return
    const prev = prevProps.resetKeys ?? []
    const next = this.props.resetKeys ?? []
    if (prev.length !== next.length || next.some((key, i) => !Object.is(key, prev[i]))) {
      this.retry()
    }
  }

  private retry = (): void => this.setState({ crashed: false })

  render(): ReactNode {
    return this.state.crashed ? this.props.fallback(this.retry) : this.props.children
  }
}
