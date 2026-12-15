import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router'
import './index.css'
import { AuthProvider } from './auth'
import { ToastProvider } from './components/ui'
import { Layout } from './components/Layout'
import { Dashboard } from './pages/Dashboard'
import { ProfilePage } from './pages/Profile'
import { TextsPage } from './pages/Texts'
import { ProjectsPage } from './pages/Projects'
import { ProjectEditPage } from './pages/ProjectEdit'
import { StackPage } from './pages/Stack'
import { MessagesPage } from './pages/Messages'
import { SettingsPage } from './pages/Settings'

const router = createBrowserRouter(
  [
    {
      element: <Layout />,
      children: [
        { index: true, element: <Dashboard /> },
        { path: 'profile', element: <ProfilePage /> },
        { path: 'texts', element: <TextsPage /> },
        { path: 'projects', element: <ProjectsPage /> },
        { path: 'projects/:id', element: <ProjectEditPage /> },
        { path: 'stack', element: <StackPage /> },
        { path: 'messages', element: <MessagesPage /> },
        { path: 'messages/:id', element: <MessagesPage /> },
        { path: 'settings', element: <SettingsPage /> },
        { path: '*', element: <Navigate to="/" replace /> },
      ],
    },
  ],
  { basename: '/admin' },
)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ToastProvider>
      <AuthProvider>
        <RouterProvider router={router} />
      </AuthProvider>
    </ToastProvider>
  </StrictMode>,
)
