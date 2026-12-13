import { zodResolver } from '@hookform/resolvers/zod'
import { Box, Button, MenuItem, Stack, Tab, Tabs, TextField, Typography } from '@mui/material'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate, useParams } from 'react-router-dom'
import { useApiCommand, useApiQuery } from '@/api/hooks'
import { api } from '@/api/instance'
import { useAuth } from '@/auth/AuthProvider'
import { useDetailCrumb } from '@/components/shell'
import { DataTable } from '@/components/DataTable'
import { DialogForm, PageHeader, QueryState, SectionCard, StatusChip } from '@/components/ui'
import { formatDate } from '@/domain/format'
import { employeeSchema, holidaySchema, leaveSchema, type EmployeeInput, type LeaveInput } from '@/domain/schemas'
import { DEPARTMENTS, type AttendanceRecord } from '@/domain/types'

export function HrPage() {
  const { can, user } = useAuth()
  const navigate = useNavigate()
  const [tab, setTab] = useState(0)
  const [page, setPage] = useState(1)
  const [open, setOpen] = useState<'employee' | 'leave' | 'holiday' | null>(null)
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10))
  const employees = useApiQuery(['employees', page], (actor) => api.listEmployees(actor, { page, pageSize: 10 }))
  const attendance = useApiQuery(['attendance', date], (actor) => api.listAttendance(actor, date))
  const leaves = useApiQuery(['leave'], (actor) => api.listLeave(actor))
  const holidays = useApiQuery(['holidays'], (actor) => api.listHolidays(actor))
  const mark = useApiCommand((actor, input: { employeeId: string; status: AttendanceRecord['status'] }) => api.markAttendance(actor, input.employeeId, date, input.status), 'Attendance saved')
  return (
    <>
      <PageHeader title={user?.role === 'employee' ? 'My employment' : 'HR & employees'} description="Employee records, attendance, leave, and the institutional holiday list." actions={can('hr.manage') ? <Button variant="contained" onClick={() => setOpen('employee')}>Add employee</Button> : <Button variant="outlined" onClick={() => setOpen('leave')}>Request leave</Button>} />
      <Tabs value={tab} onChange={(_event, next) => setTab(next)} sx={{ mb: 2 }}>
        <Tab label="Employees" /><Tab label="Attendance" /><Tab label="Leave" /><Tab label="Holidays" />
      </Tabs>
      {tab === 0 ? (
        <DataTable
          columns={[
            { key: 'code', header: 'Code', render: (row) => row.code },
            { key: 'name', header: 'Name', render: (row) => row.name },
            { key: 'designation', header: 'Designation', render: (row) => row.designation },
            { key: 'department', header: 'Department', render: (row) => row.department },
            { key: 'centre', header: 'Centre', render: (row) => row.centreName },
            { key: 'status', header: 'Status', render: (row) => <StatusChip value={row.status} /> },
          ]}
          rows={employees.data?.rows ?? []}
          rowKey={(row) => row.id}
          page={page}
          pageSize={10}
          total={employees.data?.total ?? 0}
          onPageChange={setPage}
          onRowClick={(row) => navigate(`/hr/${row.id}`)}
        />
      ) : null}
      {tab === 1 ? (
        <Stack spacing={1.5}>
          <TextField type="date" size="small" label="Date" value={date} onChange={(event) => setDate(event.target.value)} sx={{ maxWidth: 220 }} slotProps={{ inputLabel: { shrink: true } }} />
          {(attendance.data ?? []).map((row) => (
            <Stack key={row.employeeId} direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} sx={{ bgcolor: '#fff', border: '1px solid #EEEEEE', borderRadius: 2, px: 2, py: 1.25 }}>
              <Box>
                <Typography variant="body2" fontWeight={600}>{row.name}</Typography>
                <Typography variant="caption" color="text.secondary">{row.department} · {row.centreName}</Typography>
              </Box>
              {can('hr.manage') || user?.role === 'local_centre_coordinator' ? (
                <TextField select size="small" value={row.status} onChange={(event) => {
                  const status = event.target.value
                  if (status === 'present' || status === 'absent' || status === 'leave') mark.mutate({ employeeId: row.employeeId, status })
                }} sx={{ minWidth: 140 }}>
                  {row.status === 'unmarked' ? <MenuItem value="unmarked">unmarked</MenuItem> : null}
                  {['present', 'absent', 'leave'].map((item) => <MenuItem key={item} value={item}>{item}</MenuItem>)}
                </TextField>
              ) : <StatusChip value={row.status} />}
            </Stack>
          ))}
        </Stack>
      ) : null}
      {tab === 2 ? (
        <Stack spacing={1.5}>
          <Button sx={{ alignSelf: 'flex-start' }} variant="outlined" onClick={() => setOpen('leave')}>Request leave</Button>
          {(leaves.data ?? []).map((item) => (
            <Stack key={item.id} direction="row" justifyContent="space-between" sx={{ bgcolor: '#fff', border: '1px solid #EEEEEE', borderRadius: 2, px: 2, py: 1.25 }}>
              <Box>
                <Typography variant="body2" fontWeight={600}>{item.employeeName} · {item.type}</Typography>
                <Typography variant="caption" color="text.secondary">{formatDate(item.fromDate)} – {formatDate(item.toDate)} · {item.days} days · {item.reason}</Typography>
              </Box>
              <StatusChip value={item.status} />
            </Stack>
          ))}
        </Stack>
      ) : null}
      {tab === 3 ? (
        <Stack spacing={1}>
          {can('hr.manage') ? <Button sx={{ alignSelf: 'flex-start', mb: 1 }} onClick={() => setOpen('holiday')}>Add holiday</Button> : null}
          {(holidays.data ?? []).map((item) => <Typography key={item.id} variant="body2">{formatDate(item.date)} · {item.name}</Typography>)}
        </Stack>
      ) : null}
      <EmployeeDialog open={open === 'employee'} onClose={() => setOpen(null)} />
      <LeaveDialog open={open === 'leave'} onClose={() => setOpen(null)} />
      <HolidayDialog open={open === 'holiday'} onClose={() => setOpen(null)} />
    </>
  )
}

function EmployeeDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const geo = useApiQuery(['geography'], (actor) => api.listGeography(actor))
  const form = useForm<EmployeeInput>({ resolver: zodResolver(employeeSchema), defaultValues: { name: '', gender: 'female', phone: '', email: '', department: 'Administration', designation: '', centreId: '', joiningDate: '' } })
  const save = useApiCommand((actor, input: EmployeeInput) => api.createEmployee(actor, input), 'Employee added')
  return (
    <DialogForm title="Add employee" open={open} onClose={onClose} loading={save.isPending} onSubmit={form.handleSubmit((input) => { void save.mutateAsync(input).then(onClose) })}>
      <TextField label="Name" {...form.register('name')} />
      <TextField select label="Gender" value={form.watch('gender')} onChange={(event) => form.setValue('gender', event.target.value as EmployeeInput['gender'])}>
        <MenuItem value="female">Female</MenuItem><MenuItem value="male">Male</MenuItem><MenuItem value="other">Other</MenuItem>
      </TextField>
      <TextField label="Mobile" {...form.register('phone')} />
      <TextField label="Email" {...form.register('email')} />
      <TextField select label="Department" value={form.watch('department')} onChange={(event) => form.setValue('department', event.target.value as EmployeeInput['department'])}>
        {DEPARTMENTS.map((item) => <MenuItem key={item} value={item}>{item}</MenuItem>)}
      </TextField>
      <TextField label="Designation" {...form.register('designation')} />
      <TextField select label="Centre" value={form.watch('centreId')} onChange={(event) => form.setValue('centreId', event.target.value)}>
        {geo.data?.centres.map((item) => <MenuItem key={item.id} value={item.id}>{item.name}</MenuItem>)}
      </TextField>
      <TextField label="Joining date" type="date" slotProps={{ inputLabel: { shrink: true } }} {...form.register('joiningDate')} />
    </DialogForm>
  )
}

function LeaveDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user } = useAuth()
  const employees = useApiQuery(['employees', 'all'], (actor) => api.listEmployees(actor, { page: 1, pageSize: 200 }))
  const form = useForm<LeaveInput>({ resolver: zodResolver(leaveSchema), defaultValues: { employeeId: user?.employeeId ?? '', type: 'casual', fromDate: '', toDate: '', reason: '' } })
  const save = useApiCommand((actor, input: LeaveInput) => api.createLeave(actor, input), 'Leave submitted for approval')
  return (
    <DialogForm title="Request leave" open={open} onClose={onClose} loading={save.isPending} onSubmit={form.handleSubmit((input) => { void save.mutateAsync(input).then(onClose) })}>
      <TextField select label="Employee" value={form.watch('employeeId')} onChange={(event) => form.setValue('employeeId', event.target.value)}>
        {(employees.data?.rows ?? []).map((item) => <MenuItem key={item.id} value={item.id}>{item.name}</MenuItem>)}
      </TextField>
      <TextField select label="Type" value={form.watch('type')} onChange={(event) => form.setValue('type', event.target.value as LeaveInput['type'])}>
        <MenuItem value="casual">Casual</MenuItem><MenuItem value="sick">Sick</MenuItem><MenuItem value="earned">Earned</MenuItem>
      </TextField>
      <TextField label="From" type="date" slotProps={{ inputLabel: { shrink: true } }} {...form.register('fromDate')} />
      <TextField label="To" type="date" slotProps={{ inputLabel: { shrink: true } }} {...form.register('toDate')} />
      <TextField label="Reason" {...form.register('reason')} />
    </DialogForm>
  )
}

function HolidayDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const form = useForm({ resolver: zodResolver(holidaySchema), defaultValues: { name: '', date: '' } })
  const save = useApiCommand((actor, input: { name: string; date: string }) => api.createHoliday(actor, input), 'Holiday added')
  return (
    <DialogForm title="Add holiday" open={open} onClose={onClose} loading={save.isPending} onSubmit={form.handleSubmit((input) => { void save.mutateAsync(input).then(onClose) })}>
      <TextField label="Name" {...form.register('name')} />
      <TextField label="Date" type="date" slotProps={{ inputLabel: { shrink: true } }} {...form.register('date')} />
    </DialogForm>
  )
}

export function EmployeeProfilePage() {
  const { id = '' } = useParams()
  const profile = useApiQuery(['employee', id], (actor) => api.getEmployee(actor, id))
  useDetailCrumb(profile.data?.employee.name)
  return (
    <QueryState loading={profile.isLoading} error={profile.error}>
      {profile.data ? (
        <>
          <PageHeader title={profile.data.employee.name} description={`${profile.data.employee.code} · ${profile.data.employee.designation} · ${profile.data.centreName}`} actions={<StatusChip value={profile.data.employee.status} />} />
          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { md: '1fr 1fr' } }}>
            <SectionCard title="Profile">
              <Typography variant="body2">{profile.data.employee.department}</Typography>
              <Typography variant="body2">{profile.data.employee.email}</Typography>
              <Typography variant="body2">{profile.data.employee.phone}</Typography>
              <Typography variant="body2">Joined {formatDate(profile.data.employee.joiningDate)}</Typography>
            </SectionCard>
            <SectionCard title="Recent attendance">
              {profile.data.attendance.slice(0, 10).map((item) => <Stack key={item.id} direction="row" justifyContent="space-between"><Typography variant="body2">{formatDate(item.date)}</Typography><StatusChip value={item.status} /></Stack>)}
            </SectionCard>
            <SectionCard title="Leave">
              {profile.data.leaves.map((item) => <Typography key={item.id} variant="body2">{item.type} · {formatDate(item.fromDate)} · {item.status}</Typography>)}
              {profile.data.leaves.length === 0 ? <Typography variant="body2" color="text.secondary">No leave requests.</Typography> : null}
            </SectionCard>
          </Box>
        </>
      ) : null}
    </QueryState>
  )
}
