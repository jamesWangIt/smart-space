import { describe, expect, it } from 'vitest'
import type { WorkOrderStatus } from '../../shared/types'
import { isTerminal, nextStatus, nextStatusLabel } from './statusFlow'

describe('nextStatus', () => {
  it('advances pending -> assigned -> in_progress -> completed', () => {
    expect(nextStatus('pending')).toBe('assigned')
    expect(nextStatus('assigned')).toBe('in_progress')
    expect(nextStatus('in_progress')).toBe('completed')
  })

  it('returns null at the terminal state', () => {
    expect(nextStatus('completed')).toBeNull()
  })

  it('returns null for an unknown status (defensive)', () => {
    expect(nextStatus('garbage' as WorkOrderStatus)).toBeNull()
  })
})

describe('isTerminal', () => {
  it('only completed is terminal', () => {
    expect(isTerminal('completed')).toBe(true)
    expect(isTerminal('pending')).toBe(false)
    expect(isTerminal('assigned')).toBe(false)
    expect(isTerminal('in_progress')).toBe(false)
  })
})

describe('nextStatusLabel', () => {
  it('gives the user-facing label for the upcoming transition', () => {
    expect(nextStatusLabel('pending')).toBe('派单')
    expect(nextStatusLabel('assigned')).toBe('开始处理')
    expect(nextStatusLabel('in_progress')).toBe('标记完成')
    expect(nextStatusLabel('completed')).toBe('')
  })
})
