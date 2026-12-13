export const ROLES = [
  'super_admin',
  'trust_member',
  'director',
  'central_admin',
  'finance_admin',
  'hr_admin',
  'department_head',
  'state_coordinator',
  'regional_coordinator',
  'district_coordinator',
  'local_centre_coordinator',
  'employee',
  'volunteer',
  'follower',
] as const

export type Role = (typeof ROLES)[number]

export const ROLE_LABELS: Record<Role, string> = {
  super_admin: 'Super Administrator',
  trust_member: 'Trust Member',
  director: 'Director',
  central_admin: 'Central Administrator',
  finance_admin: 'Finance Administrator',
  hr_admin: 'HR Administrator',
  department_head: 'Department Head',
  state_coordinator: 'State Coordinator',
  regional_coordinator: 'Regional Coordinator',
  district_coordinator: 'District Coordinator',
  local_centre_coordinator: 'Local Centre Coordinator',
  employee: 'Employee',
  volunteer: 'Volunteer',
  follower: 'Follower',
}

export const PERMISSIONS = [
  'dashboard.view',
  'followers.view',
  'followers.create',
  'followers.update',
  'followers.verify',
  'regional.view',
  'regional.manage',
  'centres.view',
  'centres.manage',
  'finance.view',
  'finance.donate',
  'finance.expense',
  'hr.view',
  'hr.manage',
  'events.view',
  'events.manage',
  'events.register',
  'volunteers.view',
  'volunteers.manage',
  'campus.view',
  'campus.manage',
  'inventory.view',
  'inventory.manage',
  'procurement.view',
  'procurement.create',
  'reports.view',
  'reports.finance',
  'reports.hr',
  'approvals.view',
  'audit.view',
  'settings.view',
  'settings.manage',
  'users.manage',
] as const

export type Permission = (typeof PERMISSIONS)[number]

export const PERMISSION_GROUPS: { title: string; items: { id: Permission; label: string }[] }[] = [
  {
    title: 'Overview',
    items: [
      { id: 'dashboard.view', label: 'View dashboard' },
      { id: 'approvals.view', label: 'View approvals' },
      { id: 'audit.view', label: 'View audit log' },
    ],
  },
  {
    title: 'Followers',
    items: [
      { id: 'followers.view', label: 'View followers' },
      { id: 'followers.create', label: 'Register followers' },
      { id: 'followers.update', label: 'Update followers' },
      { id: 'followers.verify', label: 'Verify followers' },
    ],
  },
  {
    title: 'Regional structure',
    items: [
      { id: 'regional.view', label: 'View regions' },
      { id: 'regional.manage', label: 'Manage states, regions, and districts' },
      { id: 'centres.view', label: 'View centres' },
      { id: 'centres.manage', label: 'Manage centres and coordinators' },
    ],
  },
  {
    title: 'Finance',
    items: [
      { id: 'finance.view', label: 'View finance' },
      { id: 'finance.donate', label: 'Record donations' },
      { id: 'finance.expense', label: 'Submit expenses' },
    ],
  },
  {
    title: 'People',
    items: [
      { id: 'hr.view', label: 'View employees' },
      { id: 'hr.manage', label: 'Manage employees, attendance, and holidays' },
      { id: 'volunteers.view', label: 'View volunteers' },
      { id: 'volunteers.manage', label: 'Manage volunteers' },
    ],
  },
  {
    title: 'Programmes and campus',
    items: [
      { id: 'events.view', label: 'View events' },
      { id: 'events.manage', label: 'Manage events' },
      { id: 'events.register', label: 'Register for events' },
      { id: 'campus.view', label: 'View campus operations' },
      { id: 'campus.manage', label: 'Manage rooms, meals, and maintenance' },
      { id: 'inventory.view', label: 'View inventory' },
      { id: 'inventory.manage', label: 'Manage stock' },
      { id: 'procurement.view', label: 'View procurement' },
      { id: 'procurement.create', label: 'Raise purchase requests' },
    ],
  },
  {
    title: 'Reports and administration',
    items: [
      { id: 'reports.view', label: 'Operational reports' },
      { id: 'reports.finance', label: 'Financial reports' },
      { id: 'reports.hr', label: 'HR reports' },
      { id: 'settings.view', label: 'View settings' },
      { id: 'settings.manage', label: 'Manage workflows and access' },
      { id: 'users.manage', label: 'Manage user accounts' },
    ],
  },
]

export type FollowerStatus = 'pending' | 'verified' | 'inactive' | 'rejected'
export type ApprovalStatus = 'pending' | 'approved' | 'rejected'
export type Gender = 'female' | 'male' | 'other'
export type RegistrationSource = 'self' | 'coordinator' | 'administration'
export type DateRangeKey = '30d' | 'quarter' | 'year' | 'all'

export type ApprovalType =
  | 'follower_verification'
  | 'follower_transfer'
  | 'profile_update'
  | 'centre_creation'
  | 'coordinator_transfer'
  | 'expense'
  | 'purchase'
  | 'leave'

export const APPROVAL_LABELS: Record<ApprovalType, string> = {
  follower_verification: 'Follower verification',
  follower_transfer: 'Follower transfer',
  profile_update: 'Profile update',
  centre_creation: 'Centre creation',
  coordinator_transfer: 'Coordinator transfer',
  expense: 'Expense',
  purchase: 'Purchase',
  leave: 'Leave',
}

export const DEPARTMENTS = [
  'Administration',
  'Finance',
  'Events & Programmes',
  'Campus Operations',
  'Human Resources',
  'Kitchen',
  'Publications',
] as const

export const EVENT_CATEGORIES = [
  'Satsang',
  'Meditation Camp',
  'Festival',
  'Training',
  'Seva',
  'Youth Programme',
  'Community Service',
] as const

export const EXPENSE_CATEGORIES = [
  'Utilities',
  'Kitchen',
  'Maintenance',
  'Travel',
  'Programme',
  'Publications',
  'Administration',
  'Supplies',
] as const

export const DONATION_PURPOSES = [
  'General',
  'Annadanam',
  'Construction',
  'Festival',
  'Education',
  'Gau Seva',
] as const

export interface SessionUser {
  id: string
  name: string
  email: string
  role: Role
  department?: string
  designation?: string
  stateId?: string
  regionId?: string
  districtId?: string
  centreId?: string
  followerId?: string
  employeeId?: string
  volunteerId?: string
  phone?: string
}

export interface UserAccount extends SessionUser {
  passwordHash: string
  active: boolean
}

export interface GeoState {
  id: string
  name: string
  code: string
}

export interface Region {
  id: string
  stateId: string
  name: string
}

export interface District {
  id: string
  stateId: string
  regionId: string
  name: string
}

export interface Centre {
  id: string
  name: string
  code: string
  stateId: string
  regionId: string
  districtId: string
  address: string
  city: string
  pincode: string
  status: 'active' | 'pending' | 'inactive'
  coordinatorUserId?: string
  phone?: string
  establishedOn: string
  photo?: string
}

export interface Family {
  id: string
  name: string
  headFollowerId: string
}

export interface Follower {
  id: string
  firstName: string
  lastName: string
  gender: Gender
  dateOfBirth: string
  phone: string
  email: string
  status: FollowerStatus
  registrationDate: string
  source: RegistrationSource
  stateId: string
  regionId: string
  districtId: string
  centreId: string
  addressLine1: string
  addressLine2: string
  city: string
  pincode: string
  occupation: string
  familyId?: string
  relation?: string
  notes: string
}

export interface Donation {
  id: string
  receiptNo: string
  date: string
  followerId?: string
  donorName: string
  centreId: string
  stateId: string
  regionId: string
  districtId: string
  amount: number
  mode: 'cash' | 'upi' | 'bank' | 'cheque'
  purpose: string
  incomeAccount: string
  status: 'recorded' | 'cancelled'
  receivedBy: string
}

export interface Expense {
  id: string
  voucherNo: string
  date: string
  centreId: string
  stateId: string
  regionId: string
  districtId: string
  department: string
  category: string
  amount: number
  description: string
  status: ApprovalStatus
  requestedById: string
  requestedByName: string
  expenseAccount: string
}

export interface Employee {
  id: string
  code: string
  name: string
  gender: Gender
  phone: string
  email: string
  department: string
  designation: string
  centreId: string
  stateId: string
  regionId: string
  districtId: string
  joiningDate: string
  status: 'active' | 'on_leave' | 'inactive'
  userId?: string
}

export interface AttendanceRecord {
  id: string
  employeeId: string
  centreId: string
  date: string
  status: 'present' | 'absent' | 'leave'
}

export interface LeaveRequest {
  id: string
  employeeId: string
  centreId: string
  stateId: string
  regionId: string
  districtId: string
  type: 'casual' | 'sick' | 'earned'
  fromDate: string
  toDate: string
  days: number
  reason: string
  status: ApprovalStatus
  requestedById: string
}

export interface Holiday {
  id: string
  name: string
  date: string
  centreId?: string
}

export interface InstitutionalEvent {
  id: string
  title: string
  category: string
  description: string
  centreId: string
  stateId: string
  regionId: string
  districtId: string
  venue: string
  startDate: string
  endDate: string
  capacity: number
  status: 'draft' | 'pending' | 'published' | 'completed' | 'cancelled'
  coordinatorName: string
}

export interface EventParticipant {
  id: string
  eventId: string
  followerId?: string
  volunteerId?: string
  name: string
  phone: string
  registeredAt: string
  attended: boolean
}

export interface Volunteer {
  id: string
  name: string
  phone: string
  email: string
  skills: string[]
  interests: string
  availability: string
  centreId: string
  stateId: string
  regionId: string
  districtId: string
  status: 'active' | 'inactive'
  joinedOn: string
  followerId?: string
}

export interface VolunteerAssignment {
  id: string
  volunteerId: string
  eventId: string
  role: string
  status: 'assigned' | 'completed'
}

export interface Room {
  id: string
  centreId: string
  number: string
  type: 'dormitory' | 'double' | 'single' | 'suite'
  capacity: number
  status: 'available' | 'occupied' | 'maintenance'
  occupantName: string
  checkIn?: string
  checkOut?: string
  purpose: string
}

export interface MealPlan {
  id: string
  centreId: string
  date: string
  meal: 'breakfast' | 'lunch' | 'dinner'
  items: string
  expectedCount: number
  preparedCount: number
}

export interface MaintenanceRequest {
  id: string
  centreId: string
  stateId: string
  asset: string
  description: string
  priority: 'low' | 'medium' | 'high'
  status: 'open' | 'in_progress' | 'resolved'
  reportedOn: string
  reportedBy: string
}

export interface InventoryItem {
  id: string
  sku: string
  name: string
  category: string
  unit: string
  quantity: number
  reorderLevel: number
  centreId: string
  stateId: string
  regionId: string
  districtId: string
}

export interface StockMovement {
  id: string
  itemId: string
  centreId: string
  type: 'in' | 'out' | 'transfer' | 'adjustment'
  quantity: number
  date: string
  note: string
  toCentreId?: string
}

export interface PurchaseRequest {
  id: string
  requestNo: string
  date: string
  centreId: string
  stateId: string
  regionId: string
  districtId: string
  itemName: string
  quantity: number
  unit: string
  estimatedAmount: number
  supplier: string
  justification: string
  status: ApprovalStatus | 'received'
  requestedById: string
  requestedByName: string
}

export interface RegionalReport {
  id: string
  period: string
  stateId: string
  regionId?: string
  districtId?: string
  centreId?: string
  followerCount: number
  donationTotal: number
  narrative: string
  status: 'submitted' | 'reviewed'
  submittedById: string
  submittedByName: string
  submittedAt: string
}

export interface Approval {
  id: string
  type: ApprovalType
  title: string
  description: string
  status: ApprovalStatus
  requestedById: string
  requestedByName: string
  stateId?: string
  regionId?: string
  districtId?: string
  centreId?: string
  entityType: string
  entityId: string
  payload?: Record<string, string>
  createdAt: string
  decidedAt?: string
  decidedByName?: string
  comment?: string
}

export interface AuditEntry {
  id: string
  at: string
  actorId: string
  actorName: string
  action: string
  entity: string
  entityId: string
  details: string
}

export interface AppNotification {
  id: string
  userId: string
  title: string
  body: string
  href: string
  read: boolean
  createdAt: string
}

export interface WorkflowRule {
  type: ApprovalType
  approverRoles: Role[]
}

export interface Database {
  version: 1
  counters: {
    follower: number
    receipt: number
    expense: number
    purchase: number
    employee: number
  }
  roleGrants: Record<Role, Permission[]>
  users: UserAccount[]
  states: GeoState[]
  regions: Region[]
  districts: District[]
  centres: Centre[]
  families: Family[]
  followers: Follower[]
  donations: Donation[]
  expenses: Expense[]
  employees: Employee[]
  attendance: AttendanceRecord[]
  leaves: LeaveRequest[]
  holidays: Holiday[]
  events: InstitutionalEvent[]
  participants: EventParticipant[]
  volunteers: Volunteer[]
  assignments: VolunteerAssignment[]
  rooms: Room[]
  meals: MealPlan[]
  maintenance: MaintenanceRequest[]
  items: InventoryItem[]
  movements: StockMovement[]
  purchases: PurchaseRequest[]
  reports: RegionalReport[]
  approvals: Approval[]
  audit: AuditEntry[]
  notifications: AppNotification[]
  workflows: WorkflowRule[]
}

export interface Page<T> {
  rows: T[]
  total: number
}

export interface PlaceRef {
  stateId?: string
  regionId?: string
  districtId?: string
  centreId?: string
}

export interface DashboardFilters {
  range: DateRangeKey
  stateId: string
  regionId: string
  districtId: string
  centreId: string
}

export interface DashboardData {
  followers: number
  newFollowers: number
  activeCentres: number
  employees: number
  volunteers: number
  donations: number
  expenses: number
  pendingApprovals: number
  presentToday: number
  leavePending: number
  lowStock: number
  byState: { id: string; name: string; value: number }[]
  byDistrict: { id: string; name: string; value: number }[]
  trend: { month: string; value: number }[]
  centres: { id: string; name: string; followers: number; donations: number; events: number }[]
  upcomingEvents: { id: string; title: string; date: string; centre: string; registrations: number }[]
  activity: { id: string; text: string; at: string }[]
  approvals: { id: string; title: string; type: string; at: string }[]
  personal?: {
    kind: 'follower' | 'volunteer' | 'employee'
    status?: string
    centreName?: string
    familyCount?: number
    myDonations?: number
    designation?: string
    department?: string
    presentDays?: number
    assignments?: { event: string; role: string; date: string }[]
  }
}

export interface FollowerListQuery {
  search: string
  status: string
  stateId: string
  regionId: string
  districtId: string
  centreId: string
  page: number
  pageSize: number
}

export interface FollowerListItem {
  id: string
  name: string
  phone: string
  email: string
  status: FollowerStatus
  registrationDate: string
  centreName: string
  districtName: string
  stateName: string
  centreId: string
}

export interface EmployeeDetail {
  employee: Employee
  centreName: string
  attendance: AttendanceRecord[]
  leaves: LeaveRequest[]
}

export interface EventDetail {
  event: InstitutionalEvent
  centreName: string
  participants: EventParticipant[]
}

export interface FollowerProfile {
  follower: Follower
  centreName: string
  stateName: string
  regionName: string
  districtName: string
  familyName?: string
  members: { id: string; name: string; relation: string; status: FollowerStatus; phone: string }[]
  donations: Donation[]
  events: { eventId: string; title: string; date: string; attended: boolean }[]
  history: AuditEntry[]
}

export interface SearchHit {
  kind: 'follower' | 'centre' | 'event' | 'employee'
  id: string
  title: string
  subtitle: string
  href: string
}

export type ReportId =
  | 'followers'
  | 'followers-state'
  | 'followers-district'
  | 'followers-centre'
  | 'registration-trend'
  | 'regional-performance'
  | 'donations'
  | 'expenses'
  | 'employees'
  | 'attendance'
  | 'events'
  | 'volunteers'
  | 'inventory'

export interface ReportResult {
  title: string
  columns: { key: string; header: string; kind?: 'text' | 'number' | 'money' | 'date' }[]
  rows: Record<string, string | number>[]
}

export interface ListQuery {
  search?: string
  status?: string
  stateId?: string
  regionId?: string
  districtId?: string
  centreId?: string
  department?: string
  page?: number
  pageSize?: number
}

export interface AuthSession {
  user: SessionUser
  grants: Permission[]
}

export interface RegionalTree {
  states: {
    id: string
    name: string
    code: string
    followers: number
    regions: {
      id: string
      name: string
      followers: number
      districts: {
        id: string
        name: string
        followers: number
        centres: {
          id: string
          name: string
          code: string
          status: Centre['status']
          city: string
          coordinator: string
          followers: number
        }[]
      }[]
    }[]
  }[]
}

export interface CentreDetail {
  centre: Centre
  stateName: string
  regionName: string
  districtName: string
  coordinatorName: string
  followers: number
  donations: number
  upcomingEvents: number
  recentFollowers: { id: string; name: string; status: FollowerStatus; phone: string }[]
}

export interface WorkspaceAccount {
  name: string
  email: string
  role: Role
  area: string
}
