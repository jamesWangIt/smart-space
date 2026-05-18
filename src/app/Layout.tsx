import { useEffect } from 'react'
import { Layout as AntLayout, Menu, Button, Spin, Typography } from 'antd'
import { MessageOutlined } from '@ant-design/icons'
import { useQuery } from '@tanstack/react-query'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { getBuildings } from '../shared/api/endpoints'
import { useUiStore } from '../shared/store/uiStore'
import { ChatDrawer } from '../features/chat/ChatDrawer'
import { CreateWorkOrderModal } from '../features/work-orders/CreateWorkOrderModal'

const { Header, Sider, Content } = AntLayout

export const Layout = () => {
  const location = useLocation()
  const navigate = useNavigate()
  const { currentBuildingId, setCurrentBuildingId, chatOpen, toggleChat } = useUiStore()

  const { data: buildings, isLoading } = useQuery({
    queryKey: ['buildings'],
    queryFn: getBuildings,
  })

  useEffect(() => {
    if (!currentBuildingId && buildings && buildings.length > 0) {
      setCurrentBuildingId(buildings[0].id)
    }
  }, [buildings, currentBuildingId, setCurrentBuildingId])

  useEffect(() => {
    if (location.pathname === '/') navigate('/dashboard', { replace: true })
  }, [location.pathname, navigate])

  const activeTab = location.pathname.startsWith('/work-orders') ? '/work-orders' : '/dashboard'
  const showBuildingSider = !location.pathname.startsWith('/work-orders')

  return (
    <AntLayout style={{ height: '100vh' }}>
      <Header
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 24,
          background: '#001529',
          paddingInline: 24,
        }}
      >
        <Typography.Title level={4} style={{ color: '#fff', margin: 0, whiteSpace: 'nowrap' }}>
          🏢 星汇智慧空间
        </Typography.Title>
        <Menu
          theme="dark"
          mode="horizontal"
          selectedKeys={[activeTab]}
          items={[
            { key: '/dashboard', label: <Link to="/dashboard">设备看板</Link> },
            { key: '/work-orders', label: <Link to="/work-orders">工单管理</Link> },
          ]}
          style={{ flex: 1, minWidth: 0, background: 'transparent' }}
        />
        <Button
          type="primary"
          icon={<MessageOutlined />}
          onClick={toggleChat}
          aria-label="打开 AI 助手"
        >
          AI 助手
        </Button>
      </Header>
      <AntLayout>
        {showBuildingSider && (
          <Sider width={220} theme="light" style={{ borderRight: '1px solid #f0f0f0' }}>
            <div style={{ padding: '16px 16px 8px', fontWeight: 500, color: '#666' }}>楼栋</div>
            {isLoading ? (
              <div style={{ textAlign: 'center', padding: 16 }}>
                <Spin size="small" />
              </div>
            ) : (
              <Menu
                mode="inline"
                selectedKeys={currentBuildingId ? [currentBuildingId] : []}
                onSelect={({ key }) => setCurrentBuildingId(key)}
                items={(buildings ?? []).map((b) => ({
                  key: b.id,
                  label: `${b.name} (${b.deviceCount})`,
                }))}
                style={{ borderInlineEnd: 0 }}
              />
            )}
          </Sider>
        )}
        <Content style={{ padding: 24, overflow: 'auto' }}>
          <Outlet />
        </Content>
      </AntLayout>
      <ChatDrawer open={chatOpen} onClose={toggleChat} />
      <CreateWorkOrderModal />
    </AntLayout>
  )
}
