import { DEFAULT_ROLE_GRANTS } from '@/domain/permissions'
import type {
  Approval,
  Centre,
  Database,
  Employee,
  Follower,
  Role,
  UserAccount,
  WorkflowRule,
} from '@/domain/types'
import { daysAgo, daysAhead, todayISO, uid } from '@/domain/format'
import { withinGeography } from '@/api/local/scope'

export const LOCAL_WORKSPACE_PASSWORD = 'Setu@2026'
export const DEMO_EMAIL = 'test@test.com'
export const DEMO_PASSWORD = '1234'
export const DEMO_PASSWORD_HASH = '03ac674216f3e15c761ee1a5e255f067953623c8b388b4459e13f978d7c846f4'

interface CentreSeed {
  id: string
  name: string
  code: string
  stateId: string
  regionId: string
  districtId: string
  city: string
  address: string
  pincode: string
  phone: string
  establishedOn: string
  weight: number
  status: Centre['status']
  photo?: string
  coordinatorName?: string
}

const FIRST = ['Aarav', 'Vivaan', 'Aditya', 'Arjun', 'Kabir', 'Ananya', 'Diya', 'Isha', 'Myra', 'Sara', 'Rohan', 'Kunal', 'Pooja', 'Neha', 'Ritu', 'Sanjay', 'Manoj', 'Geeta', 'Hari', 'Priya', 'Amit', 'Sunita', 'Vikram', 'Kavita', 'Rahul', 'Deepak', 'Shalini', 'Nitin', 'Meera', 'Gopal']
const LAST = ['Sharma', 'Verma', 'Yadav', 'Gupta', 'Singh', 'Mishra', 'Pandey', 'Tiwari', 'Chauhan', 'Srivastava', 'Patel', 'Joshi', 'Dubey', 'Tripathi', 'Maurya']

function random(seed: number) {
  let value = seed
  return () => {
    value |= 0
    value = (value + 0x6d2b79f5) | 0
    let next = Math.imul(value ^ (value >>> 15), 1 | value)
    next = (next + Math.imul(next ^ (next >>> 7), 61 | next)) ^ next
    return ((next ^ (next >>> 14)) >>> 0) / 4294967296
  }
}

function pick<T>(rng: () => number, items: readonly T[]): T {
  return items[Math.floor(rng() * items.length)]!
}

export function createSeed(passwordHash: string): Database {
  const rng = random(20261213)
  const workflows: WorkflowRule[] = [
    { type: 'follower_verification', approverRoles: ['local_centre_coordinator', 'district_coordinator', 'state_coordinator', 'central_admin', 'director', 'super_admin'] },
    { type: 'follower_transfer', approverRoles: ['district_coordinator', 'state_coordinator', 'central_admin', 'director', 'super_admin'] },
    { type: 'profile_update', approverRoles: ['local_centre_coordinator', 'district_coordinator', 'central_admin', 'director', 'super_admin'] },
    { type: 'centre_creation', approverRoles: ['state_coordinator', 'central_admin', 'director', 'trust_member', 'super_admin'] },
    { type: 'coordinator_transfer', approverRoles: ['central_admin', 'director', 'trust_member', 'super_admin'] },
    { type: 'expense', approverRoles: ['finance_admin', 'director', 'super_admin'] },
    { type: 'purchase', approverRoles: ['finance_admin', 'central_admin', 'director', 'super_admin'] },
    { type: 'leave', approverRoles: ['hr_admin', 'department_head', 'director', 'super_admin'] },
  ]

  const states = [
    { id: 'st-up', name: 'Uttar Pradesh', code: 'UP' },
    { id: 'st-br', name: 'Bihar', code: 'BR' },
    { id: 'st-jh', name: 'Jharkhand', code: 'JH' },
    { id: 'st-mp', name: 'Madhya Pradesh', code: 'MP' },
    { id: 'st-dl', name: 'Delhi', code: 'DL' },
    { id: 'st-mh', name: 'Maharashtra', code: 'MH' },
    { id: 'st-rj', name: 'Rajasthan', code: 'RJ' },
    { id: 'st-wb', name: 'West Bengal', code: 'WB' },
    { id: 'st-gj', name: 'Gujarat', code: 'GJ' },
    { id: 'st-uk', name: 'Uttarakhand', code: 'UK' },
  ]
  const regions = [
    { id: 'rg-purv', stateId: 'st-up', name: 'Purvanchal' },
    { id: 'rg-awadh', stateId: 'st-up', name: 'Awadh' },
    { id: 'rg-west', stateId: 'st-up', name: 'Paschim Pradesh' },
    { id: 'rg-br', stateId: 'st-br', name: 'Magadh' },
    { id: 'rg-jh', stateId: 'st-jh', name: 'Jharkhand Central' },
    { id: 'rg-mp', stateId: 'st-mp', name: 'Madhya Bharat' },
    { id: 'rg-dl', stateId: 'st-dl', name: 'Delhi' },
    { id: 'rg-mh', stateId: 'st-mh', name: 'Konkan' },
    { id: 'rg-rj', stateId: 'st-rj', name: 'Dhundhar' },
    { id: 'rg-wb', stateId: 'st-wb', name: 'South Bengal' },
    { id: 'rg-gj', stateId: 'st-gj', name: 'Ahmedabad Region' },
    { id: 'rg-uk', stateId: 'st-uk', name: 'Garhwal' },
  ]
  const districts = [
    { id: 'dt-ballia', stateId: 'st-up', regionId: 'rg-purv', name: 'Ballia' },
    { id: 'dt-varanasi', stateId: 'st-up', regionId: 'rg-purv', name: 'Varanasi' },
    { id: 'dt-ghazipur', stateId: 'st-up', regionId: 'rg-purv', name: 'Ghazipur' },
    { id: 'dt-mau', stateId: 'st-up', regionId: 'rg-purv', name: 'Mau' },
    { id: 'dt-lucknow', stateId: 'st-up', regionId: 'rg-awadh', name: 'Lucknow' },
    { id: 'dt-ayodhya', stateId: 'st-up', regionId: 'rg-awadh', name: 'Ayodhya' },
    { id: 'dt-ghaziabad', stateId: 'st-up', regionId: 'rg-west', name: 'Ghaziabad' },
    { id: 'dt-gorakhpur', stateId: 'st-up', regionId: 'rg-purv', name: 'Gorakhpur' },
    { id: 'dt-patna', stateId: 'st-br', regionId: 'rg-br', name: 'Patna' },
    { id: 'dt-ranchi', stateId: 'st-jh', regionId: 'rg-jh', name: 'Ranchi' },
    { id: 'dt-bhopal', stateId: 'st-mp', regionId: 'rg-mp', name: 'Bhopal' },
    { id: 'dt-delhi', stateId: 'st-dl', regionId: 'rg-dl', name: 'New Delhi' },
    { id: 'dt-mumbai', stateId: 'st-mh', regionId: 'rg-mh', name: 'Mumbai' },
    { id: 'dt-jaipur', stateId: 'st-rj', regionId: 'rg-rj', name: 'Jaipur' },
    { id: 'dt-kolkata', stateId: 'st-wb', regionId: 'rg-wb', name: 'Kolkata' },
    { id: 'dt-ahmedabad', stateId: 'st-gj', regionId: 'rg-gj', name: 'Ahmedabad' },
    { id: 'dt-dehradun', stateId: 'st-uk', regionId: 'rg-uk', name: 'Dehradun' },
  ]

  const centreSeeds: CentreSeed[] = [
    { id: 'ct-swarved-dham', name: 'Swarved Dham', code: 'SDM-BL', stateId: 'st-up', regionId: 'rg-purv', districtId: 'dt-ballia', city: 'Ballia', address: 'Swarved Mandir Dham', pincode: '277001', phone: '9839001100', establishedOn: '2018-11-24', weight: 42, status: 'active', photo: '/brand/mandir-night.jpg', coordinatorName: 'Neha Srivastava' },
    { id: 'ct-kashi', name: 'Kashi Centre', code: 'KSH-VN', stateId: 'st-up', regionId: 'rg-purv', districtId: 'dt-varanasi', city: 'Varanasi', address: 'Lanka, Varanasi', pincode: '221005', phone: '9839001101', establishedOn: '2016-03-12', weight: 16, status: 'active', coordinatorName: 'Prakash Ojha' },
    { id: 'ct-ghazipur', name: 'Ghazipur Centre', code: 'GZP-UP', stateId: 'st-up', regionId: 'rg-purv', districtId: 'dt-ghazipur', city: 'Ghazipur', address: 'Civil Lines, Ghazipur', pincode: '233001', phone: '9839001102', establishedOn: '2019-07-01', weight: 8, status: 'active', coordinatorName: 'Shanti Devi' },
    { id: 'ct-mau', name: 'Mau Centre', code: 'MAU-UP', stateId: 'st-up', regionId: 'rg-purv', districtId: 'dt-mau', city: 'Mau', address: 'Station Road, Mau', pincode: '275101', phone: '9839001103', establishedOn: '2021-01-18', weight: 6, status: 'active', coordinatorName: 'Mohan Lal' },
    { id: 'ct-lucknow', name: 'Lucknow Centre', code: 'LKO-UP', stateId: 'st-up', regionId: 'rg-awadh', districtId: 'dt-lucknow', city: 'Lucknow', address: 'Gomti Nagar, Lucknow', pincode: '226010', phone: '9839001104', establishedOn: '2017-09-05', weight: 14, status: 'active', coordinatorName: 'Rekha Singh' },
    { id: 'ct-ayodhya', name: 'Ayodhya Centre', code: 'AYD-UP', stateId: 'st-up', regionId: 'rg-awadh', districtId: 'dt-ayodhya', city: 'Ayodhya', address: 'Faizabad Road, Ayodhya', pincode: '224123', phone: '9839001105', establishedOn: '2020-02-14', weight: 7, status: 'active', coordinatorName: 'Ajay Tripathi' },
    { id: 'ct-ghaziabad', name: 'Ghaziabad Centre', code: 'GZB-UP', stateId: 'st-up', regionId: 'rg-west', districtId: 'dt-ghaziabad', city: 'Ghaziabad', address: 'Raj Nagar, Ghaziabad', pincode: '201002', phone: '9839001106', establishedOn: '2019-11-09', weight: 8, status: 'active', coordinatorName: 'Nirmala Yadav' },
    { id: 'ct-gorakhpur', name: 'Gorakhpur Centre', code: 'GKP-UP', stateId: 'st-up', regionId: 'rg-purv', districtId: 'dt-gorakhpur', city: 'Gorakhpur', address: 'Civil Lines, Gorakhpur', pincode: '273001', phone: '9839001107', establishedOn: todayISO(), weight: 0, status: 'pending' },
    { id: 'ct-patna', name: 'Patna Centre', code: 'PAT-BR', stateId: 'st-br', regionId: 'rg-br', districtId: 'dt-patna', city: 'Patna', address: 'Boring Road, Patna', pincode: '800001', phone: '9839001108', establishedOn: '2018-04-22', weight: 10, status: 'active', coordinatorName: 'Sanjay Gupta' },
    { id: 'ct-ranchi', name: 'Ranchi Centre', code: 'RNC-JH', stateId: 'st-jh', regionId: 'rg-jh', districtId: 'dt-ranchi', city: 'Ranchi', address: 'Lalpur, Ranchi', pincode: '834001', phone: '9839001109', establishedOn: '2022-06-11', weight: 5, status: 'active', coordinatorName: 'Ravi Shankar' },
    { id: 'ct-bhopal', name: 'Bhopal Centre', code: 'BPL-MP', stateId: 'st-mp', regionId: 'rg-mp', districtId: 'dt-bhopal', city: 'Bhopal', address: 'Arera Colony, Bhopal', pincode: '462016', phone: '9839001110', establishedOn: '2019-08-19', weight: 7, status: 'active', coordinatorName: 'Farida Khan' },
    { id: 'ct-delhi', name: 'Delhi Centre', code: 'DEL-DL', stateId: 'st-dl', regionId: 'rg-dl', districtId: 'dt-delhi', city: 'New Delhi', address: 'Karol Bagh, New Delhi', pincode: '110005', phone: '9839001111', establishedOn: '2015-12-02', weight: 12, status: 'active', coordinatorName: 'Anita Bose' },
    { id: 'ct-mumbai', name: 'Mumbai Centre', code: 'MUM-MH', stateId: 'st-mh', regionId: 'rg-mh', districtId: 'dt-mumbai', city: 'Mumbai', address: 'Dadar East, Mumbai', pincode: '400014', phone: '9839001112', establishedOn: '2016-10-08', weight: 11, status: 'active', coordinatorName: 'Hitesh Patel' },
    { id: 'ct-jaipur', name: 'Jaipur Centre', code: 'JAI-RJ', stateId: 'st-rj', regionId: 'rg-rj', districtId: 'dt-jaipur', city: 'Jaipur', address: 'C-Scheme, Jaipur', pincode: '302001', phone: '9839001113', establishedOn: '2021-05-03', weight: 6, status: 'active', coordinatorName: 'Mahesh Rawat' },
    { id: 'ct-kolkata', name: 'Kolkata Centre', code: 'CCU-WB', stateId: 'st-wb', regionId: 'rg-wb', districtId: 'dt-kolkata', city: 'Kolkata', address: 'Ballygunge, Kolkata', pincode: '700019', phone: '9839001114', establishedOn: '2018-01-27', weight: 8, status: 'active', coordinatorName: 'Partha Ghosh' },
    { id: 'ct-ahmedabad', name: 'Ahmedabad Centre', code: 'AMD-GJ', stateId: 'st-gj', regionId: 'rg-gj', districtId: 'dt-ahmedabad', city: 'Ahmedabad', address: 'Navrangpura, Ahmedabad', pincode: '380009', phone: '9839001115', establishedOn: '2020-09-16', weight: 6, status: 'active', coordinatorName: 'Kiran Desai' },
    { id: 'ct-dehradun', name: 'Dehradun Centre', code: 'DDN-UK', stateId: 'st-uk', regionId: 'rg-uk', districtId: 'dt-dehradun', city: 'Dehradun', address: 'Rajpur Road, Dehradun', pincode: '248001', phone: '9839001116', establishedOn: '2022-03-21', weight: 5, status: 'active', coordinatorName: 'Naveen Joshi' },
  ]

  const user = (input: Omit<UserAccount, 'passwordHash' | 'active'>): UserAccount => ({
    ...input,
    passwordHash,
    active: true,
  })

  const users: UserAccount[] = [
    {
      id: 'usr-test',
      name: 'Test User',
      email: DEMO_EMAIL,
      role: 'director',
      phone: '9810000099',
      designation: 'Director',
      passwordHash: DEMO_PASSWORD_HASH,
      active: true,
    },
    user({ id: 'usr-anand', name: 'Anand Mishra', email: 'anand.mishra@swarved.org', role: 'super_admin', phone: '9810000001', designation: 'Super Administrator' }),
    user({ id: 'usr-meera', name: 'Meera Tiwari', email: 'meera.tiwari@swarved.org', role: 'trust_member', phone: '9810000002', designation: 'Trust Member' }),
    user({ id: 'usr-rajesh', name: 'Rajesh Pandey', email: 'rajesh.pandey@swarved.org', role: 'director', phone: '9810000003', designation: 'Director' }),
    user({ id: 'usr-kavita', name: 'Kavita Singh', email: 'kavita.singh@swarved.org', role: 'central_admin', phone: '9810000004', designation: 'Central Administrator', department: 'Administration' }),
    user({ id: 'usr-suresh', name: 'Suresh Gupta', email: 'suresh.gupta@swarved.org', role: 'finance_admin', phone: '9810000005', designation: 'Finance Administrator', department: 'Finance' }),
    user({ id: 'usr-pooja', name: 'Pooja Yadav', email: 'pooja.yadav@swarved.org', role: 'hr_admin', phone: '9810000006', designation: 'HR Administrator', department: 'Human Resources' }),
    user({ id: 'usr-amit', name: 'Amit Dubey', email: 'amit.dubey@swarved.org', role: 'department_head', phone: '9810000007', designation: 'Department Head', department: 'Events & Programmes' }),
    user({ id: 'usr-ramesh', name: 'Ramesh Chauhan', email: 'ramesh.chauhan@swarved.org', role: 'state_coordinator', phone: '9810000008', designation: 'State Coordinator', stateId: 'st-up' }),
    user({ id: 'usr-sunita', name: 'Sunita Devi', email: 'sunita.devi@swarved.org', role: 'regional_coordinator', phone: '9810000009', designation: 'Regional Coordinator', stateId: 'st-up', regionId: 'rg-purv' }),
    user({ id: 'usr-vijay', name: 'Vijay Kumar', email: 'vijay.kumar@swarved.org', role: 'district_coordinator', phone: '9810000010', designation: 'District Coordinator', stateId: 'st-up', regionId: 'rg-purv', districtId: 'dt-ballia' }),
    user({ id: 'usr-neha', name: 'Neha Srivastava', email: 'neha.srivastava@swarved.org', role: 'local_centre_coordinator', phone: '9810000011', designation: 'Centre Coordinator', stateId: 'st-up', regionId: 'rg-purv', districtId: 'dt-ballia', centreId: 'ct-swarved-dham' }),
    user({ id: 'usr-arun', name: 'Arun Patel', email: 'arun.patel@swarved.org', role: 'employee', phone: '9810000012', designation: 'Office Assistant', department: 'Administration', stateId: 'st-up', regionId: 'rg-purv', districtId: 'dt-ballia', centreId: 'ct-swarved-dham', employeeId: 'emp-arun' }),
    user({ id: 'usr-kiran', name: 'Kiran Joshi', email: 'kiran.joshi@swarved.org', role: 'volunteer', phone: '9810000013', designation: 'Volunteer', stateId: 'st-up', regionId: 'rg-purv', districtId: 'dt-ballia', centreId: 'ct-swarved-dham', volunteerId: 'vol-kiran' }),
    user({ id: 'usr-lakshmi', name: 'Lakshmi Sharma', email: 'lakshmi.sharma@swarved.org', role: 'follower', phone: '9811110001', stateId: 'st-up', regionId: 'rg-purv', districtId: 'dt-ballia', centreId: 'ct-swarved-dham', followerId: 'SWV-2025-00001' }),
  ]

  const centres: Centre[] = centreSeeds.map((centre) => ({
    id: centre.id,
    name: centre.name,
    code: centre.code,
    stateId: centre.stateId,
    regionId: centre.regionId,
    districtId: centre.districtId,
    address: centre.address,
    city: centre.city,
    pincode: centre.pincode,
    status: centre.status,
    phone: centre.phone,
    establishedOn: centre.establishedOn,
    photo: centre.photo,
    coordinatorUserId: centre.id === 'ct-swarved-dham' ? 'usr-neha' : centre.coordinatorName ? `usr-${centre.id}` : undefined,
  }))

  for (const centre of centreSeeds) {
    if (!centre.coordinatorName || centre.id === 'ct-swarved-dham') continue
    users.push(user({
      id: `usr-${centre.id}`,
      name: centre.coordinatorName,
      email: `${centre.code.toLowerCase()}@swarved.org`,
      role: 'local_centre_coordinator' satisfies Role,
      phone: centre.phone,
      designation: 'Centre Coordinator',
      stateId: centre.stateId,
      regionId: centre.regionId,
      districtId: centre.districtId,
      centreId: centre.id,
    }))
  }

  const db: Database = {
    version: 1,
    counters: { follower: 0, receipt: 1000, expense: 1000, purchase: 1000, employee: 1000 },
    roleGrants: structuredClone(DEFAULT_ROLE_GRANTS),
    users,
    states,
    regions,
    districts,
    centres,
    families: [{ id: 'fam-sharma', name: 'Sharma Family', headFollowerId: 'SWV-2025-00001' }],
    followers: [],
    donations: [],
    expenses: [],
    employees: [],
    attendance: [],
    leaves: [],
    holidays: [
      { id: 'hol-republic', name: 'Republic Day', date: '2026-01-26' },
      { id: 'hol-independence', name: 'Independence Day', date: '2026-08-15' },
      { id: 'hol-gandhi', name: 'Gandhi Jayanti', date: '2026-10-02' },
      { id: 'hol-deepawali', name: 'Deepawali', date: '2026-11-08' },
      { id: 'hol-sankranti', name: 'Makar Sankranti', date: '2027-01-14' },
    ],
    events: [],
    participants: [],
    volunteers: [],
    assignments: [],
    rooms: [],
    meals: [],
    maintenance: [],
    items: [],
    movements: [],
    purchases: [],
    reports: [],
    approvals: [],
    audit: [],
    notifications: [],
    workflows,
  }

  const approvals = db.approvals
  const notify = (approval: Approval) => {
    const rule = workflows.find((item) => item.type === approval.type)
    for (const account of users) {
      if (!rule?.approverRoles.includes(account.role)) continue
      if (account.id === approval.requestedById) continue
      if (!withinGeography(account, approval)) continue
      db.notifications.push({
        id: uid('ntf'),
        userId: account.id,
        title: approval.title,
        body: `${approval.requestedByName} submitted a ${approval.type.replaceAll('_', ' ')} request.`,
        href: '/approvals',
        read: false,
        createdAt: approval.createdAt,
      })
    }
  }
  const addApproval = (approval: Omit<Approval, 'id' | 'status' | 'createdAt'> & { createdAt?: string }) => {
    const row: Approval = {
      ...approval,
      id: uid('apr'),
      status: 'pending',
      createdAt: approval.createdAt ?? new Date().toISOString(),
    }
    approvals.push(row)
    notify(row)
  }

  const activeCentres = centreSeeds.filter((centre) => centre.status === 'active')
  const weighted: CentreSeed[] = []
  for (const centre of activeCentres) {
    for (let index = 0; index < centre.weight; index += 1) weighted.push(centre)
  }

  const pushFollower = (follower: Follower, actorName: string) => {
    db.followers.push(follower)
    db.audit.push({
      id: uid('aud'),
      at: `${follower.registrationDate}T09:00:00.000Z`,
      actorId: 'system',
      actorName,
      action: 'Follower registered',
      entity: 'follower',
      entityId: follower.id,
      details: follower.id,
    })
  }

  db.counters.follower = 1
  pushFollower({
    id: 'SWV-2025-00001',
    firstName: 'Lakshmi',
    lastName: 'Sharma',
    gender: 'female',
    dateOfBirth: '1988-04-16',
    phone: '9811110001',
    email: 'lakshmi.sharma@swarved.org',
    status: 'verified',
    registrationDate: daysAgo(420),
    source: 'coordinator',
    stateId: 'st-up',
    regionId: 'rg-purv',
    districtId: 'dt-ballia',
    centreId: 'ct-swarved-dham',
    addressLine1: '12, Station Road',
    addressLine2: '',
    city: 'Ballia',
    pincode: '277001',
    occupation: 'Teacher',
    familyId: 'fam-sharma',
    relation: 'Head',
    notes: '',
  }, 'Neha Srivastava')

  for (let index = 0; index < 158; index += 1) {
    const centre = index < 2 ? activeCentres[0]! : pick(rng, weighted)
    const male = rng() > 0.48
    const firstName = pick(rng, male ? FIRST.slice(0, 15) : FIRST.slice(15))
    const lastName = pick(rng, LAST)
    const recent = rng() < 0.24
    const registrationDate = recent ? daysAgo(Math.floor(rng() * 27)) : daysAgo(35 + Math.floor(rng() * 520))
    db.counters.follower += 1
    const roll = rng()
    let status: Follower['status'] = 'verified'
    if (roll < 0.08) status = 'pending'
    else if (roll < 0.11) status = 'inactive'
    else if (roll < 0.13) status = 'rejected'
    const id = `SWV-${registrationDate.slice(0, 4)}-${String(db.counters.follower).padStart(5, '0')}`
    const phone = `9${String(800000000 + index).padStart(9, '0')}`
    pushFollower({
      id,
      firstName,
      lastName,
      gender: male ? 'male' : 'female',
      dateOfBirth: `${1970 + Math.floor(rng() * 35)}-${String(1 + Math.floor(rng() * 12)).padStart(2, '0')}-${String(1 + Math.floor(rng() * 27)).padStart(2, '0')}`,
      phone,
      email: rng() > 0.35 ? `${firstName}.${lastName}.${index}@example.com`.toLowerCase() : '',
      status,
      registrationDate,
      source: rng() > 0.85 ? 'self' : 'coordinator',
      stateId: centre.stateId,
      regionId: centre.regionId,
      districtId: centre.districtId,
      centreId: centre.id,
      addressLine1: `${10 + index}, Ward Road`,
      addressLine2: '',
      city: centre.city,
      pincode: centre.pincode,
      occupation: pick(rng, ['Homemaker', 'Farmer', 'Shopkeeper', 'Teacher', 'Student', 'Service', 'Retired']),
      familyId: index < 2 ? 'fam-sharma' : undefined,
      relation: index === 0 ? 'Spouse' : index === 1 ? 'Son' : undefined,
      notes: '',
    }, centre.coordinatorName ?? 'Centre Coordinator')
  }

  for (const follower of db.followers.filter((item) => item.status === 'pending').slice(0, 8)) {
    const coordinator = users.find((account) => account.centreId === follower.centreId && account.role === 'local_centre_coordinator')
    addApproval({
      type: 'follower_verification',
      title: `Verify ${follower.firstName} ${follower.lastName}`,
      description: `${follower.id} is waiting for profile verification.`,
      requestedById: coordinator?.id ?? 'usr-neha',
      requestedByName: coordinator?.name ?? 'Neha Srivastava',
      stateId: follower.stateId,
      regionId: follower.regionId,
      districtId: follower.districtId,
      centreId: follower.centreId,
      entityType: 'follower',
      entityId: follower.id,
      createdAt: `${follower.registrationDate}T10:30:00.000Z`,
    })
  }

  addApproval({
    type: 'centre_creation',
    title: 'Open Gorakhpur Centre',
    description: 'State office requested a local centre at Gorakhpur.',
    requestedById: 'usr-ramesh',
    requestedByName: 'Ramesh Chauhan',
    stateId: 'st-up',
    regionId: 'rg-purv',
    districtId: 'dt-gorakhpur',
    centreId: 'ct-gorakhpur',
    entityType: 'centre',
    entityId: 'ct-gorakhpur',
  })

  const verified = db.followers.filter((item) => item.status === 'verified')
  for (let index = 0; index < 120; index += 1) {
    const follower = pick(rng, verified)
    const recent = rng() < 0.34
    const date = recent ? daysAgo(Math.floor(rng() * 28)) : daysAgo(Math.floor(rng() * 220))
    db.counters.receipt += 1
    db.donations.push({
      id: uid('don'),
      receiptNo: `RCPT-${date.slice(0, 4)}-${db.counters.receipt}`,
      date,
      followerId: follower.id,
      donorName: `${follower.firstName} ${follower.lastName}`,
      centreId: follower.centreId,
      stateId: follower.stateId,
      regionId: follower.regionId,
      districtId: follower.districtId,
      amount: pick(rng, [500, 1100, 2100, 5100, 11000, 2100, 501, 2500]),
      mode: pick(rng, ['upi', 'cash', 'upi', 'bank', 'cheque'] as const),
      purpose: pick(rng, ['General', 'Annadanam', 'Construction', 'Festival', 'Education', 'Gau Seva'] as const),
      incomeAccount: 'Donations',
      status: 'recorded',
      receivedBy: 'Centre office',
    })
  }

  const expenseCentres = activeCentres.filter((centre) => centre.weight >= 8)
  for (let index = 0; index < 26; index += 1) {
    const centre = pick(rng, expenseCentres)
    const date = daysAgo(Math.floor(rng() * 160))
    db.counters.expense += 1
    const pending = index > 22
    db.expenses.push({
      id: uid('exp'),
      voucherNo: `EXP-${db.counters.expense}`,
      date,
      centreId: centre.id,
      stateId: centre.stateId,
      regionId: centre.regionId,
      districtId: centre.districtId,
      department: pick(rng, ['Kitchen', 'Campus Operations', 'Events & Programmes', 'Administration'] as const),
      category: pick(rng, ['Utilities', 'Kitchen', 'Maintenance', 'Programme', 'Supplies'] as const),
      amount: pick(rng, [3500, 8200, 14600, 22000, 4800, 9600]),
      description: pick(rng, ['Kitchen provisions', 'Electricity charges', 'Programme arrangements', 'Plumbing repair', 'Printing and stationery']),
      status: pending ? 'pending' : 'approved',
      requestedById: centre.id === 'ct-swarved-dham' ? 'usr-neha' : `usr-${centre.id}`,
      requestedByName: centre.coordinatorName ?? 'Coordinator',
      expenseAccount: 'Institutional Expenses',
    })
  }
  for (const expense of db.expenses.filter((item) => item.status === 'pending')) {
    addApproval({
      type: 'expense',
      title: `${expense.voucherNo} · ${expense.category}`,
      description: expense.description,
      requestedById: expense.requestedById,
      requestedByName: expense.requestedByName,
      stateId: expense.stateId,
      regionId: expense.regionId,
      districtId: expense.districtId,
      centreId: expense.centreId,
      entityType: 'expense',
      entityId: expense.id,
    })
  }

  const staffBlueprints: { centreId: string; count: number }[] = [
    { centreId: 'ct-swarved-dham', count: 6 },
    { centreId: 'ct-kashi', count: 2 },
    { centreId: 'ct-lucknow', count: 2 },
    { centreId: 'ct-delhi', count: 2 },
    { centreId: 'ct-mumbai', count: 2 },
    { centreId: 'ct-patna', count: 2 },
    { centreId: 'ct-kolkata', count: 1 },
  ]
  const designations = ['Accountant', 'Office Assistant', 'Kitchen Supervisor', 'Security Supervisor', 'Event Executive', 'Receptionist']
  const departments = ['Finance', 'Administration', 'Kitchen', 'Campus Operations', 'Events & Programmes', 'Administration'] as const
  db.employees.push({
    id: 'emp-arun',
    code: 'EMP-1001',
    name: 'Arun Patel',
    gender: 'male',
    phone: '9810000012',
    email: 'arun.patel@swarved.org',
    department: 'Administration',
    designation: 'Office Assistant',
    centreId: 'ct-swarved-dham',
    stateId: 'st-up',
    regionId: 'rg-purv',
    districtId: 'dt-ballia',
    joiningDate: daysAgo(700),
    status: 'active',
    userId: 'usr-arun',
  })
  db.counters.employee = 1001
  for (const group of staffBlueprints) {
    const centre = centreSeeds.find((item) => item.id === group.centreId)!
    for (let index = 0; index < group.count; index += 1) {
      if (centre.id === 'ct-swarved-dham' && index === 0) continue
      db.counters.employee += 1
      const name = `${pick(rng, FIRST)} ${pick(rng, LAST)}`
      const employee: Employee = {
        id: uid('emp'),
        code: `EMP-${db.counters.employee}`,
        name,
        gender: rng() > 0.45 ? 'male' : 'female',
        phone: `97${String(10000000 + db.counters.employee).slice(0, 8)}`,
        email: `${name.toLowerCase().replaceAll(' ', '.')}@swarved.org`,
        department: departments[index % departments.length]!,
        designation: designations[index % designations.length]!,
        centreId: centre.id,
        stateId: centre.stateId,
        regionId: centre.regionId,
        districtId: centre.districtId,
        joiningDate: daysAgo(200 + Math.floor(rng() * 800)),
        status: 'active',
      }
      db.employees.push(employee)
    }
  }

  for (const employee of db.employees) {
    for (let day = 0; day < 14; day += 1) {
      const date = new Date()
      date.setDate(date.getDate() - day)
      if (date.getDay() === 0) continue
      db.attendance.push({
        id: uid('att'),
        employeeId: employee.id,
        centreId: employee.centreId,
        date: todayISO(date),
        status: rng() > 0.08 ? 'present' : 'absent',
      })
    }
  }

  db.leaves.push({
    id: uid('lev'),
    employeeId: 'emp-arun',
    centreId: 'ct-swarved-dham',
    stateId: 'st-up',
    regionId: 'rg-purv',
    districtId: 'dt-ballia',
    type: 'casual',
    fromDate: daysAhead(4),
    toDate: daysAhead(5),
    days: 2,
    reason: 'Family function at home',
    status: 'pending',
    requestedById: 'usr-arun',
  })
  addApproval({
    type: 'leave',
    title: 'Leave · Arun Patel',
    description: 'Casual leave for a family function',
    requestedById: 'usr-arun',
    requestedByName: 'Arun Patel',
    stateId: 'st-up',
    regionId: 'rg-purv',
    districtId: 'dt-ballia',
    centreId: 'ct-swarved-dham',
    entityType: 'leave',
    entityId: db.leaves[0]!.id,
  })

  const eventCentre = (id: string) => centreSeeds.find((centre) => centre.id === id)!
  const eventDefs = [
    { title: 'Margashirsha Meditation Camp', category: 'Meditation Camp', centreId: 'ct-swarved-dham', start: 12, end: 14, capacity: 800, status: 'published' as const },
    { title: 'Weekly Satsang', category: 'Satsang', centreId: 'ct-swarved-dham', start: 3, end: 3, capacity: 400, status: 'published' as const },
    { title: 'Youth Study Circle', category: 'Youth Programme', centreId: 'ct-kashi', start: 9, end: 9, capacity: 80, status: 'published' as const },
    { title: 'Annadanam Seva Day', category: 'Seva', centreId: 'ct-delhi', start: 6, end: 6, capacity: 200, status: 'published' as const },
    { title: 'Volunteer Orientation', category: 'Training', centreId: 'ct-lucknow', start: 18, end: 18, capacity: 60, status: 'published' as const },
    { title: 'Community Health Camp', category: 'Community Service', centreId: 'ct-mumbai', start: 21, end: 21, capacity: 150, status: 'published' as const },
    { title: 'Kartik Satsang', category: 'Satsang', centreId: 'ct-swarved-dham', start: -18, end: -18, capacity: 500, status: 'completed' as const },
    { title: 'Festival Preparation', category: 'Festival', centreId: 'ct-patna', start: 15, end: 16, capacity: 120, status: 'draft' as const },
  ]
  for (const item of eventDefs) {
    const centre = eventCentre(item.centreId)
    db.events.push({
      id: uid('evt'),
      title: item.title,
      category: item.category,
      description: `${item.title} organised by ${centre.name}.`,
      centreId: centre.id,
      stateId: centre.stateId,
      regionId: centre.regionId,
      districtId: centre.districtId,
      venue: centre.address,
      startDate: item.start >= 0 ? daysAhead(item.start) : daysAgo(Math.abs(item.start)),
      endDate: item.end >= 0 ? daysAhead(item.end) : daysAgo(Math.abs(item.end)),
      capacity: item.capacity,
      status: item.status,
      coordinatorName: centre.coordinatorName ?? 'Centre Coordinator',
    })
  }

  const dhamEvent = db.events.find((event) => event.title === 'Weekly Satsang')!
  const camp = db.events.find((event) => event.title === 'Margashirsha Meditation Camp')!
  db.participants.push({
    id: uid('prt'),
    eventId: dhamEvent.id,
    followerId: 'SWV-2025-00001',
    name: 'Lakshmi Sharma',
    phone: '9811110001',
    registeredAt: daysAgo(2),
    attended: false,
  })
  for (let index = 0; index < 24; index += 1) {
    const follower = pick(rng, verified.filter((item) => item.centreId === 'ct-swarved-dham'))
    db.participants.push({
      id: uid('prt'),
      eventId: index < 16 ? camp.id : dhamEvent.id,
      followerId: follower.id,
      name: `${follower.firstName} ${follower.lastName}`,
      phone: follower.phone,
      registeredAt: daysAgo(Math.floor(rng() * 10)),
      attended: false,
    })
  }

  db.volunteers.push({
    id: 'vol-kiran',
    name: 'Kiran Joshi',
    phone: '9810000013',
    email: 'kiran.joshi@swarved.org',
    skills: ['Reception', 'Crowd management'],
    interests: 'Satsang arrangements',
    availability: 'Weekends and festival days',
    centreId: 'ct-swarved-dham',
    stateId: 'st-up',
    regionId: 'rg-purv',
    districtId: 'dt-ballia',
    status: 'active',
    joinedOn: daysAgo(300),
  })
  db.assignments.push({ id: uid('asg'), volunteerId: 'vol-kiran', eventId: dhamEvent.id, role: 'Reception', status: 'assigned' })
  db.assignments.push({ id: uid('asg'), volunteerId: 'vol-kiran', eventId: camp.id, role: 'Registration desk', status: 'assigned' })

  for (const centre of activeCentres.filter((item) => item.weight >= 8 && item.id !== 'ct-swarved-dham')) {
    db.volunteers.push({
      id: uid('vol'),
      name: `${pick(rng, FIRST)} ${pick(rng, LAST)}`,
      phone: `96${String(20000000 + db.volunteers.length).slice(0, 8)}`,
      email: '',
      skills: [pick(rng, ['Kitchen', 'First aid', 'Teaching', 'Gardening', 'Electrical'])],
      interests: 'Seva',
      availability: pick(rng, ['Weekends', 'Evenings', 'Festival days']),
      centreId: centre.id,
      stateId: centre.stateId,
      regionId: centre.regionId,
      districtId: centre.districtId,
      status: 'active',
      joinedOn: daysAgo(100 + Math.floor(rng() * 400)),
    })
  }

  const roomBlocks = [
    ['A-101', 'suite'],
    ['A-102', 'double'],
    ['A-103', 'double'],
    ['A-104', 'single'],
    ['B-201', 'dormitory'],
    ['B-202', 'dormitory'],
    ['B-203', 'dormitory'],
    ['C-301', 'single'],
  ] as const
  roomBlocks.forEach(([number, type], index) => {
    const occupied = index === 1 || index === 4
    db.rooms.push({
      id: uid('rom'),
      centreId: 'ct-swarved-dham',
      number,
      type,
      capacity: type === 'dormitory' ? 12 : type === 'double' ? 2 : 1,
      status: occupied ? 'occupied' : 'available',
      occupantName: occupied ? (index === 1 ? 'Sharma Family' : 'Camp group') : '',
      checkIn: occupied ? daysAgo(1) : undefined,
      checkOut: occupied ? daysAhead(3) : undefined,
      purpose: occupied ? 'Meditation camp' : '',
    })
  })
  db.rooms.push({
    id: uid('rom'),
    centreId: 'ct-delhi',
    number: 'D-01',
    type: 'double',
    capacity: 2,
    status: 'available',
    occupantName: '',
    purpose: '',
  })

  for (const offset of [0, 1, 2]) {
    const date = daysAhead(offset)
    db.meals.push(
      { id: uid('mel'), centreId: 'ct-swarved-dham', date, meal: 'breakfast', items: 'Poha, fruit, tea', expectedCount: 280, preparedCount: offset === 0 ? 280 : 0 },
      { id: uid('mel'), centreId: 'ct-swarved-dham', date, meal: 'lunch', items: 'Rice, dal, seasonal vegetable, roti', expectedCount: 640, preparedCount: 0 },
      { id: uid('mel'), centreId: 'ct-swarved-dham', date, meal: 'dinner', items: 'Khichdi, salad, milk', expectedCount: 420, preparedCount: 0 },
    )
  }

  const stock = [
    ['RICE-25', 'Rice', 'Kitchen', 'kg', 180, 80],
    ['DAL-10', 'Arhar dal', 'Kitchen', 'kg', 42, 30],
    ['WHT-25', 'Wheat flour', 'Kitchen', 'kg', 90, 40],
    ['OIL-15', 'Mustard oil', 'Kitchen', 'litre', 18, 20],
    ['TEA-01', 'Tea', 'Kitchen', 'kg', 6, 8],
    ['INC-01', 'Incense', 'Pooja', 'pack', 40, 15],
    ['BED-01', 'Bedding set', 'Housekeeping', 'set', 55, 20],
    ['CLN-01', 'Floor cleaner', 'Housekeeping', 'litre', 12, 10],
    ['STA-01', 'Stationery kit', 'Office', 'kit', 22, 10],
    ['MILK-01', 'Milk', 'Kitchen', 'litre', 30, 25],
  ] as const
  for (const [sku, name, category, unit, quantity, reorderLevel] of stock) {
    const id = uid('itm')
    db.items.push({
      id,
      sku,
      name,
      category,
      unit,
      quantity,
      reorderLevel,
      centreId: 'ct-swarved-dham',
      stateId: 'st-up',
      regionId: 'rg-purv',
      districtId: 'dt-ballia',
    })
    db.movements.push({ id: uid('mov'), itemId: id, centreId: 'ct-swarved-dham', type: 'in', quantity, date: daysAgo(12), note: 'Opening receipt' })
  }

  db.counters.purchase += 1
  const purchaseId = uid('pur')
  db.purchases.push({
    id: purchaseId,
    requestNo: `PR-${db.counters.purchase}`,
    date: daysAgo(1),
    centreId: 'ct-swarved-dham',
    stateId: 'st-up',
    regionId: 'rg-purv',
    districtId: 'dt-ballia',
    itemName: 'Mustard oil',
    quantity: 40,
    unit: 'litre',
    estimatedAmount: 7200,
    supplier: 'Ballia Provisions',
    justification: 'Kitchen stock is below the reorder level.',
    status: 'pending',
    requestedById: 'usr-neha',
    requestedByName: 'Neha Srivastava',
  })
  addApproval({
    type: 'purchase',
    title: `PR-${db.counters.purchase} · Mustard oil`,
    description: 'Kitchen stock is below the reorder level.',
    requestedById: 'usr-neha',
    requestedByName: 'Neha Srivastava',
    stateId: 'st-up',
    regionId: 'rg-purv',
    districtId: 'dt-ballia',
    centreId: 'ct-swarved-dham',
    entityType: 'purchase',
    entityId: purchaseId,
  })

  db.maintenance.push(
    { id: uid('mnt'), centreId: 'ct-swarved-dham', stateId: 'st-up', asset: 'Block B geyser', description: 'Water heater in dormitory B-202 is not heating.', priority: 'high', status: 'open', reportedOn: daysAgo(1), reportedBy: 'Neha Srivastava' },
    { id: uid('mnt'), centreId: 'ct-swarved-dham', stateId: 'st-up', asset: 'Main gate lighting', description: 'Two lamps on the east approach need replacement.', priority: 'medium', status: 'in_progress', reportedOn: daysAgo(4), reportedBy: 'Campus desk' },
    { id: uid('mnt'), centreId: 'ct-delhi', stateId: 'st-dl', asset: 'Reception AC', description: 'Cooling is uneven in the reception hall.', priority: 'low', status: 'open', reportedOn: daysAgo(6), reportedBy: 'Anita Bose' },
  )

  db.reports.push({
    id: uid('rpt'),
    period: daysAgo(20).slice(0, 7),
    stateId: 'st-up',
    regionId: 'rg-purv',
    districtId: 'dt-ballia',
    centreId: 'ct-swarved-dham',
    followerCount: db.followers.filter((item) => item.centreId === 'ct-swarved-dham').length,
    donationTotal: db.donations.filter((item) => item.centreId === 'ct-swarved-dham').reduce((sum, item) => sum + item.amount, 0),
    narrative: 'Regular satsang continued. Camp registrations are open and kitchen provisioning has been reviewed.',
    status: 'submitted',
    submittedById: 'usr-neha',
    submittedByName: 'Neha Srivastava',
    submittedAt: daysAgo(3),
  })

  db.audit.unshift({
    id: uid('aud'),
    at: new Date().toISOString(),
    actorId: 'system',
    actorName: 'System',
    action: 'Workspace prepared',
    entity: 'system',
    entityId: 'swarved-setu',
    details: 'Institutional records loaded for Swarved Mandir Dham.',
  })

  return db
}
