import { useEffect, useRef } from 'react'
import { Alert, Button, Drawer, Space, Typography } from 'antd'
import { ClearOutlined, ReloadOutlined } from '@ant-design/icons'
import { MessageItem } from './MessageItem'
import { ChatInput } from './ChatInput'
import { useToolLoop } from './useToolLoop'

interface ChatDrawerProps {
  open: boolean
  onClose: () => void
}

const GREETING =
  '你好！我可以帮你：\n· 查询设备状态（query_devices）\n· 查看告警信息（query_alerts）\n· 创建维修工单（create_work_order）\n\n试试问："B3 栋有哪些故障设备？"'

export const ChatDrawer = ({ open, onClose }: ChatDrawerProps) => {
  const { messages, send, isLoading, error, retry, clear } = useToolLoop({ greeting: GREETING })
  const listRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const el = listRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [messages, isLoading, error])

  return (
    <Drawer
      title="🤖 AI 助手"
      placement="right"
      size={420}
      open={open}
      onClose={onClose}
      extra={
        <Button
          size="small"
          icon={<ClearOutlined />}
          onClick={clear}
          disabled={isLoading || messages.length <= 1}
        >
          清空
        </Button>
      }
      styles={{ body: { display: 'flex', flexDirection: 'column', padding: 0 } }}
    >
      <div
        ref={listRef}
        style={{ flex: 1, overflowY: 'auto', padding: '16px 16px 8px', background: '#f5f5f5' }}
      >
        {messages.map((m) => (
          <MessageItem key={m.id} message={m} />
        ))}
        {isLoading && (
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            正在思考…
          </Typography.Text>
        )}
        {error && (
          <Alert
            type="error"
            showIcon
            style={{ marginTop: 8 }}
            title="对话请求失败"
            description={
              <Space direction="vertical" size={4}>
                <span>{error}</span>
                <Button size="small" icon={<ReloadOutlined />} onClick={retry}>
                  重试
                </Button>
              </Space>
            }
          />
        )}
      </div>
      <div style={{ padding: 12, borderTop: '1px solid #f0f0f0', background: '#fff' }}>
        <ChatInput onSend={send} disabled={isLoading} />
      </div>
    </Drawer>
  )
}
