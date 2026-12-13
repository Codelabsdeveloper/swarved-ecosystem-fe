import { zodResolver } from '@hookform/resolvers/zod'
import { Accordion, AccordionDetails, AccordionSummary, Box, Button, MenuItem, Stack, TextField, Typography } from '@mui/material'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom'
import { useApiCommand, useApiQuery } from '@/api/hooks'
import { api } from '@/api/instance'
import { useAuth } from '@/auth/AuthProvider'
import { useDetailCrumb } from '@/components/shell'
import { DataTable } from '@/components/DataTable'
import { DialogForm, MetricCard, PageHeader, QueryState, SectionCard, StatusChip } from '@/components/ui'
import { centreSchema, namedPlaceSchema, reportNarrativeSchema, type CentreInput } from '@/domain/schemas'
import { formatInr, formatNumber } from '@/domain/format'
import { ROLE_LABELS } from '@/domain/types'
import { LocationFields } from '@/features/fields'

export function RegionalPage() {
  const { can } = useAuth()
  const tree = useApiQuery(['tree'], (actor) => api.getRegionalTree(actor))
  const reports = useApiQuery(['regional-reports'], (actor) => api.listRegionalReports(actor), can('regional.view'))
  const [open, setOpen] = useState<'state' | 'region' | 'district' | 'report' | null>(null)
  const geo = useApiQuery(['geography'], (actor) => api.listGeography(actor))
  const stateForm = useForm({ resolver: zodResolver(namedPlaceSchema), defaultValues: { name: '', code: '', stateId: '', regionId: '' } })
  const reportForm = useForm({ resolver: zodResolver(reportNarrativeSchema), defaultValues: { period: new Date().toISOString().slice(0, 7), narrative: '', centreId: '' } })
  const createState = useApiCommand((actor, input: { name: string; code: string }) => api.createState(actor, input), 'State added')
  const createRegion = useApiCommand((actor, input: { name: string; stateId: string }) => api.createRegion(actor, input), 'Region added')
  const createDistrict = useApiCommand((actor, input: { name: string; stateId: string; regionId: string }) => api.createDistrict(actor, input), 'District added')
  const submitReport = useApiCommand((actor, input: { period: string; narrative: string; centreId: string }) => api.submitRegionalReport(actor, input), 'Report submitted')
  const review = useApiCommand((actor, id: string) => api.reviewRegionalReport(actor, id), 'Report reviewed')

  return (
    <>
      <PageHeader
        title="Regional management"
        description="States, regions, districts, and the centres that report through them."
        actions={can('regional.manage') ? (
          <Stack direction="row" spacing={1}>
            <Button variant="outlined" onClick={() => setOpen('state')}>Add state</Button>
            <Button variant="outlined" onClick={() => setOpen('region')}>Add region</Button>
            <Button variant="outlined" onClick={() => setOpen('district')}>Add district</Button>
            <Button variant="contained" onClick={() => setOpen('report')}>Submit report</Button>
          </Stack>
        ) : null}
      />
      <QueryState loading={tree.isLoading} error={tree.error}>
        {(tree.data?.states ?? []).map((state) => (
          <Accordion key={state.id} defaultExpanded disableGutters sx={{ mb: 1, boxShadow: 'none', '&:before': { display: 'none' } }}>
            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
              <Typography fontWeight={600}>{state.name}</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ ml: 1 }}>{state.code} · {formatNumber(state.followers)} followers</Typography>
            </AccordionSummary>
            <AccordionDetails>
              {state.regions.map((region) => (
                <Box key={region.id} sx={{ mb: 2 }}>
                  <Typography variant="subtitle2">{region.name} · {formatNumber(region.followers)}</Typography>
                  {region.districts.map((district) => (
                    <Box key={district.id} sx={{ mt: 1, pl: 1.5 }}>
                      <Typography variant="body2" color="text.secondary">{district.name}</Typography>
                      {district.centres.map((centre) => (
                        <Stack key={centre.id} direction="row" justifyContent="space-between" alignItems="center" sx={{ py: 0.6 }}>
                          <Typography component={RouterLink} to={`/centres/${centre.id}`} variant="body2" sx={{ color: 'inherit', textDecoration: 'none', fontWeight: 600 }}>{centre.name}</Typography>
                          <Stack direction="row" spacing={1} alignItems="center">
                            <Typography variant="caption" color="text.secondary">{centre.coordinator}</Typography>
                            <StatusChip value={centre.status} />
                          </Stack>
                        </Stack>
                      ))}
                    </Box>
                  ))}
                </Box>
              ))}
            </AccordionDetails>
          </Accordion>
        ))}
      </QueryState>
      <SectionCard title="Periodic reports">
        <Stack spacing={1.25} sx={{ mt: 1 }}>
          {(reports.data ?? []).map((report) => (
            <Stack key={report.id} direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" spacing={1}>
              <Box>
                <Typography variant="body2" fontWeight={600}>{report.period} · {report.submittedByName}</Typography>
                <Typography variant="body2" color="text.secondary">{report.narrative}</Typography>
                <Typography variant="caption" color="text.secondary">{formatNumber(report.followerCount)} followers · {formatInr(report.donationTotal)}</Typography>
              </Box>
              <Stack direction="row" spacing={1} alignItems="center">
                <StatusChip value={report.status} />
                {report.status === 'submitted' && can('settings.manage') ? <Button size="small" onClick={() => review.mutate(report.id)}>Mark reviewed</Button> : null}
              </Stack>
            </Stack>
          ))}
        </Stack>
      </SectionCard>
      <DialogForm title="Add state" open={open === 'state'} onClose={() => setOpen(null)} loading={createState.isPending} onSubmit={stateForm.handleSubmit((input) => { void createState.mutateAsync({ name: input.name, code: input.code }).then(() => setOpen(null)) })}>
        <TextField label="State" {...stateForm.register('name')} />
        <TextField label="Code" {...stateForm.register('code')} />
      </DialogForm>
      <PlaceDialog title="Add region" open={open === 'region'} geo={geo.data} onClose={() => setOpen(null)} onSave={(input) => createRegion.mutate(input)} />
      <PlaceDialog title="Add district" open={open === 'district'} geo={geo.data} district onClose={() => setOpen(null)} onSave={(input) => createDistrict.mutate(input)} />
      <DialogForm title="Submit regional report" open={open === 'report'} onClose={() => setOpen(null)} loading={submitReport.isPending} onSubmit={reportForm.handleSubmit((input) => { void submitReport.mutateAsync(input).then(() => setOpen(null)) })}>
        <TextField label="Period" type="month" slotProps={{ inputLabel: { shrink: true } }} {...reportForm.register('period')} />
        <TextField select label="Centre" value={reportForm.watch('centreId')} onChange={(event) => reportForm.setValue('centreId', event.target.value)}>
          <MenuItem value="">My assigned area</MenuItem>
          {geo.data?.centres.map((centre) => <MenuItem key={centre.id} value={centre.id}>{centre.name}</MenuItem>)}
        </TextField>
        <TextField label="Report" multiline minRows={4} {...reportForm.register('narrative')} />
      </DialogForm>
    </>
  )
}

function PlaceDialog({ title, open, district, geo, onClose, onSave }: { title: string; open: boolean; district?: boolean; geo?: { states: { id: string; name: string }[]; regions: { id: string; stateId: string; name: string }[] }; onClose: () => void; onSave: (input: { name: string; stateId: string; regionId: string }) => void }) {
  const [name, setName] = useState('')
  const [stateId, setStateId] = useState('')
  const [regionId, setRegionId] = useState('')
  return (
    <DialogForm title={title} open={open} onClose={onClose} onSubmit={() => onSave({ name, stateId, regionId })}>
      <TextField label="Name" value={name} onChange={(event) => setName(event.target.value)} />
      <TextField select label="State" value={stateId} onChange={(event) => { setStateId(event.target.value); setRegionId('') }}>
        {geo?.states.map((item) => <MenuItem key={item.id} value={item.id}>{item.name}</MenuItem>)}
      </TextField>
      {district ? (
        <TextField select label="Region" value={regionId} onChange={(event) => setRegionId(event.target.value)}>
          {geo?.regions.filter((item) => item.stateId === stateId).map((item) => <MenuItem key={item.id} value={item.id}>{item.name}</MenuItem>)}
        </TextField>
      ) : null}
    </DialogForm>
  )
}

export function CentresPage() {
  const navigate = useNavigate()
  const { can } = useAuth()
  const tree = useApiQuery(['tree'], (actor) => api.getRegionalTree(actor))
  const [open, setOpen] = useState(false)
  const rows = (tree.data?.states ?? []).flatMap((state) => state.regions.flatMap((region) => region.districts.flatMap((district) => district.centres.map((centre) => ({ ...centre, district: district.name, state: state.name })))))
  return (
    <>
      <PageHeader title="Centres" description="Local centres registered with Swarved Mandir Dham." actions={can('centres.manage') ? <Button variant="contained" onClick={() => setOpen(true)}>Register centre</Button> : null} />
      <DataTable
        columns={[
          { key: 'name', header: 'Centre', render: (row) => row.name },
          { key: 'code', header: 'Code', render: (row) => row.code },
          { key: 'city', header: 'City', render: (row) => row.city },
          { key: 'district', header: 'District', render: (row) => row.district },
          { key: 'coordinator', header: 'Coordinator', render: (row) => row.coordinator },
          { key: 'followers', header: 'Followers', align: 'right', render: (row) => formatNumber(row.followers) },
          { key: 'status', header: 'Status', render: (row) => <StatusChip value={row.status} /> },
        ]}
        rows={rows}
        rowKey={(row) => row.id}
        page={1}
        pageSize={Math.max(rows.length, 1)}
        total={rows.length}
        onPageChange={() => undefined}
        onRowClick={(row) => navigate(`/centres/${row.id}`)}
      />
      <CentreDialog open={open} onClose={() => setOpen(false)} />
    </>
  )
}

export function CentreDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const geo = useApiQuery(['geography'], (actor) => api.listGeography(actor))
  const form = useForm<CentreInput>({ resolver: zodResolver(centreSchema), defaultValues: { name: '', code: '', stateId: '', regionId: '', districtId: '', address: '', city: '', pincode: '', phone: '', establishedOn: '' } })
  const create = useApiCommand((actor, input: CentreInput) => api.createCentre(actor, input), 'Centre request saved')
  const values = form.watch()
  return (
    <DialogForm title="Register centre" open={open} onClose={onClose} loading={create.isPending} onSubmit={form.handleSubmit((input) => { void create.mutateAsync(input).then(onClose) })}>
      <TextField label="Name" {...form.register('name')} />
      <TextField label="Code" {...form.register('code')} />
      <LocationFields geo={geo.data} includeCentre={false} centreMode="any" stateId={values.stateId} regionId={values.regionId} districtId={values.districtId} centreId="" onChange={(patch) => { for (const [key, value] of Object.entries(patch)) form.setValue(key as 'stateId', value ?? '') }} />
      <TextField label="Address" {...form.register('address')} />
      <TextField label="City" {...form.register('city')} />
      <TextField label="PIN code" {...form.register('pincode')} />
      <TextField label="Phone" {...form.register('phone')} />
      <TextField label="Established" type="date" slotProps={{ inputLabel: { shrink: true } }} {...form.register('establishedOn')} />
    </DialogForm>
  )
}

export function CentreDetailPage() {
  const { id = '' } = useParams()
  const { can, user } = useAuth()
  const detail = useApiQuery(['centre', id], (actor) => api.getCentre(actor, id))
  const people = useApiQuery(['assignable'], (actor) => api.listAssignableUsers(actor), can('centres.manage'))
  const [userId, setUserId] = useState('')
  const [reason, setReason] = useState('')
  const assign = useApiCommand((actor, input: { userId: string; reason: string }) => api.assignCoordinator(actor, id, input.userId, input.reason), 'Coordinator assignment saved')
  useDetailCrumb(detail.data?.centre.name)
  const centre = detail.data?.centre
  return (
    <QueryState loading={detail.isLoading} error={detail.error}>
      {detail.data && centre ? (
        <>
          {centre.photo ? <Box sx={{ height: 220, borderRadius: 2, mb: 2, backgroundImage: `url(${centre.photo})`, backgroundSize: 'cover', backgroundPosition: 'center' }} /> : null}
          <PageHeader title={centre.name} description={`${centre.code} · ${detail.data.districtName}, ${detail.data.stateName}`} actions={<StatusChip value={centre.status} />} />
          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { md: 'repeat(3, 1fr)' }, mb: 2 }}>
            <MetricCard label="Followers" value={formatNumber(detail.data.followers)} icon={<span />} />
            <MetricCard label="Donations this year" value={formatInr(detail.data.donations)} icon={<span />} />
            <MetricCard label="Upcoming events" value={formatNumber(detail.data.upcomingEvents)} icon={<span />} />
          </Box>
          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { lg: '1fr 1fr' } }}>
            <SectionCard title="Centre">
              <Typography variant="body2">Coordinator: {detail.data.coordinatorName}</Typography>
              <Typography variant="body2" sx={{ mt: 1 }}>{centre.address}, {centre.city} {centre.pincode}</Typography>
              <Typography variant="body2">Phone: {centre.phone || '—'}</Typography>
              <Typography variant="body2">Established: {centre.establishedOn}</Typography>
              <Typography variant="body2">{detail.data.regionName}</Typography>
            </SectionCard>
            {can('centres.manage') ? (
              <SectionCard title="Assign coordinator">
                <Stack spacing={1.5}>
                  <TextField select label="Person" value={userId} onChange={(event) => setUserId(event.target.value)}>
                    {(people.data ?? []).map((item) => <MenuItem key={item.id} value={item.id}>{item.name} · {ROLE_LABELS[item.role]}</MenuItem>)}
                  </TextField>
                  <TextField label="Reason" value={reason} onChange={(event) => setReason(event.target.value)} />
                  <Button variant="contained" disabled={!userId} onClick={() => assign.mutate({ userId, reason: reason || `Assigned by ${user?.name ?? 'office'}` })}>Save assignment</Button>
                </Stack>
              </SectionCard>
            ) : null}
            <SectionCard title="Recent followers">
              {detail.data.recentFollowers.map((item) => (
                <Stack key={item.id} direction="row" justifyContent="space-between" component={RouterLink} to={`/followers/${item.id}`} sx={{ py: 0.5, textDecoration: 'none', color: 'inherit' }}>
                  <Typography variant="body2">{item.name}</Typography>
                  <StatusChip value={item.status} />
                </Stack>
              ))}
            </SectionCard>
          </Box>
        </>
      ) : null}
    </QueryState>
  )
}
