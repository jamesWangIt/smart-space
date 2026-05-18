import { useCallback, useMemo, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { postChat } from '../../shared/api/endpoints'
import type { ChatMessage } from '../../shared/types'
import {
  buildTools,
  describeApiError,
  parseToolArgs,
  type ToolHandler,
} from './tools'
import { toApiMessages, type UiMessage } from './types'

const MAX_TOOL_LOOP_DEPTH = 5

let idCounter = 0
const nextId = () => `m_${++idCounter}_${Date.now().toString(36)}`

export interface UseToolLoopOptions {
  /** Initial system/greeting message shown before any user input. */
  greeting?: string
  /** Override the chat endpoint (for tests). */
  chatFn?: (messages: ChatMessage[]) => Promise<ChatMessage>
  /** Override the tool registry (for tests). */
  toolsOverride?: Record<string, ToolHandler>
}

export interface UseToolLoopResult {
  messages: UiMessage[]
  send: (text: string) => Promise<void>
  isLoading: boolean
  /** Top-level error (chat API failure, not a tool failure). */
  error: string | null
  retry: () => Promise<void>
  clear: () => void
}

/**
 * Runs the OpenAI-style chat <-> tool-calls loop on the client.
 *
 * - User text is appended, then `chatFn(messages)` is called.
 * - If the assistant returns `tool_calls`, each is executed against the
 *   tool registry; one `tool` message is appended per call with the result;
 *   then the loop re-enters `chatFn` until the assistant returns plain text
 *   (or until MAX_TOOL_LOOP_DEPTH is reached).
 * - Tool failures (parse error, REST error) are converted to error strings
 *   and still fed back to the LLM so it can apologise gracefully.
 * - Chat-level failures (network etc.) are surfaced via `error` + `retry`.
 */
export const useToolLoop = (opts: UseToolLoopOptions = {}): UseToolLoopResult => {
  const queryClient = useQueryClient()
  const tools = useMemo(
    () => opts.toolsOverride ?? buildTools(queryClient),
    [opts.toolsOverride, queryClient],
  )
  const chat = opts.chatFn ?? postChat

  const [messages, setMessages] = useState<UiMessage[]>(() =>
    opts.greeting
      ? [{ id: nextId(), role: 'assistant', content: opts.greeting }]
      : [],
  )
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Keep latest messages in a ref so the loop sees the freshest state when
  // multiple setMessages calls happen in quick succession.
  const messagesRef = useRef(messages)
  messagesRef.current = messages

  const appendMessage = useCallback((msg: UiMessage) => {
    messagesRef.current = [...messagesRef.current, msg]
    setMessages(messagesRef.current)
  }, [])

  const patchMessage = useCallback((id: string, patch: Partial<UiMessage>) => {
    messagesRef.current = messagesRef.current.map((m) =>
      m.id === id ? { ...m, ...patch } : m,
    )
    setMessages(messagesRef.current)
  }, [])

  const executeTool = useCallback(
    async (
      handler: ToolHandler | undefined,
      name: string,
      argsRaw: string,
    ): Promise<{ content: string; summary: string; isError: boolean }> => {
      if (!handler) {
        return {
          content: `Error: tool "${name}" is not implemented`,
          summary: `未知工具：${name}`,
          isError: true,
        }
      }
      const parsed = parseToolArgs(argsRaw)
      if (!parsed) {
        return {
          content: `Error: failed to parse arguments JSON: ${argsRaw}`,
          summary: '参数 JSON 解析失败',
          isError: true,
        }
      }
      try {
        return await handler(parsed)
      } catch (err) {
        const msg = describeApiError(err)
        return {
          content: `Error: ${msg}`,
          summary: msg,
          isError: true,
        }
      }
    },
    [],
  )

  const runLoop = useCallback(async (): Promise<void> => {
    for (let depth = 0; depth < MAX_TOOL_LOOP_DEPTH; depth++) {
      const apiMessages = toApiMessages(messagesRef.current)
      const reply = await chat(apiMessages)

      const assistantMsg: UiMessage = {
        id: nextId(),
        role: 'assistant',
        content: reply.content,
        tool_calls: reply.tool_calls,
      }
      appendMessage(assistantMsg)

      if (!reply.tool_calls || reply.tool_calls.length === 0) {
        return
      }

      // Append a placeholder tool message per call, then execute in parallel.
      const placeholders = reply.tool_calls.map((tc) => {
        const placeholder: UiMessage = {
          id: nextId(),
          role: 'tool',
          tool_call_id: tc.id,
          content: '',
          toolStatus: 'running',
          toolFunctionName: tc.function.name,
          toolArgsRaw: tc.function.arguments,
        }
        appendMessage(placeholder)
        return { tc, placeholderId: placeholder.id }
      })

      await Promise.all(
        placeholders.map(async ({ tc, placeholderId }) => {
          const result = await executeTool(
            tools[tc.function.name],
            tc.function.name,
            tc.function.arguments,
          )
          patchMessage(placeholderId, {
            content: result.content,
            toolStatus: result.isError ? 'error' : 'success',
            toolResultSummary: result.summary,
            toolError: result.isError ? result.summary : undefined,
          })
        }),
      )
      // Continue loop: feed tool results back to assistant.
    }
    // Hit max depth without a plain-text reply.
    appendMessage({
      id: nextId(),
      role: 'assistant',
      content: '（已达到工具调用最大深度，未能给出最终回答）',
    })
  }, [appendMessage, chat, executeTool, patchMessage, tools])

  const send = useCallback(
    async (text: string) => {
      const trimmed = text.trim()
      if (!trimmed || isLoading) return
      setError(null)
      appendMessage({ id: nextId(), role: 'user', content: trimmed })
      setIsLoading(true)
      try {
        await runLoop()
      } catch (err) {
        setError(describeApiError(err))
      } finally {
        setIsLoading(false)
      }
    },
    [appendMessage, isLoading, runLoop],
  )

  const retry = useCallback(async () => {
    if (isLoading) return
    setError(null)
    setIsLoading(true)
    try {
      await runLoop()
    } catch (err) {
      setError(describeApiError(err))
    } finally {
      setIsLoading(false)
    }
  }, [isLoading, runLoop])

  const clear = useCallback(() => {
    messagesRef.current = opts.greeting
      ? [{ id: nextId(), role: 'assistant', content: opts.greeting }]
      : []
    setMessages(messagesRef.current)
    setError(null)
  }, [opts.greeting])

  return { messages, send, isLoading, error, retry, clear }
}
