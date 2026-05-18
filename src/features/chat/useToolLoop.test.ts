import { describe, expect, it, vi } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { createElement } from 'react'
import { useToolLoop } from './useToolLoop'
import type { ToolHandler } from './tools'
import type { ChatMessage } from '../../shared/types'

const wrapper = ({ children }: { children: ReactNode }) => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return createElement(QueryClientProvider, { client: qc }, children)
}

const tick = () => new Promise<void>((resolve) => setTimeout(resolve, 0))

describe('useToolLoop', () => {
  it('handles the happy path: user -> tool_call -> tool result -> final text', async () => {
    const chatFn = vi
      .fn<(messages: ChatMessage[]) => Promise<ChatMessage>>()
      .mockResolvedValueOnce({
        role: 'assistant',
        content: null,
        tool_calls: [
          {
            id: 'call_1',
            type: 'function',
            function: { name: 'query_devices', arguments: '{"buildingId":"B1"}' },
          },
        ],
      })
      .mockResolvedValueOnce({
        role: 'assistant',
        content: 'B1 栋有 5 台设备。',
      })

    const tools: Record<string, ToolHandler> = {
      query_devices: vi.fn(async (args) => ({
        content: JSON.stringify({ args }),
        summary: '返回 5 台设备',
        isError: false,
      })),
    }

    const { result } = renderHook(() => useToolLoop({ chatFn, toolsOverride: tools }), {
      wrapper,
    })

    await act(async () => {
      await result.current.send('B1 设备')
    })

    const roles = result.current.messages.map((m) => m.role)
    expect(roles).toEqual(['user', 'assistant', 'tool', 'assistant'])

    // First assistant message carried the tool call (no text).
    expect(result.current.messages[1].tool_calls?.[0].function.name).toBe('query_devices')
    expect(result.current.messages[1].content).toBeNull()

    // Tool message has the success status + summary the UI will show.
    const toolMsg = result.current.messages[2]
    expect(toolMsg.toolStatus).toBe('success')
    expect(toolMsg.toolResultSummary).toBe('返回 5 台设备')

    // Final assistant text.
    expect(result.current.messages[3].content).toBe('B1 栋有 5 台设备。')

    // chatFn called twice: initial + after tool result.
    expect(chatFn).toHaveBeenCalledTimes(2)
    // The second chat call should include both the assistant tool_calls msg
    // and the tool result msg.
    const secondCallMessages = chatFn.mock.calls[1][0]
    expect(secondCallMessages.find((m) => m.role === 'tool')).toBeTruthy()
    expect(secondCallMessages.find((m) => m.role === 'tool')?.tool_call_id).toBe('call_1')
  })

  it('captures tool execution errors and still feeds an error string back to the LLM', async () => {
    const chatFn = vi
      .fn<(messages: ChatMessage[]) => Promise<ChatMessage>>()
      .mockResolvedValueOnce({
        role: 'assistant',
        content: null,
        tool_calls: [
          {
            id: 'call_err',
            type: 'function',
            function: { name: 'query_devices', arguments: '{"buildingId":"BX"}' },
          },
        ],
      })
      .mockResolvedValueOnce({ role: 'assistant', content: '抱歉，查询失败。' })

    const tools: Record<string, ToolHandler> = {
      query_devices: vi.fn(async () => {
        throw new Error('network down')
      }),
    }

    const { result } = renderHook(() => useToolLoop({ chatFn, toolsOverride: tools }), {
      wrapper,
    })

    await act(async () => {
      await result.current.send('查 BX 楼')
    })

    const toolMsg = result.current.messages.find((m) => m.role === 'tool')
    expect(toolMsg?.toolStatus).toBe('error')
    expect(toolMsg?.content).toContain('network down')

    // The loop still terminates with the apology text.
    expect(result.current.messages[result.current.messages.length - 1].content).toBe(
      '抱歉，查询失败。',
    )
    // Top-level error is NOT set — the loop handled the tool failure internally.
    expect(result.current.error).toBeNull()
  })

  it('surfaces a chat-level error and exposes retry()', async () => {
    const chatFn = vi
      .fn<(messages: ChatMessage[]) => Promise<ChatMessage>>()
      .mockRejectedValueOnce(new Error('500 chat down'))
      .mockResolvedValueOnce({ role: 'assistant', content: '恢复了！' })

    const { result } = renderHook(() => useToolLoop({ chatFn, toolsOverride: {} }), {
      wrapper,
    })

    await act(async () => {
      await result.current.send('hi')
    })

    expect(result.current.error).toContain('500 chat down')
    expect(result.current.isLoading).toBe(false)

    await act(async () => {
      await result.current.retry()
      await tick()
    })

    expect(result.current.error).toBeNull()
    expect(result.current.messages[result.current.messages.length - 1].content).toBe('恢复了！')
  })
})
