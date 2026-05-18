import { apiClient } from './client'
import type {
  Building,
  Device,
  DeviceDetail,
  DeviceStatus,
  DeviceType,
  Alert,
  AlertLevel,
  WorkOrder,
  WorkOrderStatus,
  CreateWorkOrderInput,
  ChatMessage,
} from '../types'

export const getBuildings = async (): Promise<Building[]> => {
  const { data } = await apiClient.get<Building[]>('/buildings')
  return data
}

export interface DeviceListQuery {
  buildingId?: string
  status?: DeviceStatus
  type?: DeviceType
}

export const getDevices = async (query: DeviceListQuery = {}): Promise<Device[]> => {
  const { data } = await apiClient.get<Device[]>('/devices', { params: query })
  return data
}

export const getDeviceDetail = async (id: string): Promise<DeviceDetail> => {
  const { data } = await apiClient.get<DeviceDetail>(`/devices/${id}`)
  return data
}

export interface AlertListQuery {
  buildingId?: string
  level?: AlertLevel
  acknowledged?: boolean
}

export const getAlerts = async (query: AlertListQuery = {}): Promise<Alert[]> => {
  const { data } = await apiClient.get<Alert[]>('/alerts', { params: query })
  return data
}

export const ackAlert = async (id: string): Promise<{ id: string; acknowledged: boolean }> => {
  const { data } = await apiClient.post<{ id: string; acknowledged: boolean }>(
    `/alerts/${id}/ack`,
  )
  return data
}

export interface WorkOrderListQuery {
  status?: WorkOrderStatus
}

export const getWorkOrders = async (query: WorkOrderListQuery = {}): Promise<WorkOrder[]> => {
  const { data } = await apiClient.get<WorkOrder[]>('/work-orders', { params: query })
  return data
}

export const createWorkOrder = async (input: CreateWorkOrderInput): Promise<WorkOrder> => {
  const { data } = await apiClient.post<WorkOrder>('/work-orders', input)
  return data
}

export const patchWorkOrder = async (
  id: string,
  patch: { status: WorkOrderStatus },
): Promise<WorkOrder> => {
  const { data } = await apiClient.patch<WorkOrder>(`/work-orders/${id}`, patch)
  return data
}

export const postChat = async (messages: ChatMessage[]): Promise<ChatMessage> => {
  const { data } = await apiClient.post<ChatMessage>('/chat', { messages })
  return data
}
