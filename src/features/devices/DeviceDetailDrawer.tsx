import { useQuery } from '@tanstack/react-query'
import { Badge, Button, Descriptions, Drawer, Empty, List, Skeleton, Tag, Typography } from 'antd'
import { getDeviceDetail } from '../../shared/api/endpoints'
import type { Device, Alert } from '../../shared/types'
import { ALERT_LEVEL_MAP, STATUS_MAP, TYPE_MAP } from './constants'

interface Props {
  device: Device | null
  onClose: () => void
  onCreateWorkOrder?: (device: Device) => void
}

const STATUS_BADGE = {
  normal: 'success',
  warning: 'warning',
  fault: 'error',
  offline: 'default',
} as const

export const DeviceDetailDrawer = ({ device, onClose, onCreateWorkOrder }: Props) => {
  const open = !!device
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['device', device?.id],
    queryFn: () => getDeviceDetail(device!.id),
    enabled: open,
  })

  return (
    <Drawer
      title={device ? `${device.name} · ${device.buildingId}-${device.floor}F` : '设备详情'}
      placement="right"
      size={520}
      open={open}
      onClose={onClose}
      extra={
        device && onCreateWorkOrder ? (
          <Button type="primary" onClick={() => onCreateWorkOrder(device)}>
            创建工单
          </Button>
        ) : null
      }
    >
      {isLoading && <Skeleton active />}
      {isError && (
        <Empty description={<a onClick={() => refetch()}>加载失败，点击重试</a>} />
      )}
      {data && (
        <>
          <Descriptions column={1} bordered size="small" style={{ marginBottom: 16 }}>
            <Descriptions.Item label="类型">
              <Tag>{TYPE_MAP[data.type]?.label ?? data.type}</Tag>
            </Descriptions.Item>
            <Descriptions.Item label="状态">
              <Badge
                status={STATUS_BADGE[data.status]}
                text={STATUS_MAP[data.status]?.label ?? data.status}
              />
            </Descriptions.Item>
            <Descriptions.Item label="楼栋/楼层">
              {data.buildingId} · {data.floor}F
            </Descriptions.Item>
            <Descriptions.Item label="最后更新">
              {new Date(data.lastUpdated).toLocaleString('zh-CN')}
            </Descriptions.Item>
          </Descriptions>

          <Typography.Title level={5} style={{ marginBottom: 8 }}>
            最近告警
          </Typography.Title>
          {data.alerts.length === 0 ? (
            <Empty description="暂无告警" image={Empty.PRESENTED_IMAGE_SIMPLE} />
          ) : (
            <List<Alert>
              dataSource={data.alerts}
              size="small"
              renderItem={(a) => (
                <List.Item>
                  <div style={{ display: 'flex', flexDirection: 'column', width: '100%' }}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <span>
                        <Tag color={ALERT_LEVEL_MAP[a.level].color}>
                          {ALERT_LEVEL_MAP[a.level].label}
                        </Tag>
                        {a.message}
                      </span>
                      <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                        {new Date(a.timestamp).toLocaleString('zh-CN')}
                      </Typography.Text>
                    </div>
                    {a.acknowledged && (
                      <Typography.Text type="secondary" style={{ fontSize: 12, marginTop: 4 }}>
                        已确认
                      </Typography.Text>
                    )}
                  </div>
                </List.Item>
              )}
            />
          )}
        </>
      )}
    </Drawer>
  )
}
