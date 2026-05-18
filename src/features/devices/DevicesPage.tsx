import { Card, Empty } from 'antd'
import { useUiStore } from '../../shared/store/uiStore'

export const DevicesPage = () => {
  const buildingId = useUiStore((s) => s.currentBuildingId)
  return (
    <Card title={`设备看板 ${buildingId ? `· ${buildingId}` : ''}`}>
      <Empty description="Phase 2 待实现" />
    </Card>
  )
}
