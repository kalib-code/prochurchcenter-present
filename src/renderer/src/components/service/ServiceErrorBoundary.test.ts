// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import type { RenderableItem } from '../../lib/slideify'
import { useServiceStore } from '../../stores/useServiceStore'
import { ServiceErrorBoundary } from './ServiceErrorBoundary'
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const items: RenderableItem[] = [
  {
    id: 'a',
    kind: 'song',
    label: 'Song',
    slides: ['one', 'two', 'three'].map((l) => ({ kind: 'text' as const, lines: [l] }))
  }
]

let root: Root
let container: HTMLElement
let crashing: boolean
const setBlack = vi.fn(async () => {})

/** Stands in for ServiceMode: slide two crashes while `crashing`. */
function Operator(): JSX.Element {
  const s = useServiceStore((x) => x.state)
  if (s.mode === 'running' && s.slideIndex === 1 && crashing) throw new Error('boom')
  return createElement('div', null, s.mode === 'running' ? `at slide ${s.slideIndex}` : s.mode)
}

function press(key: string): void {
  act(() => {
    document.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))
  })
}

function slideIndex(): number | null {
  const s = useServiceStore.getState().state
  return s.mode === 'running' ? s.slideIndex : null
}

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  crashing = true
  setBlack.mockClear()
  const noop = async (): Promise<void> => {}
  ;(window as unknown as { api: unknown }).api = {
    output: {
      setSlide: noop,
      setBlack,
      setLogo: noop,
      setLive: noop,
      setItemThemeOverride: noop,
      setLowerThirdsContent: noop
    }
  }
  useServiceStore.getState().start({ setlistId: 's', setlistName: 'Sunday', items })
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
  act(() =>
    root.render(
      createElement(
        MemoryRouter,
        null,
        createElement(ServiceErrorBoundary, null, createElement(Operator))
      )
    )
  )
  act(() => useServiceStore.getState().nextSlide()) // onto the crashing slide
})

afterEach(() => {
  act(() => root.unmount())
  container.remove()
  useServiceStore.setState({ state: { mode: 'idle' } })
  vi.restoreAllMocks()
})

describe('ServiceErrorBoundary', () => {
  it('shows a recovery screen and leaves the running service alone', () => {
    expect(container.querySelector('[role="alert"]')).not.toBeNull()
    expect(slideIndex()).toBe(1)
    expect(setBlack).not.toHaveBeenCalled()
  })

  it('keeps the service keys working, and recovers on the next slide', () => {
    press('b')
    expect(setBlack).toHaveBeenCalledTimes(1)
    press(' ')
    expect(container.textContent).toBe('at slide 2')
  })

  it('resumes on the same slide with "Try again"', () => {
    crashing = false
    const retry = [...container.querySelectorAll('button')].find((b) =>
      b.textContent?.includes('Try again')
    )
    act(() => retry!.click())
    expect(container.textContent).toBe('at slide 1')
  })
})
