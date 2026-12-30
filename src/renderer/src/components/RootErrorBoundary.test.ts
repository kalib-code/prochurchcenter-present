// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { RELOAD_DELAY_MS, RootErrorBoundary } from './RootErrorBoundary'
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let root: Root
let container: HTMLElement
const reload = vi.fn()

function Crash(): JSX.Element {
  throw new Error('boom')
}

function mountAt(hash: string): void {
  window.location.hash = hash
  act(() => root.render(createElement(RootErrorBoundary, { reload }, createElement(Crash))))
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.spyOn(console, 'error').mockImplementation(() => {})
  reload.mockClear()
  container = document.createElement('div')
  root = createRoot(container)
})

afterEach(() => {
  act(() => root.unmount())
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('RootErrorBoundary', () => {
  it('shows only black on the projector, then reloads it by itself', () => {
    mountAt('#/output')
    expect(container.textContent).toBe('')
    expect((container.firstElementChild as HTMLElement).style.background).toBe('rgb(0, 0, 0)')
    expect(reload).not.toHaveBeenCalled()
    act(() => vi.advanceTimersByTime(RELOAD_DELAY_MS))
    expect(reload).toHaveBeenCalledTimes(1)
  })

  it('keeps the chroma colour in the lower-thirds window', () => {
    mountAt('#/lowerthirds?chroma=%23FF00FF')
    expect((container.firstElementChild as HTMLElement).style.background).toBe('rgb(255, 0, 255)')
  })

  it('lets the operator choose when to reload, and lands on Home', () => {
    // Reloading on the service route would restart the service at slide 1.
    mountAt('#/service/abc')
    act(() => vi.advanceTimersByTime(RELOAD_DELAY_MS * 5))
    expect(reload).not.toHaveBeenCalled()
    act(() => container.querySelector('button')!.click())
    expect(reload).toHaveBeenCalledTimes(1)
    expect(window.location.hash).toBe('#/')
  })
})
