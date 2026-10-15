import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router'

import './index.css'
import { AdminLayout } from './modules/admin/AdminLayout'
import { AttemptsPage } from './modules/admin/pages/AttemptsPage'
import { BranchesPage } from './modules/admin/pages/BranchesPage'
import { ConsentTextsPage } from './modules/admin/pages/ConsentTextsPage'
import { DashboardPage } from './modules/admin/pages/DashboardPage'
import { EmployeesPage } from './modules/admin/pages/EmployeesPage'
import { HolidaysPage } from './modules/admin/pages/HolidaysPage'
import { LoginPage } from './modules/admin/pages/LoginPage'
import { OffsiteChecksPage } from './modules/admin/pages/OffsiteChecksPage'
import { ReportPage } from './modules/admin/pages/ReportPage'
import { ShiftsPage } from './modules/admin/pages/ShiftsPage'

const queryClient = new QueryClient({
  defaultOptions: { queries: { refetchOnWindowFocus: true, retry: 1 } },
})

// Admin panel /admin/* da; kelajakdagi web qismlar src/modules/<nom>/ va o'z yo'llarida.
const router = createBrowserRouter([
  { path: '/', element: <Navigate to="/admin" replace /> },
  { path: '/admin/login', element: <LoginPage /> },
  {
    path: '/admin',
    element: <AdminLayout />,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'report', element: <ReportPage /> },
      { path: 'attempts', element: <AttemptsPage /> },
      { path: 'offsite-checks', element: <OffsiteChecksPage /> },
      { path: 'employees', element: <EmployeesPage /> },
      { path: 'branches', element: <BranchesPage /> },
      { path: 'shifts', element: <ShiftsPage /> },
      { path: 'holidays', element: <HolidaysPage /> },
      { path: 'consent-texts', element: <ConsentTextsPage /> },
    ],
  },
  { path: '*', element: <Navigate to="/admin" replace /> },
])

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
)
