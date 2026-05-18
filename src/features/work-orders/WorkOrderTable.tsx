import { Table, Tag } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import type { WorkOrder } from '../../shared/types'
import { PRIORITY_MAP, STATUS_MAP } from './constants'

interface Props {
  data: WorkOrder[]
  loading?: boolean
  onRowClick: (wo: WorkOrder) => void
}

export const WorkOrderTable = ({ data, loading, onRowClick }: Props) => {
  const columns: ColumnsType<WorkOrder> = [
    { title: '编号', dataIndex: 'id', key: 'id', width: 110 },
    { title: '标题', dataIndex: 'title', key: 'title' },
    {
      title: '关联设备',
      dataIndex: 'deviceName',
      key: 'deviceName',
      width: 140,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 110,
      render: (s: WorkOrder['status']) => (
        <Tag color={STATUS_MAP[s]?.color}>{STATUS_MAP[s]?.label ?? s}</Tag>
      ),
    },
    {
      title: '优先级',
      dataIndex: 'priority',
      key: 'priority',
      width: 90,
      render: (p: WorkOrder['priority']) => (
        <Tag color={PRIORITY_MAP[p]?.color}>{PRIORITY_MAP[p]?.label ?? p}</Tag>
      ),
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 170,
      render: (ts: string) => new Date(ts).toLocaleString('zh-CN'),
    },
  ]

  return (
    <Table<WorkOrder>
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
