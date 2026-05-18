import type { DeviceStatus, DeviceType, AlertLevel } from '../../shared/types'

export const DEVICE_TYPES: { value: DeviceType; label: string }[] = [
  { value: 'elevator', label: '电梯' },
  { value: 'hvac', label: '空调' },
  { value: 'pump', label: '水泵' },
  { value: 'lighting', label: '照明' },
  { value: 'fire_pressure', label: '消防' },
]

export const DEVICE_STATUSES: { value: DeviceStatus; label: string; color: string }[] = [
  { value: 'normal', label: '正常', color: '#52c41a' },
  { value: 'warning', label: '告警', color: '#faad14' },
  { value: 'fault', label: '故障', color: '#ff4d4f' },
  { value: 'offline', label: '离线', color: '#bfbfbf' },
]

export const STATUS_MAP = Object.fromEntries(
  DEVICE_STATUSES.map((s) => [s.value, s]),
) as Record<DeviceStatus, (typeof DEVICE_STATUSES)[number]>

export const TYPE_MAP = Object.fromEntries(DEVICE_TYPES.map((t) => [t.value, t])) as Record<
  DeviceType,
  (typeof DEVICE_TYPES)[number]
>

export const ALERT_LEVEL_MAP: Record<AlertLevel, { label: string; color: string }> = {
  critical: { label: '严重', color: '#ff4d4f' },
  warning: { label: '警告', color: '#faad14' },
  info: { label: '信息', color: '#1890ff' },
}
