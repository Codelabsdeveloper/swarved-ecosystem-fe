import type { Permission, Role } from '@/domain/types'
import { PERMISSIONS } from '@/domain/types'

const ALL = [...PERMISSIONS]

function except(excluded: Permission[]): Permission[] {
  return ALL.filter((permission) => !excluded.includes(permission))
}

const COORDINATOR: Permission[] = [
  'dashboard.view',
  'followers.view',
  'followers.create',
  'followers.update',
  'followers.verify',
  'regional.view',
  'centres.view',
  'finance.view',
  'finance.donate',
  'finance.expense',
  'hr.view',
  'events.view',
  'events.manage',
  'events.register',
  'volunteers.view',
  'volunteers.manage',
  'campus.view',
  'inventory.view',
  'procurement.view',
  'procurement.create',
  'reports.view',
  'approvals.view',
  'settings.view',
]

export const DEFAULT_ROLE_GRANTS: Record<Role, Permission[]> = {
  super_admin: ALL,
  director: except(['users.manage']),
  trust_member: [
    'dashboard.view',
    'followers.view',
    'regional.view',
    'centres.view',
    'finance.view',
    'hr.view',
    'events.view',
    'volunteers.view',
    'campus.view',
    'inventory.view',
    'procurement.view',
    'reports.view',
    'reports.finance',
    'reports.hr',
    'approvals.view',
    'audit.view',
    'settings.view',
  ],
  central_admin: except(['finance.expense']),
  finance_admin: [
    'dashboard.view',
    'regional.view',
    'centres.view',
    'finance.view',
    'finance.donate',
    'finance.expense',
    'procurement.view',
    'reports.view',
    'reports.finance',
    'approvals.view',
    'audit.view',
    'settings.view',
  ],
  hr_admin: [
    'dashboard.view',
    'centres.view',
    'hr.view',
    'hr.manage',
    'volunteers.view',
    'reports.view',
    'reports.hr',
    'approvals.view',
    'audit.view',
    'settings.view',
  ],
  department_head: [
    'dashboard.view',
    'followers.view',
    'centres.view',
    'finance.view',
    'finance.expense',
    'hr.view',
    'events.view',
    'events.manage',
    'volunteers.view',
    'campus.view',
    'reports.view',
    'approvals.view',
    'settings.view',
  ],
  state_coordinator: [...COORDINATOR, 'regional.manage', 'centres.manage', 'campus.manage', 'reports.finance'],
  regional_coordinator: [...COORDINATOR, 'regional.manage', 'centres.manage'],
  district_coordinator: [...COORDINATOR, 'centres.manage'],
  local_centre_coordinator: [
    ...COORDINATOR,
    'campus.manage',
    'inventory.manage',
  ],
  employee: [
    'dashboard.view',
    'events.view',
    'events.register',
    'campus.view',
    'hr.view',
    'inventory.view',
    'settings.view',
  ],
  volunteer: ['dashboard.view', 'events.view', 'events.register', 'volunteers.view', 'settings.view'],
  follower: ['dashboard.view', 'events.view', 'events.register', 'settings.view'],
}

export function grantsFor(role: Role, stored?: Record<Role, Permission[]>): Permission[] {
  if (role === 'super_admin') return ALL
  return stored?.[role] ?? DEFAULT_ROLE_GRANTS[role]
}

export function hasGrant(role: Role, grants: Permission[], permission: Permission): boolean {
  if (role === 'super_admin') return true
  return grants.includes(permission)
}
