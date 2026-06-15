import React, { useState } from 'react'
import { Routes, Route, useNavigate, useLocation } from 'react-router-dom'
import { Layout, Menu } from 'antd'
import {
  SettingOutlined,
  PlusCircleOutlined,
  HistoryOutlined,
  LinkOutlined,
  BarChartOutlined
} from '@ant-design/icons'
import SettingsPage from './pages/SettingsPage'
import NewTaskPage from './pages/NewTaskPage'
import AnalysisResultPage from './pages/AnalysisResultPage'
import HistoryPage from './pages/HistoryPage'

const { Sider, Content } = Layout

const menuItems = [
  { key: '/settings', icon: <SettingOutlined />, label: '采集源设置' },
  { key: '/new-task', icon: <PlusCircleOutlined />, label: '新建分析任务' },
  { key: '/history', icon: <HistoryOutlined />, label: '历史任务' },
]

const App: React.FC = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const [collapsed, setCollapsed] = useState(false)

  const selectedKey = '/' + location.pathname.split('/')[1]

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider
        collapsible
        collapsed={collapsed}
        onCollapse={setCollapsed}
        style={{ background: '#fff' }}
        width={200}
      >
        <div style={{ height: 64, display: 'flex', alignItems: 'center', justifyContent: 'center', borderBottom: '1px solid #f0f0f0' }}>
          <BarChartOutlined style={{ fontSize: 24, color: '#1677ff' }} />
          {!collapsed && <span style={{ marginLeft: 8, fontWeight: 600, fontSize: 14 }}>简历深度分析</span>}
        </div>
        <Menu
          mode="inline"
          selectedKeys={[selectedKey]}
          items={menuItems}
          onClick={({ key }) => navigate(key)}
          style={{ borderRight: 0 }}
        />
      </Sider>
      <Layout>
        <Content style={{ padding: 0, background: '#f5f5f5', overflow: 'auto' }}>
          <Routes>
            <Route path="/" element={<NewTaskPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/new-task" element={<NewTaskPage />} />
            <Route path="/analysis/:taskId" element={<AnalysisResultPage />} />
            <Route path="/history" element={<HistoryPage />} />
          </Routes>
        </Content>
      </Layout>
    </Layout>
  )
}

export default App
