import {
  createWorkOrder,
  getAlerts,
  getDevices,
} from '../../shared/api/endpoints'
import type { QueryClient } from '@tanstack/react-query'
import { ApiException } from '../../shared/api/client'

export interface ToolExecutionResult {
  /** Stringified payload to feed back into the LLM. */
  content: string
  /** Short human-readable summary for the UI tool card. */
  summary: string
  /** True when the tool execution failed; LLM still sees the error string. */
  isError: boolean
}

export type ToolHandler = (
  args: Record<string, unknown>,
) => Promise<ToolExecutionResult>

/**
 * Build the tool registry. We pass the QueryClient in so the
 * `create_work_order` tool can invalidate caches after a successful create.
 */
export const buildTools = (queryClient: QueryClient): Record<string, ToolHandler> => ({
  query_devices: async (args) => {
    const devices = await getDevices(args as unknown as Parameters<typeof getDevices>[0])
    return {
      content: JSON.stringify(devices),
      summary: `返回 ${devices.length} 台设备`,
      isError: false,
    }
  },

  query_alerts: async (args) => {
    const alerts = await getAlerts(args as unknown as Parameters<typeof getAlerts>[0])
    return {
      content: JSON.stringify(alerts),
      summary: `返回 ${alerts.length} 条告警`,
      isError: false,
    }
  },

  create_work_order: async (args) => {
    const input = args as unknown as Parameters<typeof createWorkOrder>[0]
    const wo = await createWorkOrder(input)
    queryClient.invalidateQueries({ queryKey: ['work-orders'] })
    return {
      content: JSON.stringify(wo),
      summary: `已创建工单 ${wo.id}`,
      isError: false,
    }
  },
})

export interface ParsedToolCall {
  name: string
  args: Record<string, unknown>
}

/**
 * Parse the `arguments` JSON string of a tool call. Returns `null` on parse
 * failure so the loop can surface a structured error instead of crashing.
 */
export const parseToolArgs = (raw: string): Record<string, unknown> | null => {
  try {
    const parsed = JSON.parse(raw)
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>
    }
    return null
  } catch {
    return null
  }
}

export const formatToolArgs = (raw: string): string => {
  const parsed = parseToolArgs(raw)
  if (!parsed) return raw
  try {
    return JSON.stringify(parsed, null, 2)
  } catch {
    return raw
  }
}

export const describeApiError = (err: unknown): string => {
  if (err instanceof ApiException) return `${err.errorCode}: ${err.message}`
  if (err instanceof Error) return err.message
  return '未知错误'
}
