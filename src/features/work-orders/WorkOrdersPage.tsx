import { useState } from 'react'
import { Alert, Button, Card, Select, Space, Spin } from 'antd'
import { PlusOutlined } from '@ant-design/icons'
import { useQuery } from '@tanstack/react-query'
import { getWorkOrders } from '../../shared/api/endpoints'
import type { WorkOrderStatus } from '../../shared/types'
import { useUiStore } from '../../shared/store/uiStore'
import { WORK_ORDER_STATUSES } from './constants'
import { WorkOrderTable } from './WorkOrderTable'
import { WorkOrderDetailDrawer } from './WorkOrderDetailDrawer'

type StatusFilter = WorkOrderStatus | 'all'

export const WorkOrdersPage = () => {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const openCreate = useUiStore((s) => s.openCreateWorkOrder)

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['work-orders', statusFilter],
    queryFn: () =>
      getWorkOrders(statusFilter === 'all' ? {} : { status: statusFilter }),
  })

  const list = data ?? []
  const selected = selectedId ? (list.find((w) => w.id === selectedId) ?? null) : null

  return (
    <>
      <Card
        title="工单管理"
        extra={
          <Space>
            <Select<StatusFilter>
              size="small"
              value={statusFilter}
              onChange={setStatusFilter}
              style={{ width: 140 }}
              options={[
                { value: 'all', label: '全部状态' },
                ...WORK_ORDER_STATUSES.map((s) => ({ value: s.value, label: s.label })),
              ]}
            />
            <Button type="primary" icon={<PlusOutlined />} onClick={() => openCreate()}>
              创建工单
            </Button>
          </Space>
        }
      >
        {isError && (
          <Alert
            type="error"
            title="工单列表加载失败"
            description={<a onClick={() => refetch()}>点击重试</a>}
            style={{ marginBottom: 16 }}
          />
        )}
        {isLoading ? (
          <div style={{ textAlign: 'center', padding: 40 }}>
            <Spin />
          </div>
        ) : (
          <WorkOrderTable data={list} onRowClick={(wo) => setSelectedId(wo.id)} />
        )}
      </Card>

      <WorkOrderDetailDrawer workOrder={selected} onClose={() => setSelectedId(null)} />
    </>
  )
}
