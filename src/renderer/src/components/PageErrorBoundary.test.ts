// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter, useLocation, useNavigate } from 'react-router-dom'
import { PageErrorBoundary } from './PageErrorBoundary'
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let root: Root
let container: HTMLElement

function Page(): JSX.Element {
  const { pathname } = useLocation()
  if (pathname === '/broken') throw new Error('boom')
  return createElement('p', null, 'page ok')
}

function Shell(): JSX.Element {
  const navigate = useNavigate()
  return createElement(
    'div',
    null,
    createElement('nav', { onClick: () => navigate('/fine') }, 'sidebar'),
    createElement(PageErrorBoundary, null, createElement(Page))
  )
}

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
})

afterEach(() => {
  act(() => root.unmount())
  container.remove()
  vi.restoreAllMocks()
})

it('keeps the sidebar when a page crashes, and recovers on another page', () => {
  act(() =>
    root.render(
      createElement(MemoryRouter, { initialEntries: ['/broken'] }, createElement(Shell))
    )
  )
  expect(container.querySelector('[role="alert"]')).not.toBeNull()
  act(() => container.querySelector('nav')!.click())
  expect(container.textContent).toBe('sidebarpage ok')
})
