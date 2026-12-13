import { CircularProgress, Stack } from '@mui/material'
import { Navigate, createBrowserRouter } from 'react-router-dom'
import { useAuth } from '@/auth/AuthProvider'
import { AppShell } from '@/components/shell'
import { AccessDenied } from '@/components/ui'
import type { Permission } from '@/domain/types'
import { LoginPage } from '@/features/auth/LoginPage'
import { CampusPage, InventoryPage, ProcurementPage } from '@/features/campus/OperationsPages'
import { DashboardPage } from '@/features/dashboard/DashboardPage'
import { EventDetailPage, EventsPage, VolunteersPage } from '@/features/events/ProgrammePages'
import { FinancePage } from '@/features/finance/FinancePage'
import { FollowerForm } from '@/features/followers/FollowerForm'
import { FollowerListPage } from '@/features/followers/FollowerListPage'
import { FollowerProfilePage } from '@/features/followers/FollowerProfilePage'
import { EmployeeProfilePage, HrPage } from '@/features/hr/HrPages'
import { CentreDetailPage, CentresPage, RegionalPage } from '@/features/regional/RegionalPages'
import { ApprovalsPage, ReportsPage, SettingsPage } from '@/features/settings/AdminPages'
import type { ReactNode } from 'react'

function RequireAuth() {
  const { ready, user } = useAuth()
  if (!ready) {
    return (
      <Stack sx={{ minHeight: '100vh' }} alignItems="center" justifyContent="center">
        <CircularProgress size={28} />
      </Stack>
    )
  }
  if (!user) return <Navigate to="/login" replace />
  return <AppShell />
}

function Permit({ permission, children }: { permission: Permission; children: ReactNode }) {
  const { can } = useAuth()
  if (!can(permission)) return <AccessDenied />
  return children
}

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  { path: '/register', element: <FollowerForm mode="self" /> },
  {
    path: '/',
    element: <RequireAuth />,
    children: [
      { index: true, element: <Navigate to="/dashboard" replace /> },
      { path: 'dashboard', element: <Permit permission="dashboard.view"><DashboardPage /></Permit>, handle: { crumb: 'Dashboard' } },
      { path: 'approvals', element: <Permit permission="approvals.view"><ApprovalsPage /></Permit>, handle: { crumb: 'Approvals' } },
      { path: 'followers', element: <Permit permission="followers.view"><FollowerListPage /></Permit>, handle: { crumb: 'Followers' } },
      { path: 'followers/new', element: <Permit permission="followers.create"><FollowerForm mode="staff" /></Permit>, handle: { crumb: 'Register follower' } },
      { path: 'followers/:id', element: <FollowerProfilePage />, handle: { crumb: 'Follower' } },
      { path: 'regional', element: <Permit permission="regional.view"><RegionalPage /></Permit>, handle: { crumb: 'Regional Management' } },
      { path: 'centres', element: <Permit permission="centres.view"><CentresPage /></Permit>, handle: { crumb: 'Centres' } },
      { path: 'centres/:id', element: <Permit permission="centres.view"><CentreDetailPage /></Permit>, handle: { crumb: 'Centre' } },
      { path: 'finance', element: <Permit permission="finance.view"><FinancePage /></Permit>, handle: { crumb: 'Finance' } },
      { path: 'hr', element: <Permit permission="hr.view"><HrPage /></Permit>, handle: { crumb: 'HR & Employees' } },
      { path: 'hr/:id', element: <Permit permission="hr.view"><EmployeeProfilePage /></Permit>, handle: { crumb: 'Employee' } },
      { path: 'events', element: <Permit permission="events.view"><EventsPage /></Permit>, handle: { crumb: 'Events' } },
      { path: 'events/:id', element: <EventDetailPage />, handle: { crumb: 'Event' } },
      { path: 'volunteers', element: <Permit permission="volunteers.view"><VolunteersPage /></Permit>, handle: { crumb: 'Volunteers' } },
      { path: 'campus', element: <Permit permission="campus.view"><CampusPage /></Permit>, handle: { crumb: 'Campus Operations' } },
      { path: 'inventory', element: <Permit permission="inventory.view"><InventoryPage /></Permit>, handle: { crumb: 'Inventory' } },
      { path: 'procurement', element: <Permit permission="procurement.view"><ProcurementPage /></Permit>, handle: { crumb: 'Procurement' } },
      { path: 'reports', element: <Permit permission="reports.view"><ReportsPage /></Permit>, handle: { crumb: 'Reports' } },
      { path: 'settings', element: <Permit permission="settings.view"><SettingsPage /></Permit>, handle: { crumb: 'Settings' } },
      { path: '*', element: <AccessDenied /> },
    ],
  },
])
