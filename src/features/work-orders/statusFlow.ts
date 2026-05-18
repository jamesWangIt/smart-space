import type { WorkOrderStatus } from '../../shared/types'

const ORDER: WorkOrderStatus[] = ['pending', 'assigned', 'in_progress', 'completed']

const NEXT_LABEL: Record<WorkOrderStatus, string> = {
  pending: '派单',
  assigned: '开始处理',
  in_progress: '标记完成',
  completed: '',
}

export const nextStatus = (current: WorkOrderStatus): WorkOrderStatus | null => {
  const idx = ORDER.indexOf(current)
  if (idx < 0 || idx >= ORDER.length - 1) return null
  return ORDER[idx + 1]
}

export const nextStatusLabel = (current: WorkOrderStatus): string => NEXT_LABEL[current]

export const isTerminal = (status: WorkOrderStatus): boolean => status === 'completed'
