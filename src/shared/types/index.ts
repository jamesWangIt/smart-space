export type DeviceStatus = 'normal' | 'warning' | 'fault' | 'offline'
export type DeviceType = 'elevator' | 'hvac' | 'pump' | 'lighting' | 'fire_pressure'
export type AlertLevel = 'critical' | 'warning' | 'info'
export type WorkOrderStatus = 'pending' | 'assigned' | 'in_progress' | 'completed'
export type Priority = 'high' | 'medium' | 'low'

export interface Building {
  id: string
  name: string
  floors: number
  deviceCount: number
}

export interface Device {
  id: string
  name: string
  type: DeviceType
  typeName: string
  buildingId: string
  floor: number
  status: DeviceStatus
  lastUpdated: string
}

export interface Alert {
  id: string
  deviceId: string
  deviceName: string
  level: AlertLevel
  message: string
  timestamp: string
  acknowledged: boolean
}

export interface DeviceDetail extends Device {
  alerts: Alert[]
}

export interface WorkOrder {
  id: string
  title: string
  description: string
  deviceId: string
  deviceName: string
  status: WorkOrderStatus
  priority: Priority
  createdAt: string
  updatedAt: string
}

export interface CreateWorkOrderInput {
  title: string
  description: string
  deviceId: string
  priority: Priority
}

export type ChatRole = 'user' | 'assistant' | 'tool' | 'system'

export interface ToolCall {
  id: string
  type: 'function'
  function: {
    name: string
    arguments: string
  }
}

export interface ChatMessage {
  role: ChatRole
  content: string | null
  tool_calls?: ToolCall[]
  tool_call_id?: string
}

export interface ApiError {
  status: number
  error: string
  message: string
}
