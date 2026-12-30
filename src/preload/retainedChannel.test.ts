import { EventEmitter } from 'events'
import { expect, it, vi } from 'vitest'
import { retainedChannel } from './retainedChannel'

const CH = 'output:event:slide'

it('hands over a message that arrived before anyone was listening', () => {
  const ipc = new EventEmitter()
  const subscribe = retainedChannel<string>(ipc, CH)
  ipc.emit(CH, {}, 'slide 1')
  ipc.emit(CH, {}, 'slide 2')
  const cb = vi.fn()
  subscribe(cb)
  expect(cb.mock.calls).toEqual([['slide 2']])
})

it('passes on later messages once each', () => {
  const ipc = new EventEmitter()
  const cb = vi.fn()
  retainedChannel<string>(ipc, CH)(cb)
  expect(cb).not.toHaveBeenCalled()
  ipc.emit(CH, {}, 'slide 1')
  expect(cb.mock.calls).toEqual([['slide 1']])
})

it('hands over null, which clears a theme override', () => {
  const ipc = new EventEmitter()
  const subscribe = retainedChannel<string | null>(ipc, CH)
  ipc.emit(CH, {}, null)
  const cb = vi.fn()
  subscribe(cb)
  expect(cb.mock.calls).toEqual([[null]])
})

it('stops after unsubscribing', () => {
  const ipc = new EventEmitter()
  const cb = vi.fn()
  retainedChannel<string>(ipc, CH)(cb)()
  ipc.emit(CH, {}, 'slide 1')
  expect(cb).not.toHaveBeenCalled()
})
