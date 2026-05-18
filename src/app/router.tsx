import { createBrowserRouter, Navigate, RouterProvider } from 'react-router-dom'
import { Layout } from './Layout'
import { DevicesPage } from '../features/devices/DevicesPage'
import { WorkOrdersPage } from '../features/work-orders/WorkOrdersPage'

const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout />,
    children: [
      { index: true, element: <Navigate to="/dashboard" replace /> },
      { path: 'dashboard', element: <DevicesPage /> },
      { path: 'work-orders', element: <WorkOrdersPage /> },
    ],
  },
])

export const AppRouter = () => <RouterProvider router={router} />
