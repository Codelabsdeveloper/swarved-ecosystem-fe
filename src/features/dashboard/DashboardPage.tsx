import AccountBalanceWalletOutlined from '@mui/icons-material/AccountBalanceWalletOutlined'
import ApartmentOutlined from '@mui/icons-material/ApartmentOutlined'
import GroupsOutlined from '@mui/icons-material/GroupsOutlined'
import PeopleOutline from '@mui/icons-material/PeopleOutlined'
import ReceiptLongOutlined from '@mui/icons-material/ReceiptLongOutlined'
import VolunteerActivismOutlined from '@mui/icons-material/VolunteerActivismOutlined'
import FactCheckOutlined from '@mui/icons-material/FactCheckOutlined'
import BadgeOutlined from '@mui/icons-material/BadgeOutlined'
import { Box, MenuItem, Stack, TextField, Typography } from '@mui/material'
import { useState } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import { useApiQuery } from '@/api/hooks'
import { api } from '@/api/instance'
import { useAuth } from '@/auth/AuthProvider'
import { BarList, MetricCard, PageHeader, QueryState, SectionCard, StatusChip } from '@/components/ui'
import { formatDate, formatInr, formatNumber } from '@/domain/format'
import type { DashboardFilters } from '@/domain/types'
import { LocationFields } from '@/features/fields'

const emptyFilters: DashboardFilters = { range: '30d', stateId: '', regionId: '', districtId: '', centreId: '' }

export function DashboardPage() {
  const { user, can } = useAuth()
  const [filters, setFilters] = useState<DashboardFilters>(emptyFilters)
  const geo = useApiQuery(['geography'], (actor) => api.listGeography(actor))
  const dashboard = useApiQuery(['dashboard', filters], (actor) => api.getDashboard(actor, filters))
  const personal = dashboard.data?.personal
  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'

  return (
    <>
      <PageHeader title={`${greeting}, ${user?.name.split(' ')[0] ?? ''}`} description="A live view of the records you are authorised to see." />
      {personal?.kind === 'follower' ? <FollowerHome status={personal.status} centre={personal.centreName} family={personal.familyCount} donations={personal.myDonations} events={dashboard.data?.upcomingEvents ?? []} /> : null}
      {personal?.kind === 'volunteer' ? (
        <Stack spacing={2}>
          <SectionCard title={personal.centreName ?? 'Your centre'}>
            <Typography variant="body2" color="text.secondary">Assignments</Typography>
            {(personal.assignments ?? []).map((item) => <Typography key={item.event} variant="body2" sx={{ mt: 1 }}>{item.event} · {item.role} · {formatDate(item.date)}</Typography>)}
          </SectionCard>
          <EventList events={dashboard.data?.upcomingEvents ?? []} />
        </Stack>
      ) : null}
      {personal?.kind === 'employee' ? (
        <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { md: '1fr 1fr' } }}>
          <SectionCard title="Employment">
            <Typography variant="body2">{personal.designation} · {personal.department}</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>{personal.centreName}</Typography>
            <Typography variant="body2" sx={{ mt: 1.5 }}>Present this month: {personal.presentDays ?? 0}</Typography>
            <Typography variant="body2">Pending leave requests: {dashboard.data?.leavePending ?? 0}</Typography>
          </SectionCard>
          <EventList events={dashboard.data?.upcomingEvents ?? []} />
        </Box>
      ) : null}
      {!personal ? (
        <QueryState loading={dashboard.isLoading} error={dashboard.error}>
          <Stack direction={{ xs: 'column', lg: 'row' }} spacing={1.5} sx={{ mb: 2 }} useFlexGap flexWrap="wrap">
            <TextField select size="small" label="Period" value={filters.range} onChange={(event) => setFilters({ ...filters, range: event.target.value as DashboardFilters['range'] })} sx={{ minWidth: 160 }}>
              <MenuItem value="30d">Last 30 days</MenuItem>
              <MenuItem value="quarter">This quarter</MenuItem>
              <MenuItem value="year">This year</MenuItem>
              <MenuItem value="all">All time</MenuItem>
            </TextField>
            <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} sx={{ flex: 1 }}>
              <LocationFields geo={geo.data} centreMode="any" stateId={filters.stateId} regionId={filters.regionId} districtId={filters.districtId} centreId={filters.centreId} onChange={(patch) => setFilters((current) => ({ ...current, ...patch }))} />
            </Stack>
          </Stack>
          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: 'repeat(4, 1fr)' } }}>
            {can('followers.view') ? <MetricCard label="Followers" value={formatNumber(dashboard.data?.followers ?? 0)} hint={`${formatNumber(dashboard.data?.newFollowers ?? 0)} in this period`} icon={<PeopleOutline fontSize="small" />} /> : null}
            {can('centres.view') ? <MetricCard label="Active centres" value={formatNumber(dashboard.data?.activeCentres ?? 0)} icon={<ApartmentOutlined fontSize="small" />} /> : null}
            {can('approvals.view') ? <MetricCard label="Pending approvals" value={formatNumber(dashboard.data?.pendingApprovals ?? 0)} icon={<FactCheckOutlined fontSize="small" />} /> : null}
            {can('hr.view') ? <MetricCard label="Employees" value={formatNumber(dashboard.data?.employees ?? 0)} hint={`${dashboard.data?.presentToday ?? 0} present today`} icon={<BadgeOutlined fontSize="small" />} /> : null}
            {can('finance.view') ? <MetricCard label="Donations" value={formatInr(dashboard.data?.donations ?? 0)} hint="Recorded in this period" icon={<AccountBalanceWalletOutlined fontSize="small" />} /> : null}
            {can('finance.view') ? <MetricCard label="Approved expenses" value={formatInr(dashboard.data?.expenses ?? 0)} icon={<ReceiptLongOutlined fontSize="small" />} /> : null}
            {can('volunteers.view') ? <MetricCard label="Volunteers" value={formatNumber(dashboard.data?.volunteers ?? 0)} icon={<VolunteerActivismOutlined fontSize="small" />} /> : null}
            {can('inventory.view') ? <MetricCard label="Low stock items" value={formatNumber(dashboard.data?.lowStock ?? 0)} icon={<GroupsOutlined fontSize="small" />} /> : null}
          </Box>
          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { lg: '1.2fr 0.8fr' }, mt: 2 }}>
            {can('followers.view') ? (
              <SectionCard title="State-wise followers">
                <BarList items={(dashboard.data?.byState ?? []).map((item) => ({ label: item.name, value: item.value }))} />
              </SectionCard>
            ) : null}
            <SectionCard title="Upcoming events">
              <EventList events={dashboard.data?.upcomingEvents ?? []} />
            </SectionCard>
            {can('followers.view') ? (
              <SectionCard title="District distribution">
                <BarList items={(dashboard.data?.byDistrict ?? []).map((item) => ({ label: item.name, value: item.value }))} />
              </SectionCard>
            ) : null}
            <SectionCard title="Registrations, last 6 months">
              <BarList items={(dashboard.data?.trend ?? []).map((item) => ({ label: item.month, value: item.value }))} />
            </SectionCard>
          </Box>
          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { lg: '1.2fr 0.8fr' }, mt: 2 }}>
            {can('centres.view') ? (
              <SectionCard title="Centre performance">
                <Stack spacing={1.25}>
                  {(dashboard.data?.centres ?? []).map((centre) => (
                    <Stack key={centre.id} direction="row" justifyContent="space-between" component={RouterLink} to={`/centres/${centre.id}`} sx={{ textDecoration: 'none', color: 'inherit' }}>
                      <Typography variant="body2" fontWeight={600}>{centre.name}</Typography>
                      <Typography variant="body2" color="text.secondary">{formatNumber(centre.followers)} followers · {can('finance.view') ? formatInr(centre.donations) : `${centre.events} events`}</Typography>
                    </Stack>
                  ))}
                </Stack>
              </SectionCard>
            ) : null}
            <Stack spacing={2}>
              {can('approvals.view') ? (
                <SectionCard title="Pending approvals" action={<Typography component={RouterLink} to="/approvals" variant="body2" sx={{ color: '#FF8C00', textDecoration: 'none', fontWeight: 600 }}>Open</Typography>}>
                  {(dashboard.data?.approvals ?? []).map((item) => (
                    <Stack key={item.id} direction="row" justifyContent="space-between" sx={{ py: 0.6 }}>
                      <Typography variant="body2">{item.title}</Typography>
                      <StatusChip value="pending" />
                    </Stack>
                  ))}
                  {(dashboard.data?.approvals ?? []).length === 0 ? <Typography variant="body2" color="text.secondary">Nothing is waiting on you.</Typography> : null}
                </SectionCard>
              ) : null}
              <SectionCard title="Recent activity">
                {(dashboard.data?.activity ?? []).map((item) => (
                  <Box key={item.id} sx={{ py: 0.6 }}>
                    <Typography variant="body2">{item.text}</Typography>
                    <Typography variant="caption" color="text.secondary">{formatDate(item.at)}</Typography>
                  </Box>
                ))}
              </SectionCard>
            </Stack>
          </Box>
        </QueryState>
      ) : null}
    </>
  )
}

function FollowerHome({ status, centre, family, donations, events }: { status?: string; centre?: string; family?: number; donations?: number; events: { id: string; title: string; date: string; centre: string }[] }) {
  return (
    <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { md: '0.8fr 1.2fr' } }}>
      <SectionCard title="Your profile">
        <Typography variant="body2">Status</Typography>
        <Box sx={{ mt: 0.5 }}>{status ? <StatusChip value={status} /> : null}</Box>
        <Typography variant="body2" sx={{ mt: 1.5 }}>Centre: {centre}</Typography>
        <Typography variant="body2">Family members: {family ?? 0}</Typography>
        <Typography variant="body2">Donations recorded: {formatInr(donations ?? 0)}</Typography>
      </SectionCard>
      <EventList events={events} />
    </Box>
  )
}

function EventList({ events }: { events: { id: string; title: string; date: string; centre: string; registrations?: number }[] }) {
  if (!events.length) return <Typography variant="body2" color="text.secondary">No upcoming events.</Typography>
  return (
    <Stack spacing={1.25}>
      {events.map((event) => (
        <Stack key={event.id} component={RouterLink} to={`/events/${event.id}`} sx={{ textDecoration: 'none', color: 'inherit' }}>
          <Typography variant="body2" fontWeight={600}>{event.title}</Typography>
          <Typography variant="caption" color="text.secondary">{formatDate(event.date)} · {event.centre}{event.registrations !== undefined ? ` · ${event.registrations} registered` : ''}</Typography>
        </Stack>
      ))}
    </Stack>
  )
}
