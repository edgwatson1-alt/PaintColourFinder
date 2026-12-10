import '@testing-library/jest-dom/vitest'
import { afterEach, vi } from 'vitest'
import { cleanup } from '@testing-library/react'

// jsdom does not implement these browser APIs.
window.scrollTo = vi.fn()
window.print = vi.fn()

afterEach(() => {
  cleanup()
  localStorage.clear()
  history.replaceState(null, '', '/')
  vi.restoreAllMocks()
  // jsdom has no matchMedia; tests that pretend to be a phone add one.
  delete window.matchMedia
})
