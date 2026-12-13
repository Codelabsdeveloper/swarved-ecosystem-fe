import { zodResolver } from '@hookform/resolvers/zod'
import { Box, Button, MenuItem, Stack, Tab, Tabs, TextField, Typography } from '@mui/material'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useParams } from 'react-router-dom'
import { useApiCommand, useApiQuery } from '@/api/hooks'
import { api } from '@/api/instance'
import { useAuth } from '@/auth/AuthProvider'
import { useDetailCrumb } from '@/components/shell'
import { DataTable } from '@/components/DataTable'
import { DialogForm, PageHeader, QueryState, SectionCard, StatusChip } from '@/components/ui'
import { formatDate, formatInr, personName } from '@/domain/format'
import { profileUpdateSchema, type ProfileUpdateInput } from '@/domain/schemas'
import type { FollowerStatus } from '@/domain/types'
import { LocationFields } from '@/features/fields'

export function FollowerProfilePage() {
  const { id = '' } = useParams()
  const { can, user } = useAuth()
  const profile = useApiQuery(['follower', id], (actor) => api.getFollower(actor, id))
  const follower = profile.data?.follower
  useDetailCrumb(follower ? personName(follower.firstName, follower.lastName) : undefined)
  const [tab, setTab] = useState(0)
  const [transferOpen, setTransferOpen] = useState(false)
  const [place, setPlace] = useState({ stateId: '', regionId: '', districtId: '', centreId: '' })
  const [reason, setReason] = useState('')
  const [relation, setRelation] = useState('Member')
  const [memberId, setMemberId] = useState('')
  const geo = useApiQuery(['geography'], (actor) => api.listGeography(actor))
  const families = useApiQuery(['families'], (actor) => api.listFamilies(actor), can('followers.update'))
  const candidates = useApiQuery(['followers', 'link'], (actor) => api.listFollowers(actor, { page: 1, pageSize: 200, status: 'all' }), can('followers.update'))
  const status = useApiCommand((actor, next: FollowerStatus) => api.setFollowerStatus(actor, id, next), 'Follower status updated')
  const transfer = useApiCommand((actor, input: { centreId: string; reason: string }) => api.requestTransfer(actor, id, input.centreId, input.reason), 'Transfer submitted for approval')
  const link = useApiCommand((actor, input: { familyId: string; followerId: string; relation: string }) => api.linkFamilyMember(actor, input.familyId, input.followerId, input.relation), 'Family member linked')
  const update = useApiCommand((actor, input: ProfileUpdateInput) => api.updateFollower(actor, id, input), user?.role === 'follower' ? 'Update submitted for approval' : 'Profile updated')
  const form = useForm<ProfileUpdateInput>({
    resolver: zodResolver(profileUpdateSchema),
    values: follower ? {
      phone: follower.phone,
      email: follower.email,
      addressLine1: follower.addressLine1,
      addressLine2: follower.addressLine2,
      city: follower.city,
      pincode: follower.pincode,
      occupation: follower.occupation,
    } : undefined,
  })

  return (
    <QueryState loading={profile.isLoading} error={profile.error}>
      {profile.data && follower ? (
        <>
          <PageHeader
            title={personName(follower.firstName, follower.lastName)}
            description={`${follower.id} · ${profile.data.centreName}`}
            actions={
              <Stack direction="row" spacing={1}>
                <StatusChip value={follower.status} />
                {can('followers.verify') && follower.status !== 'verified' ? <Button variant="contained" onClick={() => status.mutate('verified')} loading={status.isPending}>Verify</Button> : null}
                {can('followers.verify') && follower.status === 'verified' ? <Button variant="outlined" onClick={() => status.mutate('inactive')}>Mark inactive</Button> : null}
                {can('followers.update') || user?.followerId === follower.id ? <Button variant="outlined" onClick={() => setTransferOpen(true)}>Request transfer</Button> : null}
              </Stack>
            }
          />
          <Tabs value={tab} onChange={(_event, next) => setTab(next)} sx={{ mb: 2, borderBottom: '1px solid #EEEEEE' }}>
            {['Personal', 'Family', 'Address', 'Centre', 'Registration', 'Activity'].map((label) => <Tab key={label} label={label} />)}
          </Tabs>
          {tab === 0 ? (
            <SectionCard title="Personal information">
              <Info rows={[
                ['Gender', follower.gender],
                ['Date of birth', formatDate(follower.dateOfBirth)],
                ['Mobile', follower.phone],
                ['Email', follower.email || '—'],
                ['Occupation', follower.occupation || '—'],
                ['Status', follower.status],
              ]} />
            </SectionCard>
          ) : null}
          {tab === 1 ? (
            <Stack spacing={2}>
              <SectionCard title={profile.data.familyName ?? 'No family linked'}>
                <DataTable
                  columns={[
                    { key: 'name', header: 'Name', render: (row) => row.name },
                    { key: 'relation', header: 'Relation', render: (row) => row.relation },
                    { key: 'phone', header: 'Mobile', render: (row) => row.phone },
                    { key: 'status', header: 'Status', render: (row) => <StatusChip value={row.status} /> },
                  ]}
                  rows={profile.data.members}
                  rowKey={(row) => row.id}
                  page={1}
                  pageSize={20}
                  total={profile.data.members.length}
                  onPageChange={() => undefined}
                />
              </SectionCard>
              {can('followers.update') && profile.data.follower.familyId ? (
                <SectionCard title="Link another member">
                  <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5}>
                    <TextField select label="Follower" value={memberId} onChange={(event) => setMemberId(event.target.value)} sx={{ minWidth: 240 }}>
                      {(candidates.data?.rows ?? []).filter((item) => item.id !== follower.id).map((item) => <MenuItem key={item.id} value={item.id}>{item.name} · {item.id}</MenuItem>)}
                    </TextField>
                    <TextField label="Relation" value={relation} onChange={(event) => setRelation(event.target.value)} />
                    <Button variant="contained" disabled={!memberId} onClick={() => link.mutate({ familyId: profile.data!.follower.familyId!, followerId: memberId, relation })}>Link</Button>
                  </Stack>
                </SectionCard>
              ) : null}
              {can('followers.update') && !follower.familyId ? (
                <SectionCard title="Attach to a family">
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                    <TextField select label="Family" value={memberId} onChange={(event) => setMemberId(event.target.value)} sx={{ minWidth: 240 }}>
                      {(families.data ?? []).map((item) => <MenuItem key={item.id} value={item.id}>{item.name}</MenuItem>)}
                    </TextField>
                    <TextField label="Relation" value={relation} onChange={(event) => setRelation(event.target.value)} />
                    <Button variant="contained" disabled={!memberId} onClick={() => link.mutate({ familyId: memberId, followerId: follower.id, relation })}>Attach</Button>
                  </Stack>
                </SectionCard>
              ) : null}
            </Stack>
          ) : null}
          {tab === 2 ? (
            <SectionCard title={user?.role === 'follower' ? 'Request an address update' : 'Address'}>
              <Box component="form" onSubmit={form.handleSubmit((input) => update.mutate(input))} sx={{ display: 'grid', gap: 2, gridTemplateColumns: { md: '1fr 1fr' }, maxWidth: 760 }}>
                <TextField label="Mobile" {...form.register('phone')} error={Boolean(form.formState.errors.phone)} helperText={form.formState.errors.phone?.message} />
                <TextField label="Email" {...form.register('email')} />
                <TextField label="Address" {...form.register('addressLine1')} />
                <TextField label="Address line 2" {...form.register('addressLine2')} />
                <TextField label="City" {...form.register('city')} />
                <TextField label="PIN code" {...form.register('pincode')} />
                <TextField label="Occupation" {...form.register('occupation')} />
                <Box sx={{ gridColumn: '1 / -1' }}>
                  <Button type="submit" variant="contained" loading={update.isPending}>{user?.role === 'follower' ? 'Submit for approval' : 'Save changes'}</Button>
                </Box>
              </Box>
            </SectionCard>
          ) : null}
          {tab === 3 ? (
            <SectionCard title="Centre details">
              <Info rows={[
                ['Centre', profile.data.centreName],
                ['District', profile.data.districtName],
                ['Region', profile.data.regionName],
                ['State', profile.data.stateName],
                ['Source', follower.source],
              ]} />
            </SectionCard>
          ) : null}
          {tab === 4 ? (
            <SectionCard title="Registration history">
              <Info rows={[['Registered', formatDate(follower.registrationDate)], ['Source', follower.source], ['Current status', follower.status]]} />
              <Stack spacing={1.25} sx={{ mt: 2 }}>
                {profile.data.history.map((item) => (
                  <Box key={item.id}>
                    <Typography variant="body2" fontWeight={600}>{item.action}</Typography>
                    <Typography variant="caption" color="text.secondary">{item.actorName} · {formatDate(item.at)} {item.details}</Typography>
                  </Box>
                ))}
                {profile.data.history.length === 0 ? <Typography variant="body2" color="text.secondary">No history yet.</Typography> : null}
              </Stack>
            </SectionCard>
          ) : null}
          {tab === 5 ? (
            <Stack spacing={2}>
              <SectionCard title="Events">
                {profile.data.events.length === 0 ? <Typography variant="body2" color="text.secondary">No event participation yet.</Typography> : profile.data.events.map((item) => (
                  <Typography key={item.eventId} variant="body2">{item.title} · {formatDate(item.date)} · {item.attended ? 'Attended' : 'Registered'}</Typography>
                ))}
              </SectionCard>
              <SectionCard title="Donations">
                {profile.data.donations.length === 0 ? <Typography variant="body2" color="text.secondary">No donations recorded.</Typography> : profile.data.donations.map((item) => (
                  <Typography key={item.id} variant="body2">{item.receiptNo} · {formatDate(item.date)} · {formatInr(item.amount)} · {item.purpose}</Typography>
                ))}
              </SectionCard>
            </Stack>
          ) : null}
          <DialogForm title="Request centre transfer" open={transferOpen} onClose={() => setTransferOpen(false)} loading={transfer.isPending} submitLabel="Submit" onSubmit={() => transfer.mutate({ centreId: place.centreId, reason })}>
            <LocationFields geo={geo.data} {...place} onChange={(patch) => setPlace((current) => ({ ...current, ...patch }))} />
            <TextField label="Reason" value={reason} onChange={(event) => setReason(event.target.value)} multiline minRows={3} />
          </DialogForm>
        </>
      ) : null}
    </QueryState>
  )
}

function Info({ rows }: { rows: [string, string][] }) {
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: { sm: '180px minmax(0, 1fr)' }, gap: 1 }}>
      {rows.flatMap(([label, value]) => [
        <Typography key={`${label}-l`} variant="body2" color="text.secondary">{label}</Typography>,
        <Typography key={`${label}-v`} variant="body2" sx={{ overflowWrap: 'anywhere', textTransform: label === 'Gender' || label === 'Status' || label === 'Current status' || label === 'Source' ? 'capitalize' : 'none' }}>{value}</Typography>,
      ])}
    </Box>
  )
}
