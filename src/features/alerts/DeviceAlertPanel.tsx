/**
 * DeviceAlertPanel.tsx — 设备告警面板
 *
 * 基于 attachments/buggy-component.tsx 修复后的版本，固定了 3 个 bug：
 * 1. fetchAlerts 的 useCallback 缺 buildingId 依赖 → 切换楼栋后列表不刷新
 * 2. 自动刷新 useEffect 内 setInterval 没有 cleanup → timer 泄漏
 * 3. handleAcknowledge 直接 mutate 数组元素并传入同引用 → 不触发重渲
 *
 * 详细分析见 docs/bug-fixes.md。
 */

import React, { useState, useEffect, useCallback } from 'react'

// ============ Types ============

interface Alert {
  id: string
  deviceId: string
  deviceName: string
  level: 'critical' | 'warning' | 'info'
  message: string
  timestamp: string
  acknowledged: boolean
}

interface DeviceAlertPanelProps {
  buildingId: string
  onAlertClick?: (alert: Alert) => void
}

// ============ Styles ============

const LEVEL_COLORS: Record<Alert['level'], string> = {
  critical: '#ff4d4f',
  warning: '#faad14',
  info: '#1890ff',
}

// ============ Component ============

export const DeviceAlertPanel: React.FC<DeviceAlertPanelProps> = ({
  buildingId,
  onAlertClick,
}) => {
  const [alerts, setAlerts] = useState<Alert[]>([])
  const [filter, setFilter] = useState<string>('all')
  const [loading, setLoading] = useState(false)
  const [autoRefresh, setAutoRefresh] = useState(true)

  // [FIX #1] deps 包含 buildingId，否则闭包锁死旧楼栋；同时下游
  // useEffect([fetchAlerts]) 才能因 buildingId 变化重新触发拉取。
  const fetchAlerts = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch(`/api/alerts?buildingId=${buildingId}`)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data: Alert[] = await res.json()
      setAlerts(data)
    } catch (err) {
      console.error('Failed to fetch alerts:', err)
    } finally {
      setLoading(false)
    }
  }, [buildingId])

  // 初始加载 + buildingId 变化时重新加载
  useEffect(() => {
    fetchAlerts()
  }, [fetchAlerts])

  // [FIX #2] return cleanup 清理定时器；deps 加入 fetchAlerts 避免闭包过期。
  useEffect(() => {
    if (!autoRefresh) return
    const timer = setInterval(fetchAlerts, 5000)
    return () => clearInterval(timer)
  }, [autoRefresh, fetchAlerts])

  // 确认告警
  const handleAcknowledge = async (alertId: string) => {
    try {
      const res = await fetch(`/api/alerts/${alertId}/ack`, { method: 'POST' })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)

      // [FIX #3] 用 functional updater + map 产生新数组、新元素，
      // 避免 mutate + 传同引用导致 React Object.is 跳过重渲。
      setAlerts((prev) =>
        prev.map((a) => (a.id === alertId ? { ...a, acknowledged: true } : a)),
      )
    } catch (err) {
      console.error('Failed to acknowledge alert:', err)
    }
  }

  // 按筛选条件过滤
  const filteredAlerts = alerts.filter((a) => {
    if (filter === 'all') return true
    if (filter === 'unacknowledged') return !a.acknowledged
    return a.level === filter
  })

  return (
    <div style={{ border: '1px solid #e8e8e8', borderRadius: 8, padding: 16 }}>
      {/* 标题栏 */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 12,
        }}
      >
        <h3 style={{ margin: 0 }}>
          设备告警
          <span style={{ fontSize: 14, color: '#999', marginLeft: 8 }}>
            ({filteredAlerts.length})
          </span>
        </h3>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            style={{ padding: '4px 8px' }}
          >
            <option value="all">全部</option>
            <option value="critical">严重</option>
            <option value="warning">警告</option>
            <option value="info">信息</option>
            <option value="unacknowledged">未确认</option>
          </select>
          <label style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 14 }}>
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
            />
            自动刷新
          </label>
        </div>
      </div>

      {loading && (
        <div style={{ textAlign: 'center', padding: 20, color: '#999' }}>加载中...</div>
      )}

      <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
        {filteredAlerts.map((alert) => (
          <li
            key={alert.id}
            onClick={() => onAlertClick?.(alert)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              padding: '8px 12px',
              marginBottom: 4,
              borderRadius: 4,
              cursor: 'pointer',
              backgroundColor: alert.acknowledged ? '#fafafa' : '#fff',
              borderLeft: `3px solid ${LEVEL_COLORS[alert.level]}`,
              opacity: alert.acknowledged ? 0.6 : 1,
            }}
          >
            <span style={{ fontWeight: 500, minWidth: 100 }}>{alert.deviceName}</span>
            <span style={{ flex: 1, color: '#666' }}>{alert.message}</span>
            <span style={{ fontSize: 12, color: '#999', minWidth: 80 }}>
              {new Date(alert.timestamp).toLocaleTimeString()}
            </span>
            {!alert.acknowledged && (
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  handleAcknowledge(alert.id)
                }}
                style={{
                  padding: '2px 8px',
                  fontSize: 12,
                  border: '1px solid #d9d9d9',
                  borderRadius: 4,
                  background: '#fff',
                  cursor: 'pointer',
                }}
              >
                确认
              </button>
            )}
          </li>
        ))}
      </ul>

      {!loading && filteredAlerts.length === 0 && (
        <div style={{ textAlign: 'center', padding: 40, color: '#999' }}>暂无告警</div>
      )}
    </div>
  )
}
