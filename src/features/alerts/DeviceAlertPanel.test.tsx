import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { DeviceAlertPanel } from './DeviceAlertPanel'

const sampleAlert = (id: string, ack = false) => ({
  id,
  deviceId: `dev_${id}`,
  deviceName: `设备 ${id}`,
  level: 'warning' as const,
  message: `测试告警 ${id}`,
  timestamp: '2026-04-15T14:30:00Z',
  acknowledged: ack,
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  cleanup()
})

const mockFetch = (responder: (url: string) => unknown) => {
  const calls: string[] = []
  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    const url = typeof input === 'string' ? input : input.toString()
    calls.push(url)
    return {
      ok: true,
      status: 200,
      json: async () => responder(url),
    } as Response
  })
  vi.stubGlobal('fetch', fetchMock)
  return { fetchMock, calls }
}

/** Flush microtasks so any awaited promises resolve before we assert. */
const flush = () => act(() => Promise.resolve())

describe('DeviceAlertPanel — bug regression suite', () => {
  it('[Bug #1] re-fetches when buildingId prop changes', async () => {
    const { calls } = mockFetch((url) => {
      if (url.includes('B1')) return [sampleAlert('a1')]
      if (url.includes('B2')) return [sampleAlert('a2')]
      return []
    })

    const { rerender } = render(<DeviceAlertPanel buildingId="B1" />)
    await flush()
    await flush()
    expect(screen.getByText('设备 a1')).toBeInTheDocument()

    rerender(<DeviceAlertPanel buildingId="B2" />)
    await flush()
    await flush()
    expect(screen.getByText('设备 a2')).toBeInTheDocument()

    expect(calls.some((u) => u.includes('buildingId=B1'))).toBe(true)
    expect(calls.some((u) => u.includes('buildingId=B2'))).toBe(true)
  })

  it('[Bug #2] clears the autoRefresh interval on unmount (no leaked timers)', async () => {
    mockFetch(() => [sampleAlert('a1')])
    vi.useFakeTimers()

    const { unmount } = render(<DeviceAlertPanel buildingId="B1" />)
    // Initial fetch microtask
    await act(async () => {
      await Promise.resolve()
    })

    expect(vi.getTimerCount()).toBeGreaterThan(0)

    unmount()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('[Bug #2] clears the autoRefresh interval when autoRefresh is toggled off', async () => {
    mockFetch(() => [sampleAlert('a1')])
    vi.useFakeTimers()

    render(<DeviceAlertPanel buildingId="B1" />)
    await act(async () => {
      await Promise.resolve()
    })
    expect(vi.getTimerCount()).toBeGreaterThan(0)

    const checkbox = screen.getByLabelText('自动刷新') as HTMLInputElement
    await act(async () => {
      fireEvent.click(checkbox)
    })

    expect(vi.getTimerCount()).toBe(0)
  })

  it('[Bug #3] acknowledging an alert updates the UI (the 确认 button disappears for that row)', async () => {
    mockFetch((url) => {
      if (url.endsWith('/ack')) return { id: 'a1', acknowledged: true }
      return [sampleAlert('a1'), sampleAlert('a2')]
    })

    render(<DeviceAlertPanel buildingId="B1" />)
    await flush()
    await flush()

    expect(screen.getAllByText('确认')).toHaveLength(2)

    const firstAckBtn = screen.getAllByText('确认')[0]
    await act(async () => {
      fireEvent.click(firstAckBtn)
      // Let the PATCH promise + state update settle.
      await Promise.resolve()
      await Promise.resolve()
    })

    expect(screen.getAllByText('确认')).toHaveLength(1)
  })
})
