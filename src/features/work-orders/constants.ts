import type { Priority, WorkOrderStatus } from '../../shared/types'

export const WORK_ORDER_STATUSES: {
  value: WorkOrderStatus
  label: string
  color: string
}[] = [
  { value: 'pending', label: '待派单', color: 'default' },
  { value: 'assigned', label: '已派单', color: 'blue' },
  { value: 'in_progress', label: '处理中', color: 'gold' },
  { value: 'completed', label: '已完成', color: 'green' },
]

export const STATUS_MAP = Object.fromEntries(
  WORK_ORDER_STATUSES.map((s) => [s.value, s]),
) as Record<WorkOrderStatus, (typeof WORK_ORDER_STATUSES)[number]>

export const PRIORITIES: { value: Priority; label: string; color: string }[] = [
  { value: 'high', label: '高', color: 'red' },
  { value: 'medium', label: '中', color: 'orange' },
  { value: 'low', label: '低', color: 'default' },
]

export const PRIORITY_MAP = Object.fromEntries(
  PRIORITIES.map((p) => [p.value, p]),
) as Record<Priority, (typeof PRIORITIES)[number]>
