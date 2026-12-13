import type { PlaceRef, Role, SessionUser } from '@/domain/types'

const NATIONAL: Role[] = [
  'super_admin',
  'trust_member',
  'director',
  'central_admin',
  'finance_admin',
  'hr_admin',
  'department_head',
]

export function isNational(role: Role): boolean {
  return NATIONAL.includes(role)
}

/** A centre is its own place. Other records already store centreId. */
function withCentre(record: PlaceRef & { id?: string }): PlaceRef {
  if (record.centreId || !record.id || !record.stateId || !record.regionId || !record.districtId) return record
  return { ...record, centreId: record.id }
}

export function withinGeography(user: SessionUser, record: PlaceRef & { id?: string }): boolean {
  const place = withCentre(record)
  if (isNational(user.role)) return true
  if (user.role === 'state_coordinator') return Boolean(user.stateId && place.stateId === user.stateId)
  if (user.role === 'regional_coordinator') return Boolean(user.regionId && place.regionId === user.regionId)
  if (user.role === 'district_coordinator') return Boolean(user.districtId && place.districtId === user.districtId)
  return Boolean(user.centreId && place.centreId === user.centreId)
}

export function effectivePlace<T extends { stateId: string; regionId: string; districtId: string; centreId: string }>(
  user: SessionUser,
  filters: T,
): T {
  const next = { ...filters }
  if (!isNational(user.role) && user.stateId) next.stateId = user.stateId
  if (
    (user.role === 'regional_coordinator' ||
      user.role === 'district_coordinator' ||
      user.role === 'local_centre_coordinator' ||
      user.role === 'employee' ||
      user.role === 'volunteer' ||
      user.role === 'follower') &&
    user.regionId
  ) {
    next.regionId = user.regionId
  }
  if (
    (user.role === 'district_coordinator' ||
      user.role === 'local_centre_coordinator' ||
      user.role === 'employee' ||
      user.role === 'volunteer' ||
      user.role === 'follower') &&
    user.districtId
  ) {
    next.districtId = user.districtId
  }
  if (
    (user.role === 'local_centre_coordinator' || user.role === 'employee' || user.role === 'volunteer' || user.role === 'follower') &&
    user.centreId
  ) {
    next.centreId = user.centreId
  }
  return next
}

export function matchesPlace(record: PlaceRef & { id?: string }, filters: { stateId?: string; regionId?: string; districtId?: string; centreId?: string }): boolean {
  const place = withCentre(record)
  if (filters.centreId && place.centreId !== filters.centreId) return false
  if (filters.districtId && place.districtId !== filters.districtId) return false
  if (filters.regionId && place.regionId !== filters.regionId) return false
  if (filters.stateId && place.stateId !== filters.stateId) return false
  return true
}
