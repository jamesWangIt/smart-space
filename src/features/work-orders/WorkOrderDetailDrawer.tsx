import {
  App as AntdApp,
  Button,
  Descriptions,
  Drawer,
  Steps,
  Tag,
  Typography,
} from 'antd'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { patchWorkOrder } from '../../shared/api/endpoints'
import type { WorkOrder } from '../../shared/types'
import { ApiException } from '../../shared/api/client'
import { PRIORITY_MAP, STATUS_MAP, WORK_ORDER_STATUSES } from './constants'
import { isTerminal, nextStatus, nextStatusLabel } from './statusFlow'

interface Props {
  workOrder: WorkOrder | null
  onClose: () => void
}

export const WorkOrderDetailDrawer = ({ workOrder, onClose }: Props) => {
  const { message } = AntdApp.useApp()
  const queryClient = useQueryClient()
  const open = !!workOrder

  const mutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: WorkOrder['status'] }) =>
      patchWorkOrder(id, { status }),
    onSuccess: (updated) => {
      message.success(`工单已推进至「${STATUS_MAP[updated.status]?.label}」`)
      queryClient.invalidateQueries({ queryKey: ['work-orders'] })
    },
    onError: (err) => {
      const msg = err instanceof ApiException ? err.message : '状态推进失败'
      message.error(msg)
    },
  })

  const advance = () => {
    if (!workOrder) return
    const next = nextStatus(workOrder.status)
    if (!next) return
    mutation.mutate({ id: workOrder.id, status: next })
  }

  const currentIdx = workOrder
    ? WORK_ORDER_STATUSES.findIndex((s) => s.value === workOrder.status)
    : 0

  return (
    <Drawer
      title={workOrder ? `${workOrder.id} · ${workOrder.title}` : '工单详情'}
      placement="right"
      size={560}
      open={open}
      onClose={onClose}
      extra={
        workOrder && !isTerminal(workOrder.status) ? (
          <Button type="primary" loading={mutation.isPending} onClick={advance}>
            推进 → {nextStatusLabel(workOrder.status)}
          </Button>
        ) : null
      }
    >
      {workOrder && (
        <>
          <Descriptions column={1} bordered size="small" style={{ marginBottom: 16 }}>
            <Descriptions.Item label="状态">
              <Tag color={STATUS_MAP[workOrder.status]?.color}>
                {STATUS_MAP[workOrder.status]?.label}
              </Tag>
            </Descriptions.Item>
            <Descriptions.Item label="优先级">
              <Tag color={PRIORITY_MAP[workOrder.priority]?.color}>
                {PRIORITY_MAP[workOrder.priority]?.label}
              </Tag>
            </Descriptions.Item>
            <Descriptions.Item label="关联设备">{workOrder.deviceName}</Descriptions.Item>
            <Descriptions.Item label="创建时间">
              {new Date(workOrder.createdAt).toLocaleString('zh-CN')}
            </Descriptions.Item>
            <Descriptions.Item label="最后更新">
              {new Date(workOrder.updatedAt).toLocaleString('zh-CN')}
            </Descriptions.Item>
          </Descriptions>

          <Typography.Title level={5} style={{ marginBottom: 8 }}>
            描述
          </Typography.Title>
          <Typography.Paragraph style={{ whiteSpace: 'pre-wrap', marginBottom: 24 }}>
            {workOrder.description || '（无描述）'}
          </Typography.Paragraph>

          <Typography.Title level={5} style={{ marginBottom: 12 }}>
            状态流转
          </Typography.Title>
          <Steps
            size="small"
            current={currentIdx}
            items={WORK_ORDER_STATUSES.map((s) => ({ title: s.label }))}
          />
        </>
      )}
    </Drawer>
  )
}
