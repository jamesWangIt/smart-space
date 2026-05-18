import { Spin, Tag, Tooltip, Typography } from 'antd'
import {
  CheckCircleFilled,
  CloseCircleFilled,
  ToolOutlined,
} from '@ant-design/icons'
import type { UiMessage } from './types'
import { formatToolArgs } from './tools'

interface Props {
  message: UiMessage
}

const BUBBLE_BASE = {
  borderRadius: 12,
  padding: '8px 12px',
  fontSize: 14,
  lineHeight: 1.55,
  maxWidth: '85%',
  whiteSpace: 'pre-wrap' as const,
  wordBreak: 'break-word' as const,
}

const UserBubble = ({ text }: { text: string }) => (
  <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 8 }}>
    <div style={{ ...BUBBLE_BASE, background: '#e6f4ff', color: '#003a8c' }}>{text}</div>
  </div>
)

const AssistantBubble = ({ text }: { text: string }) => (
  <div style={{ display: 'flex', justifyContent: 'flex-start', marginBottom: 8 }}>
    <div
      style={{
        ...BUBBLE_BASE,
        background: '#fff',
        border: '1px solid #f0f0f0',
      }}
    >
      {text}
    </div>
  </div>
)

const ToolCard = ({ message }: { message: UiMessage }) => {
  const { toolStatus, toolFunctionName, toolArgsRaw, toolResultSummary, toolError } = message
  const argsText = toolArgsRaw ? formatToolArgs(toolArgsRaw) : ''

  let statusIcon: React.ReactNode = <Spin size="small" />
  let statusText = '执行中…'
  let borderColor = '#1677ff'
  if (toolStatus === 'success') {
    statusIcon = <CheckCircleFilled style={{ color: '#52c41a' }} />
    statusText = toolResultSummary ?? '成功'
    borderColor = '#52c41a'
  } else if (toolStatus === 'error') {
    statusIcon = <CloseCircleFilled style={{ color: '#ff4d4f' }} />
    statusText = toolError ?? '失败'
    borderColor = '#ff4d4f'
  }

  return (
    <div style={{ display: 'flex', marginBottom: 8 }}>
      <div
        style={{
          borderLeft: `3px solid ${borderColor}`,
          background: '#fafafa',
          borderRadius: 6,
          padding: '8px 12px',
          fontSize: 12,
          width: '100%',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
          <ToolOutlined />
          <Typography.Text strong style={{ fontSize: 12 }}>
            {toolFunctionName}
          </Typography.Text>
          <Tag style={{ marginInlineStart: 'auto', marginInlineEnd: 0 }}>
            {toolStatus === 'running' ? '调用中' : toolStatus === 'success' ? '成功' : '失败'}
          </Tag>
        </div>
        {argsText && (
          <Tooltip title={<pre style={{ margin: 0 }}>{argsText}</pre>}>
            <div
              style={{
                color: '#666',
                fontFamily: 'ui-monospace, Consolas, monospace',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                marginBottom: 4,
              }}
            >
              {argsText.replace(/\s+/g, ' ')}
            </div>
          </Tooltip>
        )}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {statusIcon}
          <Typography.Text type={toolStatus === 'error' ? 'danger' : 'secondary'}>
            {statusText}
          </Typography.Text>
        </div>
      </div>
    </div>
  )
}

export const MessageItem = ({ message }: Props) => {
  if (message.role === 'user') {
    return <UserBubble text={message.content ?? ''} />
  }
  if (message.role === 'tool') {
    return <ToolCard message={message} />
  }
  if (message.role === 'assistant') {
    // Skip rendering when the assistant returned only tool_calls — the
    // ToolCards beneath already convey what's happening.
    if ((!message.content || message.content === '') && message.tool_calls?.length) {
      return null
    }
    return <AssistantBubble text={message.content ?? ''} />
  }
  return null
}
