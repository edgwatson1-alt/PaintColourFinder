import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { installDevice } from '../../src/domain/install.js'
import { useInstallNudge } from '../../src/state/useInstallNudge.js'

describe('installDevice', () => {
  test('picks the steps for the device', () => {
    expect(installDevice('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)')).toBe('iphone')
    expect(installDevice('Mozilla/5.0 (Linux; Android 16; Pixel 10 Pro)')).toBe('android')
    expect(installDevice('Mozilla/5.0 (Windows NT 10.0; Win64; x64)')).toBe('computer')
  })
})

describe('useInstallNudge', () => {
  beforeEach(() => { localStorage.clear(); vi.useFakeTimers() })
  afterEach(() => vi.useRealTimers())

  // Advance the clock a second at a time, tapping the page every so often if busy.
  const use = (seconds, { busy = true } = {}) => act(() => {
    for (let s = 0; s < seconds; s++) {
      if (busy && s % 20 === 0) window.dispatchEvent(new Event('pointerdown'))
      vi.advanceTimersByTime(1000)
    }
  })

  test('asks after three minutes of use, and only once', () => {
    const { result, unmount } = renderHook(() => useInstallNudge())
    use(170)
    expect(result.current.show).toBe(false)
    use(15)
    expect(result.current.show).toBe(true)
    expect(localStorage.getItem('pc-install-asked')).toBe('asked')
    act(() => result.current.dismiss())
    unmount()

    const again = renderHook(() => useInstallNudge())
    use(400)
    expect(again.result.current.show).toBe(false)
  })

  test('time away from the page does not count', () => {
    const { result } = renderHook(() => useInstallNudge())
    use(100)
    use(300, { busy: false })
    expect(result.current.show).toBe(false)
    use(90)
    expect(result.current.show).toBe(true)
  })
})
