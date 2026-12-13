import { z } from 'zod'
import { DEPARTMENTS, DONATION_PURPOSES, EVENT_CATEGORIES, EXPENSE_CATEGORIES, ROLES } from '@/domain/types'

const phone = z.string().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit mobile number')
const pincode = z.string().regex(/^\d{6}$/, 'Enter a 6-digit PIN code')
const required = (label: string) => z.string().trim().min(1, `${label} is required`)
const money = z.number().positive('Amount must be greater than zero')

export const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
})

export const followerSchema = z.object({
  firstName: required('First name').min(2, 'First name is too short'),
  lastName: required('Last name'),
  gender: z.enum(['female', 'male', 'other']),
  dateOfBirth: required('Date of birth'),
  phone,
  email: z.union([z.string().trim().email('Enter a valid email'), z.literal('')]),
  occupation: z.string(),
  stateId: required('State'),
  regionId: required('Region'),
  districtId: required('District'),
  centreId: required('Centre'),
  addressLine1: required('Address').min(3, 'Address is too short'),
  addressLine2: z.string(),
  city: required('City'),
  pincode,
  familyMode: z.enum(['none', 'new', 'existing']),
  familyName: z.string(),
  existingFamilyId: z.string(),
  relation: z.string(),
  notes: z.string(),
  portalAccess: z.boolean(),
  password: z.string(),
  acknowledgeDuplicate: z.boolean(),
})

export const selfRegisterSchema = followerSchema.extend({
  password: z.string().min(8, 'Password must be at least 8 characters'),
})

export const profileUpdateSchema = z.object({
  phone,
  email: z.union([z.string().trim().email('Enter a valid email'), z.literal('')]),
  addressLine1: required('Address'),
  addressLine2: z.string(),
  city: required('City'),
  pincode,
  occupation: z.string(),
})

export const transferSchema = z.object({
  centreId: required('Centre'),
  reason: required('Reason').min(8, 'Please describe the reason for transfer'),
})

export const namedPlaceSchema = z.object({
  name: required('Name').min(2, 'Name is too short'),
  code: z.string().trim().max(8),
  stateId: z.string(),
  regionId: z.string(),
})

export const centreSchema = z.object({
  name: required('Centre name'),
  code: required('Centre code').max(16),
  stateId: required('State'),
  regionId: required('Region'),
  districtId: required('District'),
  address: required('Address'),
  city: required('City'),
  pincode,
  phone: z.union([phone, z.literal('')]),
  establishedOn: required('Established date'),
})

export const coordinatorSchema = z.object({
  userId: required('Coordinator'),
  reason: z.string(),
})

export const donationSchema = z.object({
  date: required('Date'),
  donorName: required('Donor name'),
  followerId: z.string(),
  centreId: required('Centre'),
  amount: money,
  mode: z.enum(['cash', 'upi', 'bank', 'cheque']),
  purpose: z.enum(DONATION_PURPOSES),
})

export const expenseSchema = z.object({
  date: required('Date'),
  centreId: required('Centre'),
  department: z.enum(DEPARTMENTS),
  category: z.enum(EXPENSE_CATEGORIES),
  amount: money,
  description: required('Description').min(4, 'Describe the expense'),
})

export const employeeSchema = z.object({
  name: required('Name'),
  gender: z.enum(['female', 'male', 'other']),
  phone,
  email: z.string().trim().email('Enter a valid email'),
  department: z.enum(DEPARTMENTS),
  designation: required('Designation'),
  centreId: required('Centre'),
  joiningDate: required('Joining date'),
})

export const leaveSchema = z.object({
  employeeId: required('Employee'),
  type: z.enum(['casual', 'sick', 'earned']),
  fromDate: required('From date'),
  toDate: required('To date'),
  reason: required('Reason'),
})

export const holidaySchema = z.object({
  name: required('Holiday name'),
  date: required('Date'),
})

export const eventSchema = z.object({
  title: required('Title'),
  category: z.enum(EVENT_CATEGORIES),
  description: required('Description'),
  centreId: required('Centre'),
  venue: required('Venue'),
  startDate: required('Start date'),
  endDate: required('End date'),
  capacity: z.number().int().positive('Capacity is required'),
  coordinatorName: required('Coordinator'),
  status: z.enum(['draft', 'published']),
})

export const participantSchema = z.object({
  name: required('Name'),
  phone,
})

export const volunteerSchema = z.object({
  name: required('Name'),
  phone,
  email: z.union([z.string().trim().email('Enter a valid email'), z.literal('')]),
  skills: required('Skills'),
  interests: z.string(),
  availability: required('Availability'),
  centreId: required('Centre'),
})

export const assignmentSchema = z.object({
  volunteerId: required('Volunteer'),
  eventId: required('Event'),
  role: required('Role'),
})

export const checkInSchema = z.object({
  occupantName: required('Guest name'),
  purpose: required('Purpose'),
  checkOut: required('Expected check-out'),
})

export const mealSchema = z.object({
  date: required('Date'),
  meal: z.enum(['breakfast', 'lunch', 'dinner']),
  items: required('Menu'),
  expectedCount: z.number().int().nonnegative(),
  preparedCount: z.number().int().nonnegative(),
})

export const maintenanceSchema = z.object({
  centreId: required('Centre'),
  asset: required('Asset'),
  description: required('Description'),
  priority: z.enum(['low', 'medium', 'high']),
})

export const itemSchema = z.object({
  name: required('Item name'),
  sku: required('SKU'),
  category: required('Category'),
  unit: required('Unit'),
  quantity: z.number().int().nonnegative(),
  reorderLevel: z.number().int().nonnegative(),
  centreId: required('Centre'),
})

export const stockSchema = z.object({
  itemId: required('Item'),
  quantity: z.number().int().positive('Quantity is required'),
  direction: z.enum(['in', 'out']),
  note: z.string(),
  toCentreId: z.string(),
})

export const purchaseSchema = z.object({
  centreId: required('Centre'),
  itemName: required('Item'),
  quantity: z.number().int().positive(),
  unit: required('Unit'),
  estimatedAmount: money,
  supplier: required('Supplier'),
  justification: required('Justification'),
})

export const reportNarrativeSchema = z.object({
  period: required('Period'),
  narrative: required('Report').min(12, 'Write a short report of the period'),
  centreId: z.string(),
})

export const userSchema = z.object({
  name: required('Name'),
  email: z.string().trim().email('Enter a valid email'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  role: z.enum(ROLES),
  department: z.string(),
  phone: z.union([phone, z.literal('')]),
  stateId: z.string(),
  regionId: z.string(),
  districtId: z.string(),
  centreId: z.string(),
})

export const decisionSchema = z.object({
  comment: z.string(),
})

export type FollowerInput = z.infer<typeof followerSchema>
export type SelfRegisterInput = z.infer<typeof selfRegisterSchema>
export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>
export type DonationInput = z.infer<typeof donationSchema>
export type ExpenseInput = z.infer<typeof expenseSchema>
export type EmployeeInput = z.infer<typeof employeeSchema>
export type LeaveInput = z.infer<typeof leaveSchema>
export type EventInput = z.infer<typeof eventSchema>
export type VolunteerInput = z.infer<typeof volunteerSchema>
export type CentreInput = z.infer<typeof centreSchema>
export type PurchaseInput = z.infer<typeof purchaseSchema>
export type UserInput = z.infer<typeof userSchema>
export type MaintenanceInput = z.infer<typeof maintenanceSchema>
export type ItemInput = z.infer<typeof itemSchema>
export type MealInput = z.infer<typeof mealSchema>
export type CheckInInput = z.infer<typeof checkInSchema>
