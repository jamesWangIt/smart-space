import { Badge, Table, Tag } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import type { Device } from '../../shared/types'
import { STATUS_MAP, TYPE_MAP } from './constants'

interface Props {
  data: Device[]
  loading?: boolean
  onRowClick: (device: Device) => void
}

const STATUS_BADGE: Record<Device['status'], 'success' | 'warning' | 'error' | 'default'> = {
  normal: 'success',
  warning: 'warning',
  fault: 'error',
  offline: 'default',
}

export const DeviceTable = ({ data, loading, onRowClick }: Props) => {
  const columns: ColumnsType<Device> = [
    { title: '设备名称', dataIndex: 'name', key: 'name', width: 160 },
    {
      title: '楼层',
      dataIndex: 'floor',
      key: 'floor',
      width: 100,
      render: (floor: number, r) => `${r.buildingId}-${floor < 0 ? `B${-floor}` : `${floor}F`}`,
    },
    {
      title: '类型',
      dataIndex: 'type',
      key: 'type',
      width: 100,
      render: (t: Device['type']) => <Tag>{TYPE_MAP[t]?.label ?? t}</Tag>,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 120,
      render: (s: Device['status']) => (
        <Badge status={STATUS_BADGE[s]} text={STATUS_MAP[s]?.label ?? s} />
      ),
    },
    {
      title: '最后更新',
      dataIndex: 'lastUpdated',
      key: 'lastUpdated',
      render: (ts: string) => new Date(ts).toLocaleString('zh-CN'),
    },
  ]

  return (
    <Table<Device>
      rowKey="id"
      columns={columns}
      dataSource={data}
      loading={loading}
      size="middle"
      pagination={{ pageSize: 10, showSizeChanger: false }}
      onRow={(record) => ({
        onClick: () => onRowClick(record),
        style: { cursor: 'pointer' },
      })}
    />
  )
}
