import { Box, Button, Checkbox, FormControlLabel, MenuItem, Stack, TextField, Typography } from '@mui/material'
import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useApiCommand, useApiQuery } from '@/api/hooks'
import { api, dataSource } from '@/api/instance'
import { useAuth } from '@/auth/AuthProvider'
import { DataTable } from '@/components/DataTable'
import { DialogForm, PageHeader, SectionCard, StatusChip } from '@/components/ui'
import { downloadCsv, formatDate, formatInr, formatNumber } from '@/domain/format'
import { decisionSchema, userSchema, type UserInput } from '@/domain/schemas'
import { APPROVAL_LABELS, DEPARTMENTS, PERMISSION_GROUPS, PERMISSIONS, ROLE_LABELS, ROLES, type DashboardFilters, type Permission, type ReportId, type Role } from '@/domain/types'
import { LocationFields } from '@/features/fields'

const REPORTS: { id: ReportId; label: string; permission: Permission }[] = [
  { id: 'followers', label: 'Follower registrations', permission: 'reports.view' },
  { id: 'followers-state', label: 'State-wise followers', permission: 'reports.view' },
  { id: 'followers-district', label: 'District-wise followers', permission: 'reports.view' },
  { id: 'followers-centre', label: 'Centre-wise followers', permission: 'reports.view' },
  { id: 'registration-trend', label: 'Monthly registration trend', permission: 'reports.view' },
  { id: 'regional-performance', label: 'Regional performance', permission: 'reports.view' },
  { id: 'donations', label: 'Donations', permission: 'reports.finance' },
  { id: 'expenses', label: 'Expenses', permission: 'reports.finance' },
  { id: 'employees', label: 'Employees', permission: 'reports.hr' },
  { id: 'attendance', label: 'Attendance', permission: 'reports.hr' },
  { id: 'events', label: 'Event participation', permission: 'reports.view' },
  { id: 'volunteers', label: 'Volunteer activity', permission: 'reports.view' },
  { id: 'inventory', label: 'Inventory', permission: 'reports.view' },
]

export function ReportsPage() {
  const { can } = useAuth()
  const available = REPORTS.filter((item) => can(item.permission) || (item.permission === 'reports.finance' && can('finance.view')) || (item.permission === 'reports.hr' && can('hr.manage')))
  const [reportId, setReportId] = useState<ReportId>(available[0]?.id ?? 'followers')
  const [filters, setFilters] = useState<DashboardFilters & { department: string }>({ range: 'year', stateId: '', regionId: '', districtId: '', centreId: '', department: '' })
  const geo = useApiQuery(['geography'], (actor) => api.listGeography(actor))
  const report = useApiQuery(['report', reportId, filters], (actor) => api.getReport(actor, reportId, filters), available.length > 0)
  const display = (value: string | number, kind?: 'text' | 'number' | 'money' | 'date') => {
    if (kind === 'money' && typeof value === 'number') return formatInr(value)
    if (kind === 'number' && typeof value === 'number') return formatNumber(value)
    if (kind === 'date' && typeof value === 'string') return formatDate(value)
    return String(value ?? '')
  }
  return (
    <>
      <PageHeader
        title="Reports"
        description="Operational reports for the area and period you select. Export opens in Excel, and print saves a PDF from the browser."
        actions={
          <>
            <Button className="no-print" variant="outlined" onClick={() => report.data && downloadCsv(`${reportId}.csv`, report.data.columns, report.data.rows)}>Excel</Button>
            <Button className="no-print" variant="contained" onClick={() => window.print()}>PDF</Button>
          </>
        }
      />
      <Typography className="print-only" variant="h5" sx={{ mb: 1 }}>Swarved Setu · {report.data?.title}</Typography>
      <Stack className="no-print" direction={{ xs: 'column', md: 'row' }} spacing={1.5} sx={{ mb: 2 }}>
        <TextField select size="small" label="Report" value={reportId} onChange={(event) => setReportId(event.target.value as ReportId)} sx={{ minWidth: 240 }}>
          {available.map((item) => <MenuItem key={item.id} value={item.id}>{item.label}</MenuItem>)}
        </TextField>
        <TextField select size="small" label="Period" value={filters.range} onChange={(event) => setFilters({ ...filters, range: event.target.value as DashboardFilters['range'] })}>
          <MenuItem value="30d">Last 30 days</MenuItem>
          <MenuItem value="quarter">This quarter</MenuItem>
          <MenuItem value="year">This year</MenuItem>
          <MenuItem value="all">All time</MenuItem>
        </TextField>
        <LocationFields geo={geo.data} centreMode="any" stateId={filters.stateId} regionId={filters.regionId} districtId={filters.districtId} centreId={filters.centreId} onChange={(patch) => setFilters((current) => ({ ...current, ...patch }))} />
        <TextField select size="small" label="Department" value={filters.department} onChange={(event) => setFilters({ ...filters, department: event.target.value })} sx={{ minWidth: 180 }}>
          <MenuItem value="">All departments</MenuItem>
          {DEPARTMENTS.map((item) => <MenuItem key={item} value={item}>{item}</MenuItem>)}
        </TextField>
      </Stack>
      <DataTable
        columns={(report.data?.columns ?? []).map((column) => ({
          key: column.key,
          header: column.header,
          align: column.kind === 'money' || column.kind === 'number' ? 'right' as const : 'left' as const,
          render: (row: Record<string, string | number>) => display(row[column.key] ?? '', column.kind),
        }))}
        rows={report.data?.rows ?? []}
        rowKey={(row) => String(row.id ?? row.name ?? row.title ?? row.receiptNo ?? row.voucherNo ?? JSON.stringify(row))}
        page={1}
        pageSize={Math.max(report.data?.rows.length ?? 1, 1)}
        total={report.data?.rows.length ?? 0}
        onPageChange={() => undefined}
      />
    </>
  )
}

export function ApprovalsPage() {
  const { user } = useAuth()
  const [status, setStatus] = useState('pending')
  const [comment, setComment] = useState('')
  const approvals = useApiQuery(['approvals', status], (actor) => api.listApprovals(actor, status))
  const decide = useApiCommand((actor, input: { id: string; decision: 'approved' | 'rejected'; comment: string }) => api.decideApproval(actor, input.id, input.decision, input.comment), 'Decision recorded')
  const form = useForm({ resolver: zodResolver(decisionSchema), defaultValues: { comment: '' } })
  return (
    <>
      <PageHeader title="Approvals" description="Decide requests that fall in your role and your assigned area. You cannot approve your own request." />
      <TextField select size="small" label="Status" value={status} onChange={(event) => setStatus(event.target.value)} sx={{ mb: 2, minWidth: 160 }}>
        {['pending', 'approved', 'rejected', 'all'].map((item) => <MenuItem key={item} value={item}>{item}</MenuItem>)}
      </TextField>
      <Stack spacing={1.25}>
        {(approvals.data ?? []).map((item) => {
          const mine = item.requestedById === user?.id
          return (
            <SectionCard key={item.id}>
              <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" spacing={1.5}>
                <Box>
                  <Typography variant="caption" color="text.secondary">{APPROVAL_LABELS[item.type]}</Typography>
                  <Typography variant="subtitle1">{item.title}</Typography>
                  <Typography variant="body2" color="text.secondary">{item.description}</Typography>
                  <Typography variant="caption" color="text.secondary">Requested by {item.requestedByName} · {formatDate(item.createdAt)}{item.decidedByName ? ` · ${item.status} by ${item.decidedByName}` : ''}</Typography>
                </Box>
                {item.status === 'pending' && !mine ? (
                  <Stack direction="row" spacing={1} alignItems="center">
                    <TextField size="small" label="Comment" value={comment} onChange={(event) => setComment(event.target.value)} />
                    <Button variant="contained" onClick={() => decide.mutate({ id: item.id, decision: 'approved', comment })}>Approve</Button>
                    <Button color="inherit" onClick={() => decide.mutate({ id: item.id, decision: 'rejected', comment })}>Reject</Button>
                  </Stack>
                ) : <StatusChip value={item.status} />}
              </Stack>
            </SectionCard>
          )
        })}
      </Stack>
      {form.formState.isSubmitted ? null : null}
    </>
  )
}

export function SettingsPage() {
  const { user, can, refresh } = useAuth()
  const [role, setRole] = useState<Role>('trust_member')
  const grants = useApiQuery(['role-grants', role], (actor) => api.getRoleGrants(actor, role), can('settings.manage'))
  const users = useApiQuery(['users'], (actor) => api.listUsers(actor), can('users.manage'))
  const [selected, setSelected] = useState<Permission[] | null>(null)
  const loadedGrants = grants.isPlaceholderData ? null : grants.data
  const current = selected ?? loadedGrants ?? []
  const saveGrants = useApiCommand(async (actor, input: { role: Role; grants: Permission[] }) => {
    await api.updateGrants(actor, input.role, input.grants)
    await refresh()
  }, 'Access updated')
  const [userOpen, setUserOpen] = useState(false)
  const reset = useApiCommand((actor) => api.resetWorkspace(actor), 'Workspace records restored')
  const toggle = (permission: Permission) => {
    const base = selected ?? [...(grants.data ?? [])]
    setSelected(base.includes(permission) ? base.filter((item) => item !== permission) : [...base, permission])
  }
  const area = user?.centreId || user?.districtId || user?.stateId || 'Central administration'
  const visibleRoleGrants = useMemo(() => current, [current])
  return (
    <>
      <PageHeader title="Settings" description="Your account, access rules, and the institutional record of Swarved Mandir Dham." />
      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { lg: '1fr 1fr' } }}>
        <SectionCard title="Profile">
          <Typography variant="body2">{user?.name}</Typography>
          <Typography variant="body2" color="text.secondary">{user?.email}</Typography>
          <Typography variant="body2" sx={{ mt: 1 }}>{user ? ROLE_LABELS[user.role] : ''}</Typography>
          <Typography variant="body2" color="text.secondary">{area}</Typography>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.5 }}>Data source: {dataSource === 'frappe' ? 'ERPNext / Frappe' : 'Local institutional workspace'}</Typography>
        </SectionCard>
        <SectionCard title="Swarved Mandir Dham">
          <Box sx={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: 1.5 }}>
            <Box component="img" src="/brand/mandir-dusk.png" alt="Swarved Mandir Dham at dusk" sx={{ width: '100%', height: 180, objectFit: 'cover', borderRadius: 1.5 }} />
            <Box component="img" src="/brand/sadguru.jpg" alt="अनन्त श्री सदगुरु सदाफलदेव जी महाराज" sx={{ width: '100%', height: 180, objectFit: 'cover', borderRadius: 1.5 }} />
          </Box>
          <Typography variant="body2" sx={{ mt: 1.5 }}>अनन्त श्री सदगुरु सदाफलदेव जी महाराज</Typography>
          <Typography variant="body2" color="text.secondary">Swarved Setu connects the Trust, central administration, and every regional centre of the mandir.</Typography>
          <Stack direction="row" spacing={1} sx={{ mt: 1.5 }}>
            <Box component="img" src="/brand/mandir-aerial.jpg" alt="Aerial view of the meditation centre" sx={{ width: '50%', height: 96, objectFit: 'cover', borderRadius: 1.5 }} />
            <Box component="img" src="/brand/mandir-lights.jpg" alt="Swarved Mandir illuminated" sx={{ width: '50%', height: 96, objectFit: 'cover', borderRadius: 1.5 }} />
          </Stack>
        </SectionCard>
        {can('settings.manage') ? (
          <SectionCard title="Role access">
            <TextField select size="small" label="Role" value={role} onChange={(event) => { setRole(event.target.value as Role); setSelected(null) }} sx={{ mb: 1.5, minWidth: 240 }}>
              {ROLES.filter((item) => item !== 'super_admin').map((item) => <MenuItem key={item} value={item}>{ROLE_LABELS[item]}</MenuItem>)}
            </TextField>
            <Typography variant="caption" color="text.secondary">Changes apply the next time someone with this role signs in. Super Administrator access stays complete.</Typography>
            {PERMISSION_GROUPS.map((group) => (
              <Box key={group.title} sx={{ mt: 1.5 }}>
                <Typography variant="subtitle2">{group.title}</Typography>
                {group.items.map((item) => (
                  <FormControlLabel key={item.id} control={<Checkbox size="small" checked={visibleRoleGrants.includes(item.id)} onChange={() => toggle(item.id)} />} label={item.label} />
                ))}
              </Box>
            ))}
            <Button sx={{ mt: 1 }} variant="contained" onClick={() => saveGrants.mutate({ role, grants: visibleRoleGrants.filter((item) => PERMISSIONS.includes(item)) })}>Save access for {ROLE_LABELS[role]}</Button>
          </SectionCard>
        ) : null}
        {can('users.manage') ? (
          <SectionCard title="User accounts" action={<Button size="small" onClick={() => setUserOpen(true)}>Add user</Button>}>
            <Stack spacing={1}>
              {(users.data ?? []).map((account) => (
                <Stack key={account.id} direction="row" justifyContent="space-between">
                  <Typography variant="body2">{account.name} · {ROLE_LABELS[account.role]}</Typography>
                  <StatusChip value={account.active ? 'active' : 'inactive'} />
                </Stack>
              ))}
            </Stack>
          </SectionCard>
        ) : null}
        {can('audit.view') ? <AuditPanel /> : null}
        {can('settings.manage') && dataSource === 'local' ? (
          <SectionCard title="Workspace">
            <Typography variant="body2" color="text.secondary">Restore the institutional starting records in this browser. Sign in again if your account was part of that set.</Typography>
            <Button sx={{ mt: 1.5 }} color="inherit" onClick={() => reset.mutate(undefined)}>Restore starting records</Button>
          </SectionCard>
        ) : null}
      </Box>
      <UserDialog open={userOpen} onClose={() => setUserOpen(false)} />
    </>
  )
}

function AuditPanel() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const audit = useApiQuery(['audit', page, search], (actor) => api.listAudit(actor, { page, pageSize: 8, search }))
  return (
    <SectionCard title="Audit log">
      <TextField size="small" label="Search" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} sx={{ mb: 1.5 }} />
      <DataTable
        columns={[
          { key: 'when', header: 'When', render: (row) => formatDate(row.at) },
          { key: 'who', header: 'Who', render: (row) => row.actorName },
          { key: 'action', header: 'Action', render: (row) => row.action },
          { key: 'details', header: 'Details', render: (row) => row.details },
        ]}
        rows={audit.data?.rows ?? []}
        rowKey={(row) => row.id}
        page={page}
        pageSize={8}
        total={audit.data?.total ?? 0}
        onPageChange={setPage}
      />
    </SectionCard>
  )
}

function UserDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const geo = useApiQuery(['geography'], (actor) => api.listGeography(actor))
  const form = useForm<UserInput>({ resolver: zodResolver(userSchema), defaultValues: { name: '', email: '', password: '', role: 'employee', department: '', phone: '', stateId: '', regionId: '', districtId: '', centreId: '' } })
  const save = useApiCommand((actor, input: UserInput) => api.createUser(actor, input), 'User created')
  const values = form.watch()
  return (
    <DialogForm title="Add user" open={open} onClose={onClose} loading={save.isPending} onSubmit={form.handleSubmit((input) => { void save.mutateAsync(input).then(onClose) })}>
      <TextField label="Name" {...form.register('name')} />
      <TextField label="Email" {...form.register('email')} />
      <TextField label="Password" type="password" {...form.register('password')} />
      <TextField select label="Role" value={values.role} onChange={(event) => form.setValue('role', event.target.value as Role)}>
        {ROLES.map((item) => <MenuItem key={item} value={item}>{ROLE_LABELS[item]}</MenuItem>)}
      </TextField>
      <TextField label="Department" {...form.register('department')} />
      <TextField label="Mobile" {...form.register('phone')} />
      <LocationFields geo={geo.data} centreMode="any" stateId={values.stateId} regionId={values.regionId} districtId={values.districtId} centreId={values.centreId} onChange={(patch) => { for (const [key, value] of Object.entries(patch)) form.setValue(key as 'stateId', value ?? '') }} />
    </DialogForm>
  )
}
