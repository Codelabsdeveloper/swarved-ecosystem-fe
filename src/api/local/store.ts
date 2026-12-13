import { matchesPlace, withinGeography, effectivePlace, isNational } from '@/api/local/scope'
import { createSeed, DEMO_EMAIL, DEMO_PASSWORD_HASH, LOCAL_WORKSPACE_PASSWORD } from '@/api/local/seed'
import { ApiError, parseInput } from '@/domain/errors'
import {
  daySpan,
  daysAgo,
  inRange,
  monthKey,
  monthLabel,
  personName,
  sha256,
  todayISO,
  uid,
} from '@/domain/format'
import { grantsFor, hasGrant } from '@/domain/permissions'
import {
  centreSchema,
  checkInSchema,
  donationSchema,
  employeeSchema,
  eventSchema,
  expenseSchema,
  followerSchema,
  holidaySchema,
  itemSchema,
  leaveSchema,
  loginSchema,
  maintenanceSchema,
  mealSchema,
  namedPlaceSchema,
  profileUpdateSchema,
  purchaseSchema,
  reportNarrativeSchema,
  selfRegisterSchema,
  userSchema,
  volunteerSchema,
} from '@/domain/schemas'
import type {
  Approval,
  ApprovalStatus,
  AttendanceRecord,
  AuthSession,
  Centre,
  DashboardData,
  DashboardFilters,
  Database,
  Donation,
  Employee,
  EmployeeDetail,
  EventDetail,
  Expense,
  Follower,
  FollowerListItem,
  FollowerProfile,
  FollowerStatus,
  Holiday,
  InstitutionalEvent,
  InventoryItem,
  LeaveRequest,
  ListQuery,
  MaintenanceRequest,
  MealPlan,
  Page,
  Permission,
  PlaceRef,
  PurchaseRequest,
  RegionalReport,
  RegionalTree,
  ReportId,
  ReportResult,
  Role,
  SearchHit,
  SessionUser,
  UserAccount,
  Volunteer,
  WorkspaceAccount,
} from '@/domain/types'

const STORAGE_KEY = 'swarved-setu.v1'

function readStorage(): Database | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Database
    if (parsed.version !== 1 || !Array.isArray(parsed.users) || !Array.isArray(parsed.followers)) return null
    return parsed
  } catch {
    return null
  }
}

function blankDashboard(): DashboardData {
  return {
    followers: 0,
    newFollowers: 0,
    activeCentres: 0,
    employees: 0,
    volunteers: 0,
    donations: 0,
    expenses: 0,
    pendingApprovals: 0,
    presentToday: 0,
    leavePending: 0,
    lowStock: 0,
    byState: [],
    byDistrict: [],
    trend: [],
    centres: [],
    upcomingEvents: [],
    activity: [],
    approvals: [],
  }
}

export class LocalInstitutionApi {
  private db!: Database
  private readonly ready: Promise<void>

  constructor() {
    this.ready = this.bootstrap()
  }

  private async bootstrap() {
    const existing = readStorage()
    this.db = existing ?? createSeed(await sha256(LOCAL_WORKSPACE_PASSWORD))
    this.ensureDemoLogin()
    this.persist()
  }

  private ensureDemoLogin() {
    const account = this.db.users.find((item) => item.email.toLowerCase() === DEMO_EMAIL)
    if (account) {
      account.passwordHash = DEMO_PASSWORD_HASH
      account.active = true
      return
    }
    this.db.users.unshift({
      id: 'usr-test',
      name: 'Test User',
      email: DEMO_EMAIL,
      role: 'director',
      phone: '9810000099',
      designation: 'Director',
      passwordHash: DEMO_PASSWORD_HASH,
      active: true,
    })
  }

  private async gate() {
    await this.ready
  }

  private persist() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(this.db))
  }

  private can(actor: SessionUser, permission: Permission) {
    return hasGrant(actor.role, grantsFor(actor.role, this.db.roleGrants), permission)
  }

  private assertCan(actor: SessionUser, permission: Permission) {
    if (!this.can(actor, permission)) throw new ApiError('You do not have permission for this action.', 'forbidden')
  }

  private assertScope(actor: SessionUser, record: PlaceRef) {
    if (!withinGeography(actor, record)) throw new ApiError('This record is outside your assigned area.', 'forbidden')
  }

  private session(account: UserAccount): AuthSession {
    return {
      user: {
        id: account.id,
        name: account.name,
        email: account.email,
        role: account.role,
        department: account.department,
        designation: account.designation,
        stateId: account.stateId,
        regionId: account.regionId,
        districtId: account.districtId,
        centreId: account.centreId,
        followerId: account.followerId,
        employeeId: account.employeeId,
        volunteerId: account.volunteerId,
        phone: account.phone,
      },
      grants: grantsFor(account.role, this.db.roleGrants),
    }
  }

  private account(id: string) {
    const row = this.db.users.find((item) => item.id === id)
    if (!row) throw new ApiError('Account not found.', 'not_found')
    return row
  }

  private centre(id: string) {
    const row = this.db.centres.find((item) => item.id === id)
    if (!row) throw new ApiError('Centre not found.', 'not_found')
    return row
  }

  private follower(id: string) {
    const row = this.db.followers.find((item) => item.id === id)
    if (!row) throw new ApiError('Follower not found.', 'not_found')
    return row
  }

  private centreName(id?: string) {
    return this.db.centres.find((item) => item.id === id)?.name ?? '—'
  }

  private stateName(id?: string) {
    return this.db.states.find((item) => item.id === id)?.name ?? '—'
  }

  private regionName(id?: string) {
    return this.db.regions.find((item) => item.id === id)?.name ?? '—'
  }

  private districtName(id?: string) {
    return this.db.districts.find((item) => item.id === id)?.name ?? '—'
  }

  private audit(actor: SessionUser, action: string, entity: string, entityId: string, details: string) {
    this.db.audit.unshift({
      id: uid('aud'),
      at: new Date().toISOString(),
      actorId: actor.id,
      actorName: actor.name,
      action,
      entity,
      entityId,
      details,
    })
  }

  private page<T>(rows: T[], query: ListQuery): Page<T> {
    const size = Math.min(5000, Math.max(1, query.pageSize ?? 10))
    const current = Math.max(1, query.page ?? 1)
    const start = (current - 1) * size
    return { rows: rows.slice(start, start + size), total: rows.length }
  }

  private placeFilters(actor: SessionUser, query: ListQuery) {
    return effectivePlace(actor, {
      stateId: query.stateId ?? '',
      regionId: query.regionId ?? '',
      districtId: query.districtId ?? '',
      centreId: query.centreId ?? '',
    })
  }

  private seesDepartment(actor: SessionUser, department: string) {
    return actor.role !== 'department_head' || !actor.department || actor.department === department
  }

  private visibleFollowers(actor: SessionUser) {
    if (actor.role === 'follower') return this.db.followers.filter((item) => item.id === actor.followerId)
    if (!this.can(actor, 'followers.view')) return []
    return this.db.followers.filter((item) => withinGeography(actor, item))
  }

  private canReadFollower(actor: SessionUser, follower: Follower) {
    if (actor.role === 'follower') return actor.followerId === follower.id
    if (!this.can(actor, 'followers.view')) return false
    return withinGeography(actor, follower)
  }

  private visibleEvents(actor: SessionUser) {
    const rows = this.db.events.filter((item) => withinGeography(actor, item))
    if (actor.role === 'follower' || actor.role === 'volunteer' || actor.role === 'employee') {
      return rows.filter((item) => item.status === 'published' || item.status === 'completed')
    }
    if (!this.can(actor, 'events.view')) return []
    return rows
  }

  private enqueue(actor: SessionUser, approval: Omit<Approval, 'id' | 'status' | 'createdAt' | 'requestedById' | 'requestedByName'>) {
    const row: Approval = {
      ...approval,
      id: uid('apr'),
      status: 'pending',
      requestedById: actor.id,
      requestedByName: actor.name,
      createdAt: new Date().toISOString(),
    }
    this.db.approvals.unshift(row)
    const rule = this.db.workflows.find((item) => item.type === row.type)
    for (const account of this.db.users) {
      if (!rule?.approverRoles.includes(account.role) || account.id === actor.id) continue
      if (!withinGeography(account, row)) continue
      this.db.notifications.unshift({
        id: uid('ntf'),
        userId: account.id,
        title: row.title,
        body: `${actor.name} submitted this for approval.`,
        href: '/approvals',
        read: false,
        createdAt: row.createdAt,
      })
    }
    return row
  }

  private duplicates(phone: string, email: string, exceptId?: string) {
    return this.db.followers.filter((item) => {
      if (item.id === exceptId) return false
      if (item.phone === phone) return true
      return Boolean(email && item.email && item.email.toLowerCase() === email.toLowerCase())
    })
  }

  private applyApproval(approval: Approval) {
    if (approval.type === 'follower_verification') this.follower(approval.entityId).status = 'verified'
    if (approval.type === 'follower_transfer' && approval.payload?.centreId) {
      const follower = this.follower(approval.entityId)
      const centre = this.centre(approval.payload.centreId)
      Object.assign(follower, { centreId: centre.id, districtId: centre.districtId, regionId: centre.regionId, stateId: centre.stateId })
    }
    if (approval.type === 'profile_update' && approval.payload) {
      const follower = this.follower(approval.entityId)
      const payload = approval.payload
      follower.phone = payload.phone ?? follower.phone
      follower.email = payload.email ?? follower.email
      follower.addressLine1 = payload.addressLine1 ?? follower.addressLine1
      follower.addressLine2 = payload.addressLine2 ?? follower.addressLine2
      follower.city = payload.city ?? follower.city
      follower.pincode = payload.pincode ?? follower.pincode
      follower.occupation = payload.occupation ?? follower.occupation
    }
    if (approval.type === 'centre_creation') this.centre(approval.entityId).status = 'active'
    if (approval.type === 'coordinator_transfer' && approval.payload?.userId) this.applyCoordinator(approval.entityId, approval.payload.userId)
    if (approval.type === 'expense') {
      const expense = this.db.expenses.find((item) => item.id === approval.entityId)
      if (expense) expense.status = 'approved'
    }
    if (approval.type === 'purchase') {
      const purchase = this.db.purchases.find((item) => item.id === approval.entityId)
      if (purchase) purchase.status = 'approved'
    }
    if (approval.type === 'leave') {
      const leave = this.db.leaves.find((item) => item.id === approval.entityId)
      if (leave) leave.status = 'approved'
    }
  }

  private rejectEntity(approval: Approval) {
    if (approval.type === 'follower_verification') this.follower(approval.entityId).status = 'rejected'
    if (approval.type === 'centre_creation') this.centre(approval.entityId).status = 'inactive'
    if (approval.type === 'expense') {
      const expense = this.db.expenses.find((item) => item.id === approval.entityId)
      if (expense) expense.status = 'rejected'
    }
    if (approval.type === 'purchase') {
      const purchase = this.db.purchases.find((item) => item.id === approval.entityId)
      if (purchase) purchase.status = 'rejected'
    }
    if (approval.type === 'leave') {
      const leave = this.db.leaves.find((item) => item.id === approval.entityId)
      if (leave) leave.status = 'rejected'
    }
  }

  private closePending(entityId: string, status: ApprovalStatus, actor: SessionUser) {
    for (const approval of this.db.approvals) {
      if (approval.entityId === entityId && approval.status === 'pending') {
        approval.status = status
        approval.decidedAt = new Date().toISOString()
        approval.decidedByName = actor.name
      }
    }
  }

  private applyCoordinator(centreId: string, userId: string) {
    const centre = this.centre(centreId)
    const account = this.account(userId)
    const previous = centre.coordinatorUserId
    centre.coordinatorUserId = userId
    if (account.role === 'local_centre_coordinator') {
      account.centreId = centre.id
      account.stateId = centre.stateId
      account.regionId = centre.regionId
      account.districtId = centre.districtId
    }
    if (previous && previous !== userId) {
      const old = this.db.users.find((item) => item.id === previous)
      if (old?.role === 'local_centre_coordinator' && old.centreId === centre.id) old.centreId = undefined
    }
  }

  private assertActiveCentre(centre: Centre) {
    if (centre.status !== 'active') throw new ApiError('Followers can be registered only at an active centre.', 'validation')
  }

  async login(email: string, password: string): Promise<AuthSession> {
    await this.gate()
    const input = parseInput(loginSchema, { email, password })
    const hash = await sha256(input.password)
    const account = this.db.users.find((item) => item.email.toLowerCase() === input.email.toLowerCase())
    if (!account || account.passwordHash !== hash) throw new ApiError('Email or password is incorrect.', 'validation')
    if (!account.active) throw new ApiError('This account is inactive. Contact the central office.', 'forbidden')
    const session = this.session(account)
    this.audit(session.user, 'Signed in', 'session', account.id, account.role)
    this.persist()
    return session
  }

  async restore(userId: string): Promise<AuthSession | null> {
    await this.gate()
    const account = this.db.users.find((item) => item.id === userId && item.active)
    return account ? this.session(account) : null
  }

  async listWorkspaceAccounts(): Promise<WorkspaceAccount[]> {
    await this.gate()
    if (!import.meta.env.DEV) return []
    return this.db.users.map((account) => ({
      name: account.name,
      email: account.email,
      role: account.role,
      area: account.centreId
        ? this.centreName(account.centreId)
        : account.districtId
          ? this.districtName(account.districtId)
          : account.regionId
            ? this.regionName(account.regionId)
            : account.stateId
              ? this.stateName(account.stateId)
              : 'Central administration',
    }))
  }

  async getRoleGrants(actor: SessionUser, role: Role) {
    await this.gate()
    this.assertCan(actor, 'settings.manage')
    return grantsFor(role, this.db.roleGrants)
  }

  async updateGrants(actor: SessionUser, role: Role, grants: Permission[]) {
    await this.gate()
    this.assertCan(actor, 'settings.manage')
    if (role === 'super_admin') throw new ApiError('The Super Administrator grant cannot be reduced.', 'validation')
    if (!grants.includes('dashboard.view')) throw new ApiError('Dashboard access has to stay enabled.', 'validation')
    this.db.roleGrants[role] = grants
    this.audit(actor, 'Updated role access', 'role', role, grants.join(', '))
    this.persist()
  }

  async getDashboard(actor: SessionUser, filters: DashboardFilters): Promise<DashboardData> {
    await this.gate()
    this.assertCan(actor, 'dashboard.view')
    if (actor.role === 'follower' || actor.role === 'volunteer' || actor.role === 'employee') return this.personalDashboard(actor)
    const place = effectivePlace(actor, filters)
    const followers = this.visibleFollowers(actor).filter((item) => matchesPlace(item, place))
    const donations = this.db.donations.filter((item) => matchesPlace(item, place) && inRange(item.date, filters.range) && withinGeography(actor, item))
    const expenses = this.db.expenses.filter((item) => item.status === 'approved' && matchesPlace(item, place) && inRange(item.date, filters.range) && withinGeography(actor, item) && this.seesDepartment(actor, item.department))
    const approvals = this.pendingFor(actor)
    const data = blankDashboard()
    data.followers = followers.length
    data.newFollowers = followers.filter((item) => inRange(item.registrationDate, filters.range)).length
    data.activeCentres = this.db.centres.filter((item) => item.status === 'active' && matchesPlace(item, place) && withinGeography(actor, item)).length
    data.employees = this.db.employees.filter((item) => item.status !== 'inactive' && matchesPlace(item, place) && withinGeography(actor, item)).length
    data.volunteers = this.db.volunteers.filter((item) => item.status === 'active' && matchesPlace(item, place) && withinGeography(actor, item)).length
    data.donations = this.can(actor, 'finance.view') ? donations.reduce((sum, item) => sum + item.amount, 0) : 0
    data.expenses = this.can(actor, 'finance.view') ? expenses.reduce((sum, item) => sum + item.amount, 0) : 0
    data.pendingApprovals = approvals.length
    data.presentToday = this.db.attendance.filter((item) => item.date === todayISO() && item.status === 'present' && this.employeeInPlace(item.employeeId, actor, place)).length
    data.leavePending = this.db.leaves.filter((item) => item.status === 'pending' && withinGeography(actor, item)).length
    data.lowStock = this.db.items.filter((item) => item.quantity <= item.reorderLevel && matchesPlace(item, place) && withinGeography(actor, item)).length
    data.byState = this.counts(followers, (item) => item.stateId, (id) => this.stateName(id))
    data.byDistrict = this.counts(followers, (item) => item.districtId, (id) => this.districtName(id)).slice(0, 8)
    data.trend = this.trend(followers)
    data.centres = this.db.centres
      .filter((item) => item.status === 'active' && matchesPlace(item, place) && withinGeography(actor, item))
      .map((item) => ({
        id: item.id,
        name: item.name,
        followers: followers.filter((follower) => follower.centreId === item.id).length,
        donations: donations.filter((donation) => donation.centreId === item.id).reduce((sum, donation) => sum + donation.amount, 0),
        events: this.db.events.filter((event) => event.centreId === item.id && event.status === 'published').length,
      }))
      .sort((a, b) => b.followers - a.followers)
      .slice(0, 8)
    data.upcomingEvents = this.upcoming(actor, place)
    data.activity = this.db.audit.slice(0, 8).map((item) => ({ id: item.id, text: `${item.actorName} ${item.action.toLowerCase()}`, at: item.at }))
    data.approvals = approvals.slice(0, 5).map((item) => ({ id: item.id, title: item.title, type: item.type, at: item.createdAt }))
    return data
  }

  private personalDashboard(actor: SessionUser): DashboardData {
    const data = blankDashboard()
    data.upcomingEvents = this.upcoming(actor, { stateId: '', regionId: '', districtId: '', centreId: '' })
    if (actor.role === 'follower' && actor.followerId) {
      const follower = this.db.followers.find((item) => item.id === actor.followerId)
      data.personal = {
        kind: 'follower',
        status: follower?.status,
        centreName: this.centreName(follower?.centreId),
        familyCount: follower?.familyId ? this.db.followers.filter((item) => item.familyId === follower.familyId).length : 0,
        myDonations: this.db.donations.filter((item) => item.followerId === actor.followerId).reduce((sum, item) => sum + item.amount, 0),
      }
    }
    if (actor.role === 'volunteer') {
      const volunteer = this.db.volunteers.find((item) => item.id === actor.volunteerId)
      data.personal = {
        kind: 'volunteer',
        centreName: this.centreName(volunteer?.centreId),
        assignments: this.db.assignments
          .filter((item) => item.volunteerId === actor.volunteerId)
          .map((item) => {
            const event = this.db.events.find((row) => row.id === item.eventId)
            return { event: event?.title ?? 'Event', role: item.role, date: event?.startDate ?? '' }
          }),
      }
    }
    if (actor.role === 'employee' && actor.employeeId) {
      const employee = this.db.employees.find((item) => item.id === actor.employeeId)
      const month = todayISO().slice(0, 7)
      data.personal = {
        kind: 'employee',
        centreName: this.centreName(employee?.centreId),
        designation: employee?.designation,
        department: employee?.department,
        presentDays: this.db.attendance.filter((item) => item.employeeId === actor.employeeId && item.status === 'present' && item.date.startsWith(month)).length,
      }
      data.leavePending = this.db.leaves.filter((item) => item.employeeId === actor.employeeId && item.status === 'pending').length
    }
    return data
  }

  private employeeInPlace(employeeId: string, actor: SessionUser, place: { stateId: string; regionId: string; districtId: string; centreId: string }) {
    const employee = this.db.employees.find((item) => item.id === employeeId)
    return Boolean(employee && withinGeography(actor, employee) && matchesPlace(employee, place))
  }

  private counts<T>(rows: T[], idOf: (row: T) => string, labelOf: (id: string) => string) {
    const map = new Map<string, number>()
    for (const row of rows) map.set(idOf(row), (map.get(idOf(row)) ?? 0) + 1)
    return [...map.entries()]
      .map(([id, value]) => ({ id, name: labelOf(id), value }))
      .sort((a, b) => b.value - a.value)
  }

  private trend(followers: Follower[]) {
    const points: { month: string; value: number }[] = []
    const now = new Date()
    for (let index = 5; index >= 0; index -= 1) {
      const date = new Date(now.getFullYear(), now.getMonth() - index, 1)
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
      points.push({ month: monthLabel(key), value: followers.filter((item) => monthKey(item.registrationDate) === key).length })
    }
    return points
  }

  private upcoming(actor: SessionUser, place: { stateId: string; regionId: string; districtId: string; centreId: string }) {
    return this.visibleEvents(actor)
      .filter((item) => item.status === 'published' && item.startDate >= todayISO() && matchesPlace(item, place))
      .sort((a, b) => a.startDate.localeCompare(b.startDate))
      .slice(0, 6)
      .map((item) => ({
        id: item.id,
        title: item.title,
        date: item.startDate,
        centre: this.centreName(item.centreId),
        registrations: this.db.participants.filter((participant) => participant.eventId === item.id).length,
      }))
  }

  private pendingFor(actor: SessionUser) {
    return this.db.approvals.filter((item) => item.status === 'pending' && this.canDecide(actor, item, false))
  }

  private canDecide(actor: SessionUser, approval: Approval, blockSelf: boolean) {
    if (!this.can(actor, 'approvals.view')) return false
    if (blockSelf && approval.requestedById === actor.id) return false
    if (!withinGeography(actor, approval)) return false
    const rule = this.db.workflows.find((item) => item.type === approval.type)
    return Boolean(rule?.approverRoles.includes(actor.role))
  }

  async search(actor: SessionUser, query: string): Promise<SearchHit[]> {
    await this.gate()
    const needle = query.trim().toLowerCase()
    if (needle.length < 2) return []
    const hits: SearchHit[] = []
    if (this.can(actor, 'followers.view')) {
      for (const follower of this.visibleFollowers(actor)) {
        const name = personName(follower.firstName, follower.lastName)
        if (`${name} ${follower.phone} ${follower.id}`.toLowerCase().includes(needle)) {
          hits.push({ kind: 'follower', id: follower.id, title: name, subtitle: follower.id, href: `/followers/${follower.id}` })
        }
        if (hits.filter((item) => item.kind === 'follower').length >= 5) break
      }
    }
    if (this.can(actor, 'centres.view')) {
      for (const centre of this.db.centres.filter((item) => withinGeography(actor, item))) {
        if (`${centre.name} ${centre.code} ${centre.city}`.toLowerCase().includes(needle)) {
          hits.push({ kind: 'centre', id: centre.id, title: centre.name, subtitle: centre.city, href: `/centres/${centre.id}` })
        }
      }
    }
    if (this.can(actor, 'events.view') || actor.role === 'follower') {
      for (const event of this.visibleEvents(actor)) {
        if (event.title.toLowerCase().includes(needle)) {
          hits.push({ kind: 'event', id: event.id, title: event.title, subtitle: this.centreName(event.centreId), href: `/events/${event.id}` })
        }
      }
    }
    if (this.can(actor, 'hr.view')) {
      for (const employee of this.db.employees.filter((item) => withinGeography(actor, item))) {
        if (`${employee.name} ${employee.code}`.toLowerCase().includes(needle)) {
          hits.push({ kind: 'employee', id: employee.id, title: employee.name, subtitle: employee.designation, href: `/hr/${employee.id}` })
        }
      }
    }
    return hits.slice(0, 12)
  }

  async listNotifications(actor: SessionUser) {
    await this.gate()
    return this.db.notifications.filter((item) => item.userId === actor.id).sort((a, b) => Number(a.read) - Number(b.read) || b.createdAt.localeCompare(a.createdAt))
  }

  async markNotificationRead(actor: SessionUser, id: string) {
    await this.gate()
    const row = this.db.notifications.find((item) => item.id === id && item.userId === actor.id)
    if (row) row.read = true
    this.persist()
  }

  async markAllNotificationsRead(actor: SessionUser) {
    await this.gate()
    for (const row of this.db.notifications) if (row.userId === actor.id) row.read = true
    this.persist()
  }

  async publicGeography() {
    await this.gate()
    return {
      states: this.db.states,
      regions: this.db.regions,
      districts: this.db.districts,
      centres: this.db.centres.filter((item) => item.status === 'active'),
    }
  }

  async listGeography(actor: SessionUser) {
    await this.gate()
    return {
      states: this.db.states.filter((item) => isNational(actor.role) || item.id === actor.stateId),
      regions: this.db.regions.filter((item) => isNational(actor.role) || item.stateId === actor.stateId || item.id === actor.regionId),
      districts: this.db.districts.filter((item) => withinGeography(actor, { stateId: item.stateId, regionId: item.regionId, districtId: item.id })),
      centres: this.db.centres.filter((item) => withinGeography(actor, item)),
    }
  }

  async getRegionalTree(actor: SessionUser): Promise<RegionalTree> {
    await this.gate()
    if (!this.can(actor, 'regional.view') && !this.can(actor, 'centres.view')) {
      throw new ApiError('You do not have permission for this action.', 'forbidden')
    }
    const followers = this.visibleFollowers(actor)
    const states = this.db.states.filter((state) => isNational(actor.role) || state.id === actor.stateId)
    return {
      states: states.map((state) => {
        const regions = this.db.regions.filter((region) => region.stateId === state.id && (isNational(actor.role) || actor.role === 'state_coordinator' || region.id === actor.regionId))
        return {
          id: state.id,
          name: state.name,
          code: state.code,
          followers: followers.filter((item) => item.stateId === state.id).length,
          regions: regions.map((region) => ({
            id: region.id,
            name: region.name,
            followers: followers.filter((item) => item.regionId === region.id).length,
            districts: this.db.districts
              .filter((district) => district.regionId === region.id && withinGeography(actor, district))
              .map((district) => ({
                id: district.id,
                name: district.name,
                followers: followers.filter((item) => item.districtId === district.id).length,
                centres: this.db.centres
                  .filter((centre) => centre.districtId === district.id)
                  .map((centre) => ({
                    id: centre.id,
                    name: centre.name,
                    code: centre.code,
                    status: centre.status,
                    city: centre.city,
                    coordinator: this.db.users.find((user) => user.id === centre.coordinatorUserId)?.name ?? 'Unassigned',
                    followers: followers.filter((item) => item.centreId === centre.id).length,
                  })),
              })),
          })),
        }
      }),
    }
  }

  async createState(actor: SessionUser, input: { name: string; code: string }) {
    await this.gate()
    this.assertCan(actor, 'regional.manage')
    if (!isNational(actor.role)) throw new ApiError('Only the central office can add a state.', 'forbidden')
    const parsed = parseInput(namedPlaceSchema, { ...input, stateId: '', regionId: '' })
    if (this.db.states.some((item) => item.name.toLowerCase() === parsed.name.toLowerCase())) throw new ApiError('This state is already recorded.', 'conflict')
    this.db.states.push({ id: uid('st'), name: parsed.name, code: parsed.code.toUpperCase() || parsed.name.slice(0, 2).toUpperCase() })
    this.audit(actor, 'Added state', 'state', parsed.name, parsed.name)
    this.persist()
  }

  async createRegion(actor: SessionUser, input: { name: string; stateId: string }) {
    await this.gate()
    this.assertCan(actor, 'regional.manage')
    const parsed = parseInput(namedPlaceSchema, { name: input.name, code: '', stateId: input.stateId, regionId: '' })
    const state = this.db.states.find((item) => item.id === parsed.stateId)
    if (!state) throw new ApiError('Select a state.', 'validation')
    this.assertScope(actor, { stateId: state.id })
    this.db.regions.push({ id: uid('rg'), stateId: state.id, name: parsed.name })
    this.audit(actor, 'Added region', 'region', parsed.name, state.name)
    this.persist()
  }

  async createDistrict(actor: SessionUser, input: { name: string; stateId: string; regionId: string }) {
    await this.gate()
    this.assertCan(actor, 'regional.manage')
    const region = this.db.regions.find((item) => item.id === input.regionId && item.stateId === input.stateId)
    if (!region) throw new ApiError('Select a region.', 'validation')
    this.assertScope(actor, { stateId: region.stateId, regionId: region.id })
    const name = input.name.trim()
    if (name.length < 2) throw new ApiError('District name is required.', 'validation')
    this.db.districts.push({ id: uid('dt'), stateId: region.stateId, regionId: region.id, name })
    this.audit(actor, 'Added district', 'district', name, region.name)
    this.persist()
  }

  async getCentre(actor: SessionUser, id: string) {
    await this.gate()
    this.assertCan(actor, 'centres.view')
    const centre = this.centre(id)
    this.assertScope(actor, centre)
    const yearFollowers = this.visibleFollowers(actor).filter((item) => item.centreId === centre.id)
    return {
      centre,
      stateName: this.stateName(centre.stateId),
      regionName: this.regionName(centre.regionId),
      districtName: this.districtName(centre.districtId),
      coordinatorName: this.db.users.find((item) => item.id === centre.coordinatorUserId)?.name ?? 'Unassigned',
      followers: yearFollowers.length,
      donations: this.db.donations.filter((item) => item.centreId === centre.id && inRange(item.date, 'year')).reduce((sum, item) => sum + item.amount, 0),
      upcomingEvents: this.db.events.filter((item) => item.centreId === centre.id && item.status === 'published' && item.startDate >= todayISO()).length,
      recentFollowers: yearFollowers
        .slice()
        .sort((a, b) => b.registrationDate.localeCompare(a.registrationDate))
        .slice(0, 6)
        .map((item) => ({ id: item.id, name: personName(item.firstName, item.lastName), status: item.status, phone: item.phone })),
    }
  }

  async createCentre(actor: SessionUser, input: unknown) {
    await this.gate()
    this.assertCan(actor, 'centres.manage')
    const parsed = parseInput(centreSchema, input)
    const district = this.db.districts.find((item) => item.id === parsed.districtId && item.regionId === parsed.regionId && item.stateId === parsed.stateId)
    if (!district) throw new ApiError('The district does not belong to the selected region.', 'validation')
    this.assertScope(actor, district)
    if (this.db.centres.some((item) => item.code.toLowerCase() === parsed.code.toLowerCase())) throw new ApiError('Centre code is already in use.', 'conflict')
    const immediate = isNational(actor.role)
    const centre: Centre = {
      id: uid('ct'),
      name: parsed.name,
      code: parsed.code.toUpperCase(),
      stateId: district.stateId,
      regionId: district.regionId,
      districtId: district.id,
      address: parsed.address,
      city: parsed.city,
      pincode: parsed.pincode,
      phone: parsed.phone,
      establishedOn: parsed.establishedOn,
      status: immediate ? 'active' : 'pending',
    }
    this.db.centres.push(centre)
    if (!immediate) {
      this.enqueue(actor, {
        type: 'centre_creation',
        title: `Open ${centre.name}`,
        description: `${centre.city} · ${centre.code}`,
        stateId: centre.stateId,
        regionId: centre.regionId,
        districtId: centre.districtId,
        centreId: centre.id,
        entityType: 'centre',
        entityId: centre.id,
      })
    }
    this.audit(actor, immediate ? 'Opened centre' : 'Requested centre', 'centre', centre.id, centre.name)
    this.persist()
    return centre
  }

  async assignCoordinator(actor: SessionUser, centreId: string, userId: string, reason: string) {
    await this.gate()
    this.assertCan(actor, 'centres.manage')
    const centre = this.centre(centreId)
    this.assertScope(actor, centre)
    const account = this.account(userId)
    if (!account.active) throw new ApiError('The selected account is inactive.', 'validation')
    if (actor.role === 'super_admin' || actor.role === 'director' || actor.role === 'central_admin') {
      this.applyCoordinator(centre.id, account.id)
      this.audit(actor, 'Assigned coordinator', 'centre', centre.id, account.name)
    } else {
      this.enqueue(actor, {
        type: 'coordinator_transfer',
        title: `Coordinator for ${centre.name}`,
        description: reason || `Assign ${account.name}`,
        stateId: centre.stateId,
        regionId: centre.regionId,
        districtId: centre.districtId,
        centreId: centre.id,
        entityType: 'centre',
        entityId: centre.id,
        payload: { userId: account.id },
      })
      this.audit(actor, 'Requested coordinator transfer', 'centre', centre.id, account.name)
    }
    this.persist()
  }

  async listRegionalReports(actor: SessionUser) {
    await this.gate()
    this.assertCan(actor, 'regional.view')
    return this.db.reports.filter((item) => withinGeography(actor, item)).sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))
  }

  async submitRegionalReport(actor: SessionUser, input: unknown) {
    await this.gate()
    this.assertCan(actor, 'regional.manage')
    const parsed = parseInput(reportNarrativeSchema, input)
    const centre = parsed.centreId ? this.centre(parsed.centreId) : undefined
    if (centre) this.assertScope(actor, centre)
    const place = {
      stateId: centre?.stateId ?? actor.stateId ?? '',
      regionId: centre?.regionId ?? actor.regionId,
      districtId: centre?.districtId ?? actor.districtId,
      centreId: centre?.id ?? actor.centreId,
    }
    const report: RegionalReport = {
      id: uid('rpt'),
      period: parsed.period,
      stateId: place.stateId || '',
      regionId: place.regionId,
      districtId: place.districtId,
      centreId: place.centreId,
      followerCount: this.visibleFollowers(actor).filter((item) => (centre ? item.centreId === centre.id : withinGeography(actor, item))).length,
      donationTotal: this.db.donations.filter((item) => (centre ? item.centreId === centre.id : withinGeography(actor, item)) && item.date.startsWith(parsed.period)).reduce((sum, item) => sum + item.amount, 0),
      narrative: parsed.narrative,
      status: 'submitted',
      submittedById: actor.id,
      submittedByName: actor.name,
      submittedAt: todayISO(),
    }
    this.db.reports.unshift(report)
    this.audit(actor, 'Submitted regional report', 'report', report.id, parsed.period)
    this.persist()
  }

  async reviewRegionalReport(actor: SessionUser, id: string) {
    await this.gate()
    if (!isNational(actor.role)) throw new ApiError('Only the central office can review a regional report.', 'forbidden')
    const report = this.db.reports.find((item) => item.id === id)
    if (!report) throw new ApiError('Report not found.', 'not_found')
    report.status = 'reviewed'
    this.audit(actor, 'Reviewed regional report', 'report', id, report.period)
    this.persist()
  }

  async listFollowers(actor: SessionUser, query: ListQuery): Promise<Page<FollowerListItem>> {
    await this.gate()
    const place = this.placeFilters(actor, query)
    const needle = query.search?.trim().toLowerCase() ?? ''
    const rows = this.visibleFollowers(actor)
      .filter((item) => matchesPlace(item, place))
      .filter((item) => !query.status || query.status === 'all' || item.status === query.status)
      .filter((item) => !needle || `${personName(item.firstName, item.lastName)} ${item.phone} ${item.email} ${item.id}`.toLowerCase().includes(needle))
      .sort((a, b) => b.registrationDate.localeCompare(a.registrationDate) || b.id.localeCompare(a.id))
      .map((item) => ({
        id: item.id,
        name: personName(item.firstName, item.lastName),
        phone: item.phone,
        email: item.email,
        status: item.status,
        registrationDate: item.registrationDate,
        centreName: this.centreName(item.centreId),
        districtName: this.districtName(item.districtId),
        stateName: this.stateName(item.stateId),
        centreId: item.centreId,
      }))
    return this.page(rows, query)
  }

  async getFollower(actor: SessionUser, id: string): Promise<FollowerProfile> {
    await this.gate()
    const follower = this.follower(id)
    if (!this.canReadFollower(actor, follower)) throw new ApiError('You do not have access to this follower.', 'forbidden')
    const family = this.db.families.find((item) => item.id === follower.familyId)
    return {
      follower,
      centreName: this.centreName(follower.centreId),
      stateName: this.stateName(follower.stateId),
      regionName: this.regionName(follower.regionId),
      districtName: this.districtName(follower.districtId),
      familyName: family?.name,
      members: family
        ? this.db.followers
            .filter((item) => item.familyId === family.id)
            .map((item) => ({ id: item.id, name: personName(item.firstName, item.lastName), relation: item.relation ?? 'Member', status: item.status, phone: item.phone }))
        : [],
      donations: this.can(actor, 'finance.view') || actor.followerId === follower.id ? this.db.donations.filter((item) => item.followerId === follower.id) : [],
      events: this.db.participants
        .filter((item) => item.followerId === follower.id)
        .map((item) => {
          const event = this.db.events.find((row) => row.id === item.eventId)
          return { eventId: item.eventId, title: event?.title ?? 'Event', date: event?.startDate ?? '', attended: item.attended }
        }),
      history: this.db.audit.filter((item) => item.entityId === follower.id).slice(0, 30),
    }
  }

  async createFollower(actor: SessionUser, input: unknown) {
    await this.gate()
    this.assertCan(actor, 'followers.create')
    const parsed = parseInput(followerSchema, input)
    return this.insertFollower(actor, parsed, actor.role === 'central_admin' || actor.role === 'director' || actor.role === 'super_admin' ? 'administration' : 'coordinator')
  }

  async selfRegister(input: unknown) {
    await this.gate()
    const parsed = parseInput(selfRegisterSchema, input)
    if (!parsed.email) throw new ApiError('Email is required for portal access.', 'validation')
    if (this.db.users.some((item) => item.email.toLowerCase() === parsed.email.toLowerCase())) throw new ApiError('An account with this email already exists.', 'conflict')
    const follower = await this.insertFollower(undefined, { ...parsed, portalAccess: false, password: '' }, 'self')
    const centre = this.centre(follower.centreId)
    this.db.users.push({
      id: uid('usr'),
      name: personName(follower.firstName, follower.lastName),
      email: parsed.email.toLowerCase(),
      passwordHash: await sha256(parsed.password),
      role: 'follower',
      active: true,
      phone: follower.phone,
      stateId: centre.stateId,
      regionId: centre.regionId,
      districtId: centre.districtId,
      centreId: centre.id,
      followerId: follower.id,
    })
    this.persist()
    return follower
  }

  private async insertFollower(actor: SessionUser | undefined, parsed: ReturnType<typeof followerSchema.parse>, source: Follower['source']) {
    const centre = this.centre(parsed.centreId)
    if (actor) this.assertScope(actor, centre)
    this.assertActiveCentre(centre)
    if (parsed.dateOfBirth > todayISO()) throw new ApiError('Date of birth cannot be in the future.', 'validation')
    const matches = this.duplicates(parsed.phone, parsed.email)
    if (matches.length && !parsed.acknowledgeDuplicate) {
      throw new ApiError('A matching follower record already exists.', 'conflict', matches.map((item) => ({
        id: item.id,
        name: personName(item.firstName, item.lastName),
        phone: item.phone,
        centreName: this.centreName(item.centreId),
      })))
    }
    let familyId = parsed.familyMode === 'existing' ? parsed.existingFamilyId : undefined
    let relation = parsed.relation || 'Member'
    if (parsed.familyMode === 'existing' && !parsed.existingFamilyId) throw new ApiError('Select a family.', 'validation')
    if (parsed.familyMode === 'new') {
      if (parsed.familyName.trim().length < 2) throw new ApiError('Family name is required.', 'validation')
      familyId = uid('fam')
      relation = 'Head'
    }
    if (actor && parsed.portalAccess) {
      if (!parsed.email || parsed.password.length < 8) throw new ApiError('Portal access needs an email and a password of at least 8 characters.', 'validation')
      if (this.db.users.some((item) => item.email.toLowerCase() === parsed.email.toLowerCase())) throw new ApiError('An account with this email already exists.', 'conflict')
    }
    this.db.counters.follower += 1
    const follower: Follower = {
      id: `SWV-${todayISO().slice(0, 4)}-${String(this.db.counters.follower).padStart(5, '0')}`,
      firstName: parsed.firstName,
      lastName: parsed.lastName,
      gender: parsed.gender,
      dateOfBirth: parsed.dateOfBirth,
      phone: parsed.phone,
      email: parsed.email.toLowerCase(),
      status: 'pending',
      registrationDate: todayISO(),
      source,
      stateId: centre.stateId,
      regionId: centre.regionId,
      districtId: centre.districtId,
      centreId: centre.id,
      addressLine1: parsed.addressLine1,
      addressLine2: parsed.addressLine2,
      city: parsed.city,
      pincode: parsed.pincode,
      occupation: parsed.occupation,
      familyId,
      relation: familyId ? relation : undefined,
      notes: parsed.notes,
    }
    if (parsed.familyMode === 'new' && familyId) this.db.families.push({ id: familyId, name: parsed.familyName.trim(), headFollowerId: follower.id })
    this.db.followers.unshift(follower)
    const requester: SessionUser = actor ?? {
      id: 'system',
      name: 'Self registration',
      email: parsed.email,
      role: 'follower',
    }
    this.enqueue(requester, {
      type: 'follower_verification',
      title: `Verify ${personName(follower.firstName, follower.lastName)}`,
      description: follower.id,
      stateId: follower.stateId,
      regionId: follower.regionId,
      districtId: follower.districtId,
      centreId: follower.centreId,
      entityType: 'follower',
      entityId: follower.id,
    })
    if (actor && parsed.portalAccess) await this.addPortalUser(follower, parsed.password)
    this.audit(requester, 'Follower registered', 'follower', follower.id, follower.id)
    this.persist()
    return follower
  }

  private async addPortalUser(follower: Follower, password: string) {
    this.db.users.push({
      id: uid('usr'),
      name: personName(follower.firstName, follower.lastName),
      email: follower.email,
      passwordHash: await sha256(password),
      role: 'follower',
      active: true,
      phone: follower.phone,
      stateId: follower.stateId,
      regionId: follower.regionId,
      districtId: follower.districtId,
      centreId: follower.centreId,
      followerId: follower.id,
    })
    this.persist()
  }

  async updateFollower(actor: SessionUser, id: string, input: unknown) {
    await this.gate()
    const follower = this.follower(id)
    const parsed = parseInput(profileUpdateSchema, input)
    if (actor.role === 'follower') {
      if (actor.followerId !== follower.id) throw new ApiError('You can update only your own profile.', 'forbidden')
      this.enqueue(actor, {
        type: 'profile_update',
        title: `Profile update · ${personName(follower.firstName, follower.lastName)}`,
        description: 'Contact and address update',
        stateId: follower.stateId,
        regionId: follower.regionId,
        districtId: follower.districtId,
        centreId: follower.centreId,
        entityType: 'follower',
        entityId: follower.id,
        payload: parsed,
      })
      this.audit(actor, 'Requested profile update', 'follower', follower.id, follower.id)
      this.persist()
      return
    }
    this.assertCan(actor, 'followers.update')
    this.assertScope(actor, follower)
    const matches = this.duplicates(parsed.phone, parsed.email, follower.id)
    if (matches.length) throw new ApiError(`This mobile or email is already used by ${matches[0]!.id}.`, 'conflict')
    Object.assign(follower, parsed)
    this.audit(actor, 'Updated follower', 'follower', follower.id, follower.id)
    this.persist()
  }

  async setFollowerStatus(actor: SessionUser, id: string, status: FollowerStatus) {
    await this.gate()
    this.assertCan(actor, 'followers.verify')
    const follower = this.follower(id)
    this.assertScope(actor, follower)
    follower.status = status
    if (status === 'verified' || status === 'rejected') this.closePending(follower.id, status === 'verified' ? 'approved' : 'rejected', actor)
    this.audit(actor, `Marked follower ${status}`, 'follower', follower.id, follower.id)
    this.persist()
  }

  async requestTransfer(actor: SessionUser, id: string, centreId: string, reason: string) {
    await this.gate()
    const follower = this.follower(id)
    const allowed = actor.followerId === follower.id || (this.can(actor, 'followers.update') && withinGeography(actor, follower))
    if (!allowed) throw new ApiError('You cannot transfer this follower.', 'forbidden')
    const centre = this.centre(centreId)
    this.assertActiveCentre(centre)
    if (reason.trim().length < 8) throw new ApiError('Please describe the reason for transfer.', 'validation')
    this.enqueue(actor, {
      type: 'follower_transfer',
      title: `Transfer ${personName(follower.firstName, follower.lastName)}`,
      description: reason.trim(),
      stateId: follower.stateId,
      regionId: follower.regionId,
      districtId: follower.districtId,
      centreId: follower.centreId,
      entityType: 'follower',
      entityId: follower.id,
      payload: { centreId: centre.id },
    })
    this.audit(actor, 'Requested follower transfer', 'follower', follower.id, centre.name)
    this.persist()
  }

  async listFamilies(actor: SessionUser) {
    await this.gate()
    const visible = new Set(this.visibleFollowers(actor).map((item) => item.familyId))
    return this.db.families.filter((item) => visible.has(item.id)).map((item) => ({ id: item.id, name: item.name }))
  }

  async linkFamilyMember(actor: SessionUser, familyId: string, followerId: string, relation: string) {
    await this.gate()
    this.assertCan(actor, 'followers.update')
    const family = this.db.families.find((item) => item.id === familyId)
    if (!family) throw new ApiError('Family not found.', 'not_found')
    const follower = this.follower(followerId)
    this.assertScope(actor, follower)
    if (follower.familyId && follower.familyId !== familyId) throw new ApiError('This follower already belongs to another family.', 'conflict')
    follower.familyId = familyId
    follower.relation = relation.trim() || 'Member'
    this.audit(actor, 'Linked family member', 'follower', follower.id, family.name)
    this.persist()
  }

  async listDonations(actor: SessionUser, query: ListQuery) {
    await this.gate()
    this.assertCan(actor, 'finance.view')
    const place = this.placeFilters(actor, query)
    const needle = query.search?.trim().toLowerCase() ?? ''
    const rows = this.db.donations
      .filter((item) => withinGeography(actor, item) && matchesPlace(item, place))
      .filter((item) => !needle || `${item.donorName} ${item.receiptNo}`.toLowerCase().includes(needle))
      .sort((a, b) => b.date.localeCompare(a.date))
      .map((item) => ({ ...item, centreName: this.centreName(item.centreId) }))
    return this.page(rows, query)
  }

  async createDonation(actor: SessionUser, input: unknown) {
    await this.gate()
    this.assertCan(actor, 'finance.donate')
    const parsed = parseInput(donationSchema, input)
    const centre = this.centre(parsed.centreId)
    this.assertScope(actor, centre)
    this.db.counters.receipt += 1
    const donation: Donation = {
      id: uid('don'),
      receiptNo: `RCPT-${parsed.date.slice(0, 4)}-${this.db.counters.receipt}`,
      date: parsed.date,
      followerId: parsed.followerId || undefined,
      donorName: parsed.donorName,
      centreId: centre.id,
      stateId: centre.stateId,
      regionId: centre.regionId,
      districtId: centre.districtId,
      amount: parsed.amount,
      mode: parsed.mode,
      purpose: parsed.purpose,
      incomeAccount: 'Donations',
      status: 'recorded',
      receivedBy: actor.name,
    }
    this.db.donations.unshift(donation)
    this.audit(actor, 'Recorded donation', 'donation', donation.id, donation.receiptNo)
    this.persist()
    return donation
  }

  async listExpenses(actor: SessionUser, query: ListQuery) {
    await this.gate()
    this.assertCan(actor, 'finance.view')
    const place = this.placeFilters(actor, query)
    const rows = this.db.expenses
      .filter((item) => withinGeography(actor, item) && matchesPlace(item, place) && this.seesDepartment(actor, item.department))
      .filter((item) => !query.status || query.status === 'all' || item.status === query.status)
      .sort((a, b) => b.date.localeCompare(a.date))
      .map((item) => ({ ...item, centreName: this.centreName(item.centreId) }))
    return this.page(rows, query)
  }

  async createExpense(actor: SessionUser, input: unknown) {
    await this.gate()
    this.assertCan(actor, 'finance.expense')
    const parsed = parseInput(expenseSchema, input)
    const centre = this.centre(parsed.centreId)
    this.assertScope(actor, centre)
    if (!this.seesDepartment(actor, parsed.department)) throw new ApiError('You can submit expenses only for your department.', 'forbidden')
    this.db.counters.expense += 1
    const expense: Expense = {
      id: uid('exp'),
      voucherNo: `EXP-${this.db.counters.expense}`,
      date: parsed.date,
      centreId: centre.id,
      stateId: centre.stateId,
      regionId: centre.regionId,
      districtId: centre.districtId,
      department: parsed.department,
      category: parsed.category,
      amount: parsed.amount,
      description: parsed.description,
      status: 'pending',
      requestedById: actor.id,
      requestedByName: actor.name,
      expenseAccount: 'Institutional Expenses',
    }
    this.db.expenses.unshift(expense)
    this.enqueue(actor, {
      type: 'expense',
      title: `${expense.voucherNo} · ${expense.category}`,
      description: expense.description,
      stateId: centre.stateId,
      regionId: centre.regionId,
      districtId: centre.districtId,
      centreId: centre.id,
      entityType: 'expense',
      entityId: expense.id,
    })
    this.audit(actor, 'Submitted expense', 'expense', expense.id, expense.voucherNo)
    this.persist()
  }

  async listEmployees(actor: SessionUser, query: ListQuery) {
    await this.gate()
    this.assertCan(actor, 'hr.view')
    const place = this.placeFilters(actor, query)
    const needle = query.search?.trim().toLowerCase() ?? ''
    let rows = this.db.employees.filter((item) => withinGeography(actor, item) && matchesPlace(item, place) && this.seesDepartment(actor, item.department))
    if (actor.role === 'employee') rows = rows.filter((item) => item.id === actor.employeeId)
    const mapped = rows
      .filter((item) => !needle || `${item.name} ${item.code} ${item.designation}`.toLowerCase().includes(needle))
      .filter((item) => !query.status || query.status === 'all' || item.status === query.status)
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((item) => ({ ...item, centreName: this.centreName(item.centreId) }))
    return this.page(mapped, query)
  }

  async getEmployee(actor: SessionUser, id: string): Promise<EmployeeDetail> {
    await this.gate()
    this.assertCan(actor, 'hr.view')
    const employee = this.db.employees.find((item) => item.id === id)
    if (!employee) throw new ApiError('Employee not found.', 'not_found')
    if (actor.role === 'employee' && actor.employeeId !== employee.id) throw new ApiError('You can view only your own employment record.', 'forbidden')
    this.assertScope(actor, employee)
    return {
      employee,
      centreName: this.centreName(employee.centreId),
      attendance: this.db.attendance.filter((item) => item.employeeId === employee.id).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 30),
      leaves: this.db.leaves.filter((item) => item.employeeId === employee.id),
    }
  }

  async createEmployee(actor: SessionUser, input: unknown) {
    await this.gate()
    this.assertCan(actor, 'hr.manage')
    const parsed = parseInput(employeeSchema, input)
    const centre = this.centre(parsed.centreId)
    this.assertScope(actor, centre)
    this.db.counters.employee += 1
    const employee: Employee = {
      id: uid('emp'),
      code: `EMP-${this.db.counters.employee}`,
      name: parsed.name,
      gender: parsed.gender,
      phone: parsed.phone,
      email: parsed.email.toLowerCase(),
      department: parsed.department,
      designation: parsed.designation,
      centreId: centre.id,
      stateId: centre.stateId,
      regionId: centre.regionId,
      districtId: centre.districtId,
      joiningDate: parsed.joiningDate,
      status: 'active',
    }
    this.db.employees.push(employee)
    this.audit(actor, 'Added employee', 'employee', employee.id, employee.code)
    this.persist()
  }

  async listAttendance(actor: SessionUser, date: string) {
    await this.gate()
    this.assertCan(actor, 'hr.view')
    return this.db.employees
      .filter((item) => withinGeography(actor, item) && item.status !== 'inactive' && (actor.role !== 'employee' || item.id === actor.employeeId))
      .map((item) => ({
        employeeId: item.id,
        name: item.name,
        department: item.department,
        centreName: this.centreName(item.centreId),
        status: this.db.attendance.find((row) => row.employeeId === item.id && row.date === date)?.status ?? 'unmarked',
      }))
  }

  async markAttendance(actor: SessionUser, employeeId: string, date: string, status: AttendanceRecord['status']) {
    await this.gate()
    const employee = this.db.employees.find((item) => item.id === employeeId)
    if (!employee) throw new ApiError('Employee not found.', 'not_found')
    this.assertScope(actor, employee)
    if (!this.can(actor, 'hr.manage') && actor.role !== 'local_centre_coordinator') throw new ApiError('You cannot mark attendance.', 'forbidden')
    const existing = this.db.attendance.find((item) => item.employeeId === employeeId && item.date === date)
    if (existing) existing.status = status
    else this.db.attendance.push({ id: uid('att'), employeeId, centreId: employee.centreId, date, status })
    this.audit(actor, 'Marked attendance', 'employee', employeeId, `${date} ${status}`)
    this.persist()
  }

  async listLeave(actor: SessionUser) {
    await this.gate()
    return this.db.leaves
      .filter((item) => (actor.role === 'employee' ? item.employeeId === actor.employeeId : withinGeography(actor, item)))
      .map((item) => ({ ...item, employeeName: this.db.employees.find((employee) => employee.id === item.employeeId)?.name ?? 'Employee' }))
      .sort((a, b) => b.fromDate.localeCompare(a.fromDate))
  }

  async createLeave(actor: SessionUser, input: unknown) {
    await this.gate()
    const parsed = parseInput(leaveSchema, input)
    const employee = this.db.employees.find((item) => item.id === parsed.employeeId)
    if (!employee) throw new ApiError('Employee not found.', 'not_found')
    const own = actor.employeeId === employee.id
    if (!own && !this.can(actor, 'hr.manage') && actor.role !== 'local_centre_coordinator') throw new ApiError('You cannot request leave for this employee.', 'forbidden')
    this.assertScope(actor, employee)
    if (parsed.toDate < parsed.fromDate) throw new ApiError('The end date is before the start date.', 'validation')
    const leave: LeaveRequest = {
      id: uid('lev'),
      employeeId: employee.id,
      centreId: employee.centreId,
      stateId: employee.stateId,
      regionId: employee.regionId,
      districtId: employee.districtId,
      type: parsed.type,
      fromDate: parsed.fromDate,
      toDate: parsed.toDate,
      days: daySpan(parsed.fromDate, parsed.toDate),
      reason: parsed.reason,
      status: 'pending',
      requestedById: actor.id,
    }
    this.db.leaves.unshift(leave)
    this.enqueue(actor, {
      type: 'leave',
      title: `Leave · ${employee.name}`,
      description: parsed.reason,
      stateId: employee.stateId,
      regionId: employee.regionId,
      districtId: employee.districtId,
      centreId: employee.centreId,
      entityType: 'leave',
      entityId: leave.id,
    })
    this.audit(actor, 'Requested leave', 'leave', leave.id, employee.name)
    this.persist()
  }

  async listHolidays(actor: SessionUser) {
    await this.gate()
    this.assertCan(actor, 'hr.view')
    return this.db.holidays.filter((item) => !item.centreId || item.centreId === actor.centreId || isNational(actor.role)).sort((a, b) => a.date.localeCompare(b.date))
  }

  async createHoliday(actor: SessionUser, input: unknown) {
    await this.gate()
    this.assertCan(actor, 'hr.manage')
    const parsed = parseInput(holidaySchema, input)
    const holiday: Holiday = { id: uid('hol'), name: parsed.name, date: parsed.date }
    this.db.holidays.push(holiday)
    this.audit(actor, 'Added holiday', 'holiday', holiday.id, parsed.name)
    this.persist()
  }

  async listEvents(actor: SessionUser, query: ListQuery) {
    await this.gate()
    const place = this.placeFilters(actor, query)
    const needle = query.search?.trim().toLowerCase() ?? ''
    const rows = this.visibleEvents(actor)
      .filter((item) => matchesPlace(item, place))
      .filter((item) => !query.status || query.status === 'all' || item.status === query.status)
      .filter((item) => !needle || item.title.toLowerCase().includes(needle))
      .sort((a, b) => b.startDate.localeCompare(a.startDate))
      .map((item) => ({ ...item, centreName: this.centreName(item.centreId), registered: this.db.participants.filter((participant) => participant.eventId === item.id).length }))
    return this.page(rows, query)
  }

  async getEvent(actor: SessionUser, id: string): Promise<EventDetail> {
    await this.gate()
    const event = this.db.events.find((item) => item.id === id)
    if (!event || !this.visibleEvents(actor).some((item) => item.id === id)) throw new ApiError('Event not found.', 'not_found')
    return {
      event,
      centreName: this.centreName(event.centreId),
      participants: this.db.participants.filter((item) => item.eventId === event.id),
    }
  }

  async createEvent(actor: SessionUser, input: unknown) {
    await this.gate()
    this.assertCan(actor, 'events.manage')
    const parsed = parseInput(eventSchema, input)
    const centre = this.centre(parsed.centreId)
    this.assertScope(actor, centre)
    if (parsed.endDate < parsed.startDate) throw new ApiError('The end date is before the start date.', 'validation')
    const event: InstitutionalEvent = {
      id: uid('evt'),
      title: parsed.title,
      category: parsed.category,
      description: parsed.description,
      centreId: centre.id,
      stateId: centre.stateId,
      regionId: centre.regionId,
      districtId: centre.districtId,
      venue: parsed.venue,
      startDate: parsed.startDate,
      endDate: parsed.endDate,
      capacity: parsed.capacity,
      status: parsed.status,
      coordinatorName: parsed.coordinatorName,
    }
    this.db.events.unshift(event)
    this.audit(actor, 'Created event', 'event', event.id, event.title)
    this.persist()
    return event
  }

  async registerForEvent(actor: SessionUser, eventId: string, input: { name: string; phone: string }) {
    await this.gate()
    this.assertCan(actor, 'events.register')
    const event = this.db.events.find((item) => item.id === eventId)
    if (!event || event.status !== 'published') throw new ApiError('This event is not open for registration.', 'validation')
    const registered = this.db.participants.filter((item) => item.eventId === event.id)
    if (registered.length >= event.capacity) throw new ApiError('This event is full.', 'conflict')
    let name = input.name.trim()
    let phone = input.phone.trim()
    let followerId = actor.followerId
    if (actor.role === 'follower' && actor.followerId) {
      const follower = this.follower(actor.followerId)
      name = personName(follower.firstName, follower.lastName)
      phone = follower.phone
      followerId = follower.id
    }
    if (name.length < 2 || !/^[6-9]\d{9}$/.test(phone)) throw new ApiError('Enter the participant name and a valid mobile number.', 'validation')
    if (registered.some((item) => item.phone === phone || (followerId && item.followerId === followerId))) throw new ApiError('This participant is already registered.', 'conflict')
    this.db.participants.push({ id: uid('prt'), eventId: event.id, followerId, name, phone, registeredAt: todayISO(), attended: false })
    this.audit(actor, 'Registered participant', 'event', event.id, name)
    this.persist()
  }

  async setEventAttendance(actor: SessionUser, participantId: string, attended: boolean) {
    await this.gate()
    this.assertCan(actor, 'events.manage')
    const participant = this.db.participants.find((item) => item.id === participantId)
    if (!participant) throw new ApiError('Participant not found.', 'not_found')
    const event = this.db.events.find((item) => item.id === participant.eventId)
    if (!event) throw new ApiError('Event not found.', 'not_found')
    this.assertScope(actor, event)
    participant.attended = attended
    this.persist()
  }

  async listVolunteers(actor: SessionUser, query: ListQuery) {
    await this.gate()
    this.assertCan(actor, 'volunteers.view')
    const place = this.placeFilters(actor, query)
    const needle = query.search?.trim().toLowerCase() ?? ''
    let rows = this.db.volunteers.filter((item) => withinGeography(actor, item) && matchesPlace(item, place))
    if (actor.role === 'volunteer') rows = rows.filter((item) => item.id === actor.volunteerId)
    const mapped = rows
      .filter((item) => !needle || `${item.name} ${item.phone} ${item.skills.join(' ')}`.toLowerCase().includes(needle))
      .map((item) => ({ ...item, centreName: this.centreName(item.centreId) }))
    return this.page(mapped, query)
  }

  async createVolunteer(actor: SessionUser, input: unknown) {
    await this.gate()
    this.assertCan(actor, 'volunteers.manage')
    const parsed = parseInput(volunteerSchema, input)
    const centre = this.centre(parsed.centreId)
    this.assertScope(actor, centre)
    const volunteer: Volunteer = {
      id: uid('vol'),
      name: parsed.name,
      phone: parsed.phone,
      email: parsed.email.toLowerCase(),
      skills: parsed.skills.split(',').map((item) => item.trim()).filter(Boolean),
      interests: parsed.interests,
      availability: parsed.availability,
      centreId: centre.id,
      stateId: centre.stateId,
      regionId: centre.regionId,
      districtId: centre.districtId,
      status: 'active',
      joinedOn: todayISO(),
    }
    this.db.volunteers.unshift(volunteer)
    this.audit(actor, 'Registered volunteer', 'volunteer', volunteer.id, volunteer.name)
    this.persist()
  }

  async assignVolunteer(actor: SessionUser, input: { volunteerId: string; eventId: string; role: string }) {
    await this.gate()
    this.assertCan(actor, 'volunteers.manage')
    const volunteer = this.db.volunteers.find((item) => item.id === input.volunteerId)
    const event = this.db.events.find((item) => item.id === input.eventId)
    if (!volunteer || !event) throw new ApiError('Select a volunteer and an event.', 'validation')
    this.assertScope(actor, volunteer)
    if (!input.role.trim()) throw new ApiError('Assignment role is required.', 'validation')
    this.db.assignments.push({ id: uid('asg'), volunteerId: volunteer.id, eventId: event.id, role: input.role.trim(), status: 'assigned' })
    this.audit(actor, 'Assigned volunteer', 'volunteer', volunteer.id, event.title)
    this.persist()
  }

  async listVolunteerAssignments(actor: SessionUser, volunteerId: string) {
    await this.gate()
    const volunteer = this.db.volunteers.find((item) => item.id === volunteerId)
    if (!volunteer || !withinGeography(actor, volunteer)) return []
    if (actor.role === 'volunteer' && actor.volunteerId !== volunteer.id) return []
    return this.db.assignments
      .filter((item) => item.volunteerId === volunteerId)
      .map((item) => ({ ...item, event: this.db.events.find((event) => event.id === item.eventId)?.title ?? 'Event' }))
  }

  async listRooms(actor: SessionUser, centreId?: string) {
    await this.gate()
    this.assertCan(actor, 'campus.view')
    return this.db.rooms.filter((room) => {
      const centre = this.centre(room.centreId)
      return withinGeography(actor, centre) && (!centreId || room.centreId === centreId)
    })
  }

  async checkIn(actor: SessionUser, roomId: string, input: unknown) {
    await this.gate()
    this.assertCan(actor, 'campus.manage')
    const parsed = parseInput(checkInSchema, input)
    const room = this.room(actor, roomId)
    if (room.status === 'occupied') throw new ApiError('This room is already occupied.', 'conflict')
    room.status = 'occupied'
    room.occupantName = parsed.occupantName
    room.purpose = parsed.purpose
    room.checkIn = todayISO()
    room.checkOut = parsed.checkOut
    this.audit(actor, 'Checked in guest', 'room', room.id, parsed.occupantName)
    this.persist()
  }

  async checkOut(actor: SessionUser, roomId: string) {
    await this.gate()
    this.assertCan(actor, 'campus.manage')
    const room = this.room(actor, roomId)
    room.status = 'available'
    room.occupantName = ''
    room.purpose = ''
    room.checkIn = undefined
    room.checkOut = undefined
    this.audit(actor, 'Checked out guest', 'room', room.id, room.number)
    this.persist()
  }

  private room(actor: SessionUser, roomId: string) {
    const room = this.db.rooms.find((item) => item.id === roomId)
    if (!room) throw new ApiError('Room not found.', 'not_found')
    this.assertScope(actor, this.centre(room.centreId))
    return room
  }

  async listMeals(actor: SessionUser, centreId?: string) {
    await this.gate()
    this.assertCan(actor, 'campus.view')
    return this.db.meals.filter((meal) => {
      const centre = this.db.centres.find((item) => item.id === meal.centreId)
      return centre && withinGeography(actor, centre) && (!centreId || meal.centreId === centreId)
    }).sort((a, b) => a.date.localeCompare(b.date) || a.meal.localeCompare(b.meal))
  }

  async saveMeal(actor: SessionUser, input: unknown & { centreId: string; id?: string }) {
    await this.gate()
    this.assertCan(actor, 'campus.manage')
    const parsed = parseInput(mealSchema, input)
    const centre = this.centre(input.centreId)
    this.assertScope(actor, centre)
    if (input.id) {
      const meal = this.db.meals.find((item) => item.id === input.id)
      if (!meal) throw new ApiError('Meal plan not found.', 'not_found')
      Object.assign(meal, parsed)
    } else {
      const meal: MealPlan = { id: uid('mel'), centreId: centre.id, ...parsed }
      this.db.meals.push(meal)
    }
    this.audit(actor, 'Updated meal plan', 'meal', centre.id, `${parsed.date} ${parsed.meal}`)
    this.persist()
  }

  async listMaintenance(actor: SessionUser) {
    await this.gate()
    this.assertCan(actor, 'campus.view')
    return this.db.maintenance.filter((item) => withinGeography(actor, { stateId: item.stateId, centreId: item.centreId })).sort((a, b) => b.reportedOn.localeCompare(a.reportedOn))
  }

  async createMaintenance(actor: SessionUser, input: unknown) {
    await this.gate()
    if (!this.can(actor, 'campus.view') && !this.can(actor, 'campus.manage')) throw new ApiError('You cannot raise a maintenance request.', 'forbidden')
    const parsed = parseInput(maintenanceSchema, input)
    const centre = this.centre(parsed.centreId)
    this.assertScope(actor, centre)
    const request: MaintenanceRequest = {
      id: uid('mnt'),
      centreId: centre.id,
      stateId: centre.stateId,
      asset: parsed.asset,
      description: parsed.description,
      priority: parsed.priority,
      status: 'open',
      reportedOn: todayISO(),
      reportedBy: actor.name,
    }
    this.db.maintenance.unshift(request)
    this.audit(actor, 'Reported maintenance', 'maintenance', request.id, parsed.asset)
    this.persist()
  }

  async updateMaintenance(actor: SessionUser, id: string, status: MaintenanceRequest['status']) {
    await this.gate()
    this.assertCan(actor, 'campus.manage')
    const request = this.db.maintenance.find((item) => item.id === id)
    if (!request) throw new ApiError('Request not found.', 'not_found')
    this.assertScope(actor, { stateId: request.stateId, centreId: request.centreId })
    request.status = status
    this.audit(actor, 'Updated maintenance', 'maintenance', id, status)
    this.persist()
  }

  async listItems(actor: SessionUser, query: ListQuery) {
    await this.gate()
    this.assertCan(actor, 'inventory.view')
    const place = this.placeFilters(actor, query)
    const needle = query.search?.trim().toLowerCase() ?? ''
    const rows = this.db.items
      .filter((item) => withinGeography(actor, item) && matchesPlace(item, place))
      .filter((item) => !needle || `${item.name} ${item.sku}`.toLowerCase().includes(needle))
      .map((item) => ({ ...item, centreName: this.centreName(item.centreId) }))
    return this.page(rows, query)
  }

  async saveItem(actor: SessionUser, input: unknown) {
    await this.gate()
    this.assertCan(actor, 'inventory.manage')
    const parsed = parseInput(itemSchema, input)
    const centre = this.centre(parsed.centreId)
    this.assertScope(actor, centre)
    const item: InventoryItem = {
      id: uid('itm'),
      sku: parsed.sku.toUpperCase(),
      name: parsed.name,
      category: parsed.category,
      unit: parsed.unit,
      quantity: parsed.quantity,
      reorderLevel: parsed.reorderLevel,
      centreId: centre.id,
      stateId: centre.stateId,
      regionId: centre.regionId,
      districtId: centre.districtId,
    }
    this.db.items.push(item)
    this.db.movements.push({ id: uid('mov'), itemId: item.id, centreId: centre.id, type: 'in', quantity: item.quantity, date: todayISO(), note: 'Item created' })
    this.audit(actor, 'Added inventory item', 'item', item.id, item.sku)
    this.persist()
  }

  async adjustStock(actor: SessionUser, itemId: string, direction: 'in' | 'out', quantity: number, note: string) {
    await this.gate()
    this.assertCan(actor, 'inventory.manage')
    const item = this.db.items.find((row) => row.id === itemId)
    if (!item) throw new ApiError('Item not found.', 'not_found')
    this.assertScope(actor, item)
    if (quantity <= 0) throw new ApiError('Quantity must be greater than zero.', 'validation')
    const next = direction === 'in' ? item.quantity + quantity : item.quantity - quantity
    if (next < 0) throw new ApiError('Stock cannot fall below zero.', 'validation')
    item.quantity = next
    this.db.movements.unshift({ id: uid('mov'), itemId: item.id, centreId: item.centreId, type: direction === 'in' ? 'in' : 'out', quantity, date: todayISO(), note })
    this.audit(actor, 'Adjusted stock', 'item', item.id, `${direction} ${quantity}`)
    this.persist()
  }

  async transferStock(actor: SessionUser, itemId: string, quantity: number, toCentreId: string, note: string) {
    await this.gate()
    this.assertCan(actor, 'inventory.manage')
    const item = this.db.items.find((row) => row.id === itemId)
    if (!item) throw new ApiError('Item not found.', 'not_found')
    this.assertScope(actor, item)
    const destination = this.centre(toCentreId)
    if (item.quantity < quantity || quantity <= 0) throw new ApiError('Transfer quantity is not available.', 'validation')
    item.quantity -= quantity
    let target = this.db.items.find((row) => row.sku === item.sku && row.centreId === destination.id)
    if (!target) {
      target = { ...item, id: uid('itm'), centreId: destination.id, stateId: destination.stateId, regionId: destination.regionId, districtId: destination.districtId, quantity: 0 }
      this.db.items.push(target)
    }
    target.quantity += quantity
    this.db.movements.unshift({ id: uid('mov'), itemId: item.id, centreId: item.centreId, toCentreId: destination.id, type: 'transfer', quantity, date: todayISO(), note: note || `To ${destination.name}` })
    this.audit(actor, 'Transferred stock', 'item', item.id, destination.name)
    this.persist()
  }

  async listPurchases(actor: SessionUser) {
    await this.gate()
    this.assertCan(actor, 'procurement.view')
    return this.db.purchases.filter((item) => withinGeography(actor, item)).sort((a, b) => b.date.localeCompare(a.date))
  }

  async createPurchase(actor: SessionUser, input: unknown) {
    await this.gate()
    this.assertCan(actor, 'procurement.create')
    const parsed = parseInput(purchaseSchema, input)
    const centre = this.centre(parsed.centreId)
    this.assertScope(actor, centre)
    this.db.counters.purchase += 1
    const purchase: PurchaseRequest = {
      id: uid('pur'),
      requestNo: `PR-${this.db.counters.purchase}`,
      date: todayISO(),
      centreId: centre.id,
      stateId: centre.stateId,
      regionId: centre.regionId,
      districtId: centre.districtId,
      itemName: parsed.itemName,
      quantity: parsed.quantity,
      unit: parsed.unit,
      estimatedAmount: parsed.estimatedAmount,
      supplier: parsed.supplier,
      justification: parsed.justification,
      status: 'pending',
      requestedById: actor.id,
      requestedByName: actor.name,
    }
    this.db.purchases.unshift(purchase)
    this.enqueue(actor, {
      type: 'purchase',
      title: `${purchase.requestNo} · ${purchase.itemName}`,
      description: purchase.justification,
      stateId: centre.stateId,
      regionId: centre.regionId,
      districtId: centre.districtId,
      centreId: centre.id,
      entityType: 'purchase',
      entityId: purchase.id,
    })
    this.audit(actor, 'Raised purchase request', 'purchase', purchase.id, purchase.requestNo)
    this.persist()
  }

  async receivePurchase(actor: SessionUser, id: string) {
    await this.gate()
    this.assertCan(actor, 'inventory.manage')
    const purchase = this.db.purchases.find((item) => item.id === id)
    if (!purchase) throw new ApiError('Purchase request not found.', 'not_found')
    if (purchase.status !== 'approved') throw new ApiError('Only an approved request can be received.', 'validation')
    this.assertScope(actor, purchase)
    const centre = this.centre(purchase.centreId)
    let item = this.db.items.find((row) => row.centreId === centre.id && row.name.toLowerCase() === purchase.itemName.toLowerCase())
    if (!item) {
      item = {
        id: uid('itm'),
        sku: `PR-${purchase.requestNo}`,
        name: purchase.itemName,
        category: 'Purchase',
        unit: purchase.unit,
        quantity: 0,
        reorderLevel: 0,
        centreId: centre.id,
        stateId: centre.stateId,
        regionId: centre.regionId,
        districtId: centre.districtId,
      }
      this.db.items.push(item)
    }
    item.quantity += purchase.quantity
    purchase.status = 'received'
    this.db.movements.unshift({ id: uid('mov'), itemId: item.id, centreId: centre.id, type: 'in', quantity: purchase.quantity, date: todayISO(), note: purchase.requestNo })
    this.audit(actor, 'Received goods', 'purchase', purchase.id, purchase.requestNo)
    this.persist()
  }

  async listApprovals(actor: SessionUser, status?: string) {
    await this.gate()
    return this.db.approvals
      .filter((item) => {
        if (status && status !== 'all' && item.status !== status) return false
        if (item.requestedById === actor.id) return true
        return this.canDecide(actor, item, false)
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  }

  async decideApproval(actor: SessionUser, id: string, decision: 'approved' | 'rejected', comment: string) {
    await this.gate()
    const approval = this.db.approvals.find((item) => item.id === id)
    if (!approval) throw new ApiError('Approval not found.', 'not_found')
    if (approval.status !== 'pending') throw new ApiError('This request has already been decided.', 'conflict')
    if (approval.requestedById === actor.id) throw new ApiError('You cannot decide your own request.', 'forbidden')
    if (!this.canDecide(actor, approval, true)) throw new ApiError('Your role cannot decide this request.', 'forbidden')
    if (decision === 'approved') this.applyApproval(approval)
    else this.rejectEntity(approval)
    approval.status = decision
    approval.decidedAt = new Date().toISOString()
    approval.decidedByName = actor.name
    approval.comment = comment
    this.db.notifications.unshift({
      id: uid('ntf'),
      userId: approval.requestedById,
      title: `${approval.title} ${decision}`,
      body: comment || `Decided by ${actor.name}`,
      href: '/approvals',
      read: false,
      createdAt: approval.decidedAt,
    })
    this.audit(actor, `${decision === 'approved' ? 'Approved' : 'Rejected'} request`, approval.entityType, approval.entityId, approval.title)
    this.persist()
  }

  async listAudit(actor: SessionUser, query: ListQuery) {
    await this.gate()
    this.assertCan(actor, 'audit.view')
    const needle = query.search?.trim().toLowerCase() ?? ''
    const rows = this.db.audit.filter((item) => !needle || `${item.action} ${item.actorName} ${item.details}`.toLowerCase().includes(needle))
    return this.page(rows, query)
  }

  async getReport(actor: SessionUser, id: ReportId, filters: DashboardFilters & { department: string }): Promise<ReportResult> {
    await this.gate()
    const finance = id === 'donations' || id === 'expenses'
    const people = id === 'employees' || id === 'attendance'
    if (finance && !this.can(actor, 'reports.finance') && !this.can(actor, 'finance.view')) throw new ApiError('You do not have access to financial reports.', 'forbidden')
    if (people && !this.can(actor, 'reports.hr') && !this.can(actor, 'hr.manage')) throw new ApiError('You do not have access to HR reports.', 'forbidden')
    if (!finance && !people && !this.can(actor, 'reports.view')) throw new ApiError('You do not have access to this report.', 'forbidden')
    const place = effectivePlace(actor, filters)
    const followers = this.visibleFollowers(actor).filter((item) => matchesPlace(item, place) && inRange(item.registrationDate, filters.range))
    if (id === 'followers') {
      return {
        title: 'Follower registrations',
        columns: [
          { key: 'id', header: 'Follower ID' },
          { key: 'name', header: 'Name' },
          { key: 'phone', header: 'Mobile' },
          { key: 'centre', header: 'Centre' },
          { key: 'district', header: 'District' },
          { key: 'status', header: 'Status' },
          { key: 'date', header: 'Registered', kind: 'date' },
        ],
        rows: followers.map((item) => ({ id: item.id, name: personName(item.firstName, item.lastName), phone: item.phone, centre: this.centreName(item.centreId), district: this.districtName(item.districtId), status: item.status, date: item.registrationDate })),
      }
    }
    if (id === 'followers-state' || id === 'followers-district' || id === 'followers-centre') {
      const grouped = id === 'followers-state' ? this.counts(followers, (item) => item.stateId, (key) => this.stateName(key)) : id === 'followers-district' ? this.counts(followers, (item) => item.districtId, (key) => this.districtName(key)) : this.counts(followers, (item) => item.centreId, (key) => this.centreName(key))
      return { title: id === 'followers-state' ? 'State-wise followers' : id === 'followers-district' ? 'District-wise followers' : 'Centre-wise followers', columns: [{ key: 'name', header: 'Name' }, { key: 'value', header: 'Followers', kind: 'number' }], rows: grouped }
    }
    if (id === 'registration-trend') return { title: 'Monthly registration trend', columns: [{ key: 'month', header: 'Month' }, { key: 'value', header: 'Registrations', kind: 'number' }], rows: this.trend(this.visibleFollowers(actor).filter((item) => matchesPlace(item, place))) }
    if (id === 'regional-performance') {
      return {
        title: 'Regional performance',
        columns: [
          { key: 'name', header: 'Centre' },
          { key: 'followers', header: 'Followers', kind: 'number' },
          { key: 'donations', header: 'Donations', kind: 'money' },
          { key: 'events', header: 'Published events', kind: 'number' },
        ],
        rows: this.db.centres.filter((item) => item.status === 'active' && withinGeography(actor, item) && matchesPlace(item, place)).map((item) => ({
          name: item.name,
          followers: this.visibleFollowers(actor).filter((follower) => follower.centreId === item.id).length,
          donations: this.db.donations.filter((donation) => donation.centreId === item.id && inRange(donation.date, filters.range)).reduce((sum, donation) => sum + donation.amount, 0),
          events: this.db.events.filter((event) => event.centreId === item.id && event.status === 'published').length,
        })),
      }
    }
    if (id === 'donations') {
      const rows = this.db.donations.filter((item) => withinGeography(actor, item) && matchesPlace(item, place) && inRange(item.date, filters.range))
      return { title: 'Donations', columns: [{ key: 'receiptNo', header: 'Receipt' }, { key: 'date', header: 'Date', kind: 'date' }, { key: 'donorName', header: 'Donor' }, { key: 'centre', header: 'Centre' }, { key: 'purpose', header: 'Purpose' }, { key: 'mode', header: 'Mode' }, { key: 'amount', header: 'Amount', kind: 'money' }], rows: rows.map((item) => ({ ...item, centre: this.centreName(item.centreId) })) }
    }
    if (id === 'expenses') {
      const rows = this.db.expenses.filter((item) => withinGeography(actor, item) && matchesPlace(item, place) && inRange(item.date, filters.range) && (!filters.department || item.department === filters.department))
      return { title: 'Expenses', columns: [{ key: 'voucherNo', header: 'Voucher' }, { key: 'date', header: 'Date', kind: 'date' }, { key: 'centre', header: 'Centre' }, { key: 'department', header: 'Department' }, { key: 'category', header: 'Category' }, { key: 'status', header: 'Status' }, { key: 'amount', header: 'Amount', kind: 'money' }], rows: rows.map((item) => ({ ...item, centre: this.centreName(item.centreId) })) }
    }
    if (id === 'employees') {
      const rows = this.db.employees.filter((item) => withinGeography(actor, item) && matchesPlace(item, place) && (!filters.department || item.department === filters.department))
      return { title: 'Employees', columns: [{ key: 'code', header: 'Code' }, { key: 'name', header: 'Name' }, { key: 'designation', header: 'Designation' }, { key: 'department', header: 'Department' }, { key: 'centre', header: 'Centre' }, { key: 'status', header: 'Status' }], rows: rows.map((item) => ({ ...item, centre: this.centreName(item.centreId) })) }
    }
    if (id === 'attendance') {
      const rows = this.db.attendance.filter((item) => inRange(item.date, filters.range) && this.employeeInPlace(item.employeeId, actor, place))
      return { title: 'Attendance', columns: [{ key: 'date', header: 'Date', kind: 'date' }, { key: 'name', header: 'Employee' }, { key: 'status', header: 'Status' }], rows: rows.map((item) => ({ date: item.date, name: this.db.employees.find((employee) => employee.id === item.employeeId)?.name ?? '', status: item.status })) }
    }
    if (id === 'events') {
      const rows = this.visibleEvents(actor).filter((item) => matchesPlace(item, place) && inRange(item.startDate, filters.range))
      return { title: 'Event participation', columns: [{ key: 'title', header: 'Event' }, { key: 'centre', header: 'Centre' }, { key: 'date', header: 'Date', kind: 'date' }, { key: 'registered', header: 'Registered', kind: 'number' }, { key: 'attended', header: 'Attended', kind: 'number' }], rows: rows.map((item) => ({ title: item.title, centre: this.centreName(item.centreId), date: item.startDate, registered: this.db.participants.filter((participant) => participant.eventId === item.id).length, attended: this.db.participants.filter((participant) => participant.eventId === item.id && participant.attended).length })) }
    }
    if (id === 'volunteers') {
      const rows = this.db.volunteers.filter((item) => withinGeography(actor, item) && matchesPlace(item, place))
      return { title: 'Volunteer activity', columns: [{ key: 'name', header: 'Volunteer' }, { key: 'centre', header: 'Centre' }, { key: 'skills', header: 'Skills' }, { key: 'assignments', header: 'Assignments', kind: 'number' }], rows: rows.map((item) => ({ name: item.name, centre: this.centreName(item.centreId), skills: item.skills.join(', '), assignments: this.db.assignments.filter((assignment) => assignment.volunteerId === item.id).length })) }
    }
    const items = this.db.items.filter((item) => withinGeography(actor, item) && matchesPlace(item, place))
    return { title: 'Inventory', columns: [{ key: 'sku', header: 'SKU' }, { key: 'name', header: 'Item' }, { key: 'centre', header: 'Centre' }, { key: 'quantity', header: 'Quantity', kind: 'number' }, { key: 'reorderLevel', header: 'Reorder', kind: 'number' }], rows: items.map((item) => ({ ...item, centre: this.centreName(item.centreId) })) }
  }

  async listAssignableUsers(actor: SessionUser) {
    await this.gate()
    if (!this.can(actor, 'centres.manage') && !this.can(actor, 'users.manage')) {
      throw new ApiError('You do not have permission for this action.', 'forbidden')
    }
    return this.db.users
      .filter((item) => item.active)
      .map((item) => ({ id: item.id, name: item.name, role: item.role, area: item.centreId ?? item.stateId ?? 'central' }))
  }

  async listUsers(actor: SessionUser) {
    await this.gate()
    this.assertCan(actor, 'users.manage')
    return this.db.users.map((item) => ({ ...this.session(item).user, active: item.active }))
  }

  async createUser(actor: SessionUser, input: unknown) {
    await this.gate()
    this.assertCan(actor, 'users.manage')
    const parsed = parseInput(userSchema, input)
    if (this.db.users.some((item) => item.email.toLowerCase() === parsed.email.toLowerCase())) throw new ApiError('An account with this email already exists.', 'conflict')
    const centre = parsed.centreId ? this.centre(parsed.centreId) : undefined
    const account: UserAccount = {
      id: uid('usr'),
      name: parsed.name,
      email: parsed.email.toLowerCase(),
      passwordHash: await sha256(parsed.password),
      role: parsed.role,
      active: true,
      department: parsed.department || undefined,
      phone: parsed.phone || undefined,
      stateId: centre?.stateId || parsed.stateId || undefined,
      regionId: centre?.regionId || parsed.regionId || undefined,
      districtId: centre?.districtId || parsed.districtId || undefined,
      centreId: centre?.id,
    }
    this.db.users.push(account)
    this.audit(actor, 'Created user', 'user', account.id, account.email)
    this.persist()
  }

  async setUserActive(actor: SessionUser, id: string, active: boolean) {
    await this.gate()
    this.assertCan(actor, 'users.manage')
    if (id === actor.id) throw new ApiError('You cannot deactivate your own account.', 'validation')
    const account = this.account(id)
    account.active = active
    this.audit(actor, active ? 'Activated user' : 'Deactivated user', 'user', id, account.email)
    this.persist()
  }

  async resetWorkspace(actor: SessionUser) {
    await this.gate()
    this.assertCan(actor, 'settings.manage')
    this.db = createSeed(await sha256(LOCAL_WORKSPACE_PASSWORD))
    this.persist()
  }
}

export type InstitutionApi = { [K in keyof LocalInstitutionApi]: LocalInstitutionApi[K] }

let singleton: LocalInstitutionApi | null = null

export function localApi(): LocalInstitutionApi {
  singleton ??= new LocalInstitutionApi()
  return singleton
}

export { daysAgo }
