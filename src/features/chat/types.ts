import type { ChatMessage, ChatRole, ToolCall } from '../../shared/types'

export type ToolUiStatus = 'running' | 'success' | 'error'

export interface UiMessage {
  /** Stable local id for React keys + tool-result correlation. */
  id: string
  role: ChatRole
  content: string | null
  tool_calls?: ToolCall[]
  tool_call_id?: string
  /** UI-only fields, stripped before sending to the API. */
  toolStatus?: ToolUiStatus
  toolError?: string
  toolResultSummary?: string
  toolFunctionName?: string
  toolArgsRaw?: string
}

export const toApiMessages = (uiMessages: UiMessage[]): ChatMessage[] =>
  uiMessages.map((m) => {
    const apiMsg: ChatMessage = {
      role: m.role,
      content: m.content,
    }
    if (m.tool_calls) apiMsg.tool_calls = m.tool_calls
    if (m.tool_call_id) apiMsg.tool_call_id = m.tool_call_id
    return apiMsg
  })
