import { useMemo } from 'react'
import { Card, Col, Row, Statistic, Tag } from 'antd'
import type { Device, DeviceStatus, DeviceType } from '../../shared/types'
import { DEVICE_STATUSES, DEVICE_TYPES } from './constants'

interface Props {
  devices: Device[]
}

export const DeviceStats = ({ devices }: Props) => {
  const typeCounts = useMemo(() => {
    const counts: Record<string, number> = {}
    for (const d of devices) counts[d.type] = (counts[d.type] ?? 0) + 1
    return counts
  }, [devices])

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = {}
    for (const d of devices) counts[d.status] = (counts[d.status] ?? 0) + 1
    return counts
  }, [devices])

  return (
    <div style={{ marginBottom: 16 }}>
      <Row gutter={[12, 12]} style={{ marginBottom: 12 }}>
        {DEVICE_TYPES.map((t) => (
          <Col key={t.value} flex="1 1 0">
            <Card size="small">
              <Statistic title={t.label} value={typeCounts[t.value as DeviceType] ?? 0} suffix="台" />
            </Card>
          </Col>
        ))}
      </Row>
      <Row gutter={[12, 12]}>
        {DEVICE_STATUSES.map((s) => (
          <Col key={s.value} flex="1 1 0">
            <Card size="small">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Tag color={s.color} style={{ marginRight: 0 }}>
                  {s.label}
                </Tag>
                <span style={{ fontSize: 20, fontWeight: 600 }}>
                  {statusCounts[s.value as DeviceStatus] ?? 0}
                </span>
              </div>
            </Card>
          </Col>
        ))}
      </Row>
    </div>
  )
}
