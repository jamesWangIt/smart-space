import { Drawer, Empty } from 'antd'

interface ChatDrawerProps {
  open: boolean
  onClose: () => void
}

export const ChatDrawer = ({ open, onClose }: ChatDrawerProps) => (
  <Drawer title="🤖 AI 助手" placement="right" size={400} open={open} onClose={onClose}>
    <Empty description="Phase 4 待实现" />
  </Drawer>
)
