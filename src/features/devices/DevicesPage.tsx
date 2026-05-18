import { useMemo, useState } from 'react'
import { Alert as AntAlert, Card, Radio, Select, Space, Spin, Tabs } from 'antd'
import { useQuery } from '@tanstack/react-query'
import { useUiStore } from '../../shared/store/uiStore'
import { getDevices } from '../../shared/api/endpoints'
import type { Device, DeviceStatus, DeviceType } from '../../shared/types'
import { DEVICE_STATUSES, DEVICE_TYPES } from './constants'
import { DeviceStats } from './DeviceStats'
import { DeviceTable } from './DeviceTable'
import { DeviceDetailDrawer } from './DeviceDetailDrawer'
import { DeviceAlertPanel } from '../alerts/DeviceAlertPanel'

type StatusFilter = DeviceStatus | 'all'
type TypeFilter = DeviceType | 'all'

export const DevicesPage = () => {
  const buildingId = useUiStore((s) => s.currentBuildingId)
  const openCreateWO = useUiStore((s) => s.openCreateWorkOrder)
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all')
  const [selected, setSelected] = useState<Device | null>(null)
  const [activeTab, setActiveTab] = useState<'devices' | 'alerts'>('devices')

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['devices', buildingId],
    queryFn: () => getDevices({ buildingId: buildingId ?? undefined }),
    enabled: !!buildingId,
  })

  const devices = data ?? []
  const filtered = useMemo(
    () =>
      devices.filter((d) => {
        if (statusFilter !== 'all' && d.status !== statusFilter) return false
        if (typeFilter !== 'all' && d.type !== typeFilter) return false
        return true
      }),
    [devices, statusFilter, typeFilter],
  )

  if (!buildingId) {
    return <AntAlert type="info" title="请在左侧选择楼栋" />
  }

  const devicesView = (
    <>
      {isError && (
        <AntAlert
          type="error"
          title="设备列表加载失败"
          description={<a onClick={() => refetch()}>点击重试</a>}
          style={{ marginBottom: 16 }}
        />
      )}

      {isLoading ? (
        <div style={{ textAlign: 'center', padding: 40 }}>
          <Spin />
        </div>
      ) : (
        <>
          <DeviceStats devices={devices} />

          <div style={{ marginBottom: 16 }}>
            <Radio.Group
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              optionType="button"
              buttonStyle="solid"
            >
              <Radio.Button value="all">全部 ({devices.length})</Radio.Button>
              {DEVICE_STATUSES.map((s) => (
                <Radio.Button key={s.value} value={s.value}>
                  {s.label} ({devices.filter((d) => d.status === s.value).length})
                </Radio.Button>
              ))}
            </Radio.Group>
          </div>

          <DeviceTable data={filtered} onRowClick={setSelected} />
        </>
      )}
    </>
  )

  return (
    <>
      <Card
        title={`设备看板 · ${buildingId}`}
        styles={{ body: { paddingTop: 0 } }}
        extra={
          activeTab === 'devices' ? (
            <Space>
              <span>类型：</span>
              <Select<TypeFilter>
                size="small"
                value={typeFilter}
                onChange={setTypeFilter}
                style={{ width: 120 }}
                options={[
                  { value: 'all', label: '全部' },
                  ...DEVICE_TYPES.map((t) => ({ value: t.value, label: t.label })),
                ]}
              />
            </Space>
          ) : null
        }
      >
        <Tabs
          activeKey={activeTab}
          onChange={(k) => setActiveTab(k as 'devices' | 'alerts')}
          items={[
            { key: 'devices', label: '设备列表', children: devicesView },
            {
              key: 'alerts',
              label: '告警面板',
              children: <DeviceAlertPanel buildingId={buildingId} />,
            },
          ]}
        />
      </Card>

      <DeviceDetailDrawer
        device={selected}
        onClose={() => setSelected(null)}
        onCreateWorkOrder={(d) => {
          setSelected(null)
          openCreateWO({ deviceId: d.id, deviceName: d.name })
        }}
      />
    </>
  )
}
