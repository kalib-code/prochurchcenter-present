// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, createElement, type ComponentType } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import type { LowerThirdsContent, SlidePayload, StageContext } from '@shared/ipc-contract'
import type { Theme } from '@shared/types'
import { useThemeStore } from '../stores/useThemeStore'
import { LowerThirdsView } from './LowerThirdsView'
import { OutputView } from './OutputView'
import { StageView } from './StageView'

// pdf.js needs DOMMatrix at import time, which jsdom lacks. No PDFs here.
vi.mock('../lib/pdfLoader', () => ({ loadPdfDocument: vi.fn() }))
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const theme = {
  backgroundColor: '#112233',
  textColor: '#ffffff',
  fontFamily: 'system-ui',
  fontSizePercent: 100,
  textAlign: 'center',
  textPosition: 'center'
} as Theme

const good = (line: string): SlidePayload => ({ kind: 'text', lines: [line] })
// A payload the renderer cannot draw: reading `.lines` really throws.
const bad = { kind: 'text' } as unknown as SlidePayload

let root: Root
let container: HTMLElement
const listeners: Record<string, (v: unknown) => void> = {}

function send(channel: string, value: unknown): void {
  act(() => listeners[channel](value))
}

function mount(View: ComponentType): void {
  act(() => root.render(createElement(View)))
}

beforeEach(() => {
  // jsdom has no layout, so the auto-fit observer never needs to fire.
  vi.stubGlobal('ResizeObserver', class { observe(): void {} disconnect(): void {} })
  // React logs every caught render error; expected here.
  vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.spyOn(console, 'log').mockImplementation(() => {})
  const on =
    (name: string) =>
    (cb: (v: unknown) => void): (() => void) => {
      listeners[name] = cb
      return () => {}
    }
  ;(window as unknown as { api: unknown }).api = {
    output: {
      onSlide: on('slide'),
      onMode: on('mode'),
      onItemThemeOverride: on('override'),
      onVideoControl: on('videoControl'),
      onStageContext: on('stage'),
      onLowerThirdsContent: on('lowerThirds')
    },
    theme: { get: async () => theme, onChange: on('theme') }
  }
  useThemeStore.setState({ theme })
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
})

afterEach(() => {
  act(() => root.unmount())
  container.remove()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('projector', () => {
  it('goes black on a slide that crashes, then recovers on the next slide', () => {
    mount(OutputView)
    send('slide', good('Amazing grace'))
    expect(container.textContent).toContain('Amazing grace')

    send('slide', bad)
    expect(container.textContent).toBe('')
    expect(container.querySelector('.bg-black')).not.toBeNull()

    send('slide', good('How sweet the sound'))
    expect(container.textContent).toContain('How sweet the sound')
  })
})

describe('stage monitor', () => {
  it('keeps the current slide and notes when the next slide crashes', () => {
    mount(StageView)
    const ctx: StageContext = {
      currentSlide: good('Now singing'),
      nextSlide: bad,
      itemLabel: 'Song',
      slideIndex: 0,
      totalSlides: 2,
      notes: 'Pray after this'
    }
    send('stage', ctx)
    expect(container.textContent).toContain('Now singing')
    expect(container.textContent).toContain('Pray after this')
  })
})

describe('lower thirds', () => {
  it('keeps the chroma background when the graphic crashes, then recovers', () => {
    mount(LowerThirdsView)
    const strip = (): HTMLElement => container.firstElementChild as HTMLElement
    const show = (title: unknown): void =>
      send('lowerThirds', { visible: true, title, subtitle: '' } as LowerThirdsContent)

    show({ not: 'renderable' })
    expect(strip().style.background).toBe('rgb(0, 255, 0)')
    expect(container.textContent).toBe('')

    show('Verse 1')
    expect(container.textContent).toContain('Verse 1')
  })
})
