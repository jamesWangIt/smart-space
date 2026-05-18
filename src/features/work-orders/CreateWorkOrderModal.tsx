import { useEffect } from 'react'
import { App as AntdApp, Form, Input, Modal, Radio, Select, Spin } from 'antd'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createWorkOrder, getDevices } from '../../shared/api/endpoints'
import type { CreateWorkOrderInput, Device, Priority } from '../../shared/types'
import { useUiStore } from '../../shared/store/uiStore'
import { ApiException } from '../../shared/api/client'
import { PRIORITIES } from './constants'

interface FormValues {
  title: string
  description: string
  deviceId: string
  priority: Priority
}

export const CreateWorkOrderModal = () => {
  const open = useUiStore((s) => s.createWorkOrderOpen)
  const prefill = useUiStore((s) => s.createWorkOrderPrefill)
  const close = useUiStore((s) => s.closeCreateWorkOrder)

  const { message } = AntdApp.useApp()
  const queryClient = useQueryClient()

  const [form] = Form.useForm<FormValues>()

  const { data: devices, isLoading: devicesLoading } = useQuery({
    queryKey: ['devices', 'all'],
    queryFn: () => getDevices({}),
    enabled: open,
  })

  const deviceOptions = (() => {
    const base = (devices ?? []).map((d: Device) => ({
      value: d.id,
      label: `${d.name} · ${d.buildingId}-${d.floor}F`,
    }))
    if (
      prefill?.deviceId &&
      prefill.deviceName &&
      !base.some((o) => o.value === prefill.deviceId)
    ) {
      return [{ value: prefill.deviceId, label: prefill.deviceName }, ...base]
    }
    return base
  })()

  const mutation = useMutation({
    mutationFn: (input: CreateWorkOrderInput) => createWorkOrder(input),
    onSuccess: (wo) => {
      message.success(`工单 ${wo.id} 已创建`)
      queryClient.invalidateQueries({ queryKey: ['work-orders'] })
      form.resetFields()
      close()
    },
    onError: (err) => {
      const msg = err instanceof ApiException ? err.message : '创建工单失败'
      message.error(msg)
    },
  })

  useEffect(() => {
    if (open) {
      form.setFieldsValue({
        title: '',
        description: '',
        deviceId: prefill?.deviceId ?? '',
        priority: 'medium',
      })
    }
  }, [open, prefill, form])

  const handleOk = async () => {
    try {
      const values = await form.validateFields()
      mutation.mutate(values)
    } catch {
      // antd surfaces field errors
    }
  }

  return (
    <Modal
      title="创建工单"
      open={open}
      onCancel={() => {
        form.resetFields()
        close()
      }}
      onOk={handleOk}
      confirmLoading={mutation.isPending}
      okText="提交"
      cancelText="取消"
      destroyOnHidden
    >
      <Form<FormValues> form={form} layout="vertical" preserve={false}>
        <Form.Item
          label="标题"
          name="title"
          rules={[{ required: true, message: '请输入工单标题' }]}
        >
          <Input maxLength={60} placeholder="简要描述故障" />
        </Form.Item>
        <Form.Item
          label="描述"
          name="description"
          rules={[{ required: true, message: '请填写故障描述' }]}
        >
          <Input.TextArea rows={3} maxLength={500} placeholder="详细说明现象、定位、影响范围" />
        </Form.Item>
        <Form.Item
          label="关联设备"
          name="deviceId"
          rules={[{ required: true, message: '请选择关联设备' }]}
        >
          <Select<string>
            showSearch
            placeholder="选择设备"
            optionFilterProp="label"
            loading={devicesLoading}
            notFoundContent={devicesLoading ? <Spin size="small" /> : '无设备'}
            options={deviceOptions}
          />
        </Form.Item>
        <Form.Item
          label="优先级"
          name="priority"
          rules={[{ required: true, message: '请选择优先级' }]}
        >
          <Radio.Group
            optionType="button"
            buttonStyle="solid"
            options={PRIORITIES.map((p) => ({ value: p.value, label: p.label }))}
          />
        </Form.Item>
      </Form>
    </Modal>
  )
}
