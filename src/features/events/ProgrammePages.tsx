import { zodResolver } from '@hookform/resolvers/zod'
import { Box, Button, Checkbox, MenuItem, Stack, TextField, Typography } from '@mui/material'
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
import { assignmentSchema, eventSchema, participantSchema, volunteerSchema, type EventInput, type VolunteerInput } from '@/domain/schemas'
import { EVENT_CATEGORIES } from '@/domain/types'

export function EventsPage() {
  const { can } = useAuth()
  const navigate = useNavigate()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [open, setOpen] = useState(false)
  const events = useApiQuery(['events', page, search], (actor) => api.listEvents(actor, { page, pageSize: 10, search }))
  return (
    <>
      <PageHeader title="Events" description="Programmes, satsang, camps, and seva across centres." actions={can('events.manage') ? <Button variant="contained" onClick={() => setOpen(true)}>Create event</Button> : null} />
      <TextField size="small" label="Search" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} sx={{ mb: 2, maxWidth: 280 }} />
      <DataTable
        columns={[
          { key: 'title', header: 'Event', render: (row) => row.title },
          { key: 'category', header: 'Category', render: (row) => row.category },
          { key: 'centre', header: 'Centre', render: (row) => row.centreName },
          { key: 'date', header: 'Starts', render: (row) => formatDate(row.startDate) },
          { key: 'registered', header: 'Registered', align: 'right', render: (row) => `${row.registered}/${row.capacity}` },
          { key: 'status', header: 'Status', render: (row) => <StatusChip value={row.status} /> },
        ]}
        rows={events.data?.rows ?? []}
        rowKey={(row) => row.id}
        page={page}
        pageSize={10}
        total={events.data?.total ?? 0}
        onPageChange={setPage}
        onRowClick={(row) => navigate(`/events/${row.id}`)}
      />
      <EventDialog open={open} onClose={() => setOpen(false)} />
    </>
  )
}

function EventDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const geo = useApiQuery(['geography'], (actor) => api.listGeography(actor))
  const form = useForm<EventInput>({ resolver: zodResolver(eventSchema), defaultValues: { title: '', category: 'Satsang', description: '', centreId: '', venue: '', startDate: '', endDate: '', capacity: 50, coordinatorName: '', status: 'published' } })
  const save = useApiCommand((actor, input: EventInput) => api.createEvent(actor, input), 'Event created')
  return (
    <DialogForm title="Create event" open={open} onClose={onClose} loading={save.isPending} onSubmit={form.handleSubmit((input) => { void save.mutateAsync(input).then(onClose) })}>
      <TextField label="Title" {...form.register('title')} />
      <TextField select label="Category" value={form.watch('category')} onChange={(event) => form.setValue('category', event.target.value as EventInput['category'])}>
        {EVENT_CATEGORIES.map((item) => <MenuItem key={item} value={item}>{item}</MenuItem>)}
      </TextField>
      <TextField label="Description" {...form.register('description')} />
      <TextField select label="Centre" value={form.watch('centreId')} onChange={(event) => form.setValue('centreId', event.target.value)}>
        {geo.data?.centres.map((item) => <MenuItem key={item.id} value={item.id}>{item.name}</MenuItem>)}
      </TextField>
      <TextField label="Venue" {...form.register('venue')} />
      <TextField label="Starts" type="date" slotProps={{ inputLabel: { shrink: true } }} {...form.register('startDate')} />
      <TextField label="Ends" type="date" slotProps={{ inputLabel: { shrink: true } }} {...form.register('endDate')} />
      <TextField label="Capacity" type="number" {...form.register('capacity', { valueAsNumber: true })} />
      <TextField label="Coordinator" {...form.register('coordinatorName')} />
      <TextField select label="Status" value={form.watch('status')} onChange={(event) => form.setValue('status', event.target.value as EventInput['status'])}>
        <MenuItem value="published">Published</MenuItem>
        <MenuItem value="draft">Draft</MenuItem>
      </TextField>
    </DialogForm>
  )
}

export function EventDetailPage() {
  const { id = '' } = useParams()
  const { can, user } = useAuth()
  const detail = useApiQuery(['event', id], (actor) => api.getEvent(actor, id))
  useDetailCrumb(detail.data?.event.title)
  const form = useForm({ resolver: zodResolver(participantSchema), defaultValues: { name: user?.name ?? '', phone: user?.phone ?? '' } })
  const register = useApiCommand((actor, input: { name: string; phone: string }) => api.registerForEvent(actor, id, input), 'Registration saved')
  const attend = useApiCommand((actor, input: { participantId: string; attended: boolean }) => api.setEventAttendance(actor, input.participantId, input.attended))
  const event = detail.data?.event
  return (
    <QueryState loading={detail.isLoading} error={detail.error}>
      {detail.data && event ? (
        <>
          <PageHeader title={event.title} description={`${event.category} · ${detail.data.centreName} · ${formatDate(event.startDate)}`} actions={<StatusChip value={event.status} />} />
          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { md: '1.1fr 0.9fr' } }}>
            <SectionCard title="Schedule">
              <Typography variant="body2">{event.description}</Typography>
              <Typography variant="body2" sx={{ mt: 1 }}>Venue: {event.venue}</Typography>
              <Typography variant="body2">Coordinator: {event.coordinatorName}</Typography>
              <Typography variant="body2">Capacity: {detail.data.participants.length} / {event.capacity}</Typography>
            </SectionCard>
            {can('events.register') && event.status === 'published' ? (
              <SectionCard title="Register">
                <Box component="form" onSubmit={form.handleSubmit((input) => register.mutate(input))} sx={{ display: 'grid', gap: 1.5 }}>
                  <TextField label="Name" {...form.register('name')} disabled={user?.role === 'follower'} />
                  <TextField label="Mobile" {...form.register('phone')} disabled={user?.role === 'follower'} />
                  <Button type="submit" variant="contained" loading={register.isPending}>Register</Button>
                </Box>
              </SectionCard>
            ) : null}
            <SectionCard title="Participants">
              {detail.data.participants.map((person) => (
                <Stack key={person.id} direction="row" alignItems="center" justifyContent="space-between">
                  <Typography variant="body2">{person.name} · {person.phone}</Typography>
                  {can('events.manage') ? <Checkbox checked={person.attended} onChange={(event) => attend.mutate({ participantId: person.id, attended: event.target.checked })} /> : <Typography variant="caption">{person.attended ? 'Attended' : 'Registered'}</Typography>}
                </Stack>
              ))}
            </SectionCard>
          </Box>
        </>
      ) : null}
    </QueryState>
  )
}

export function VolunteersPage() {
  const { can } = useAuth()
  const [page, setPage] = useState(1)
  const [open, setOpen] = useState(false)
  const [assignOpen, setAssignOpen] = useState(false)
  const volunteers = useApiQuery(['volunteers', page], (actor) => api.listVolunteers(actor, { page, pageSize: 10 }))
  return (
    <>
      <PageHeader title="Volunteers" description="Skills, availability, centre allocation, and event assignments." actions={can('volunteers.manage') ? <Stack direction="row" spacing={1}><Button variant="outlined" onClick={() => setAssignOpen(true)}>Assign</Button><Button variant="contained" onClick={() => setOpen(true)}>Register volunteer</Button></Stack> : null} />
      <DataTable
        columns={[
          { key: 'name', header: 'Name', render: (row) => row.name },
          { key: 'phone', header: 'Mobile', render: (row) => row.phone },
          { key: 'skills', header: 'Skills', render: (row) => row.skills.join(', ') },
          { key: 'availability', header: 'Availability', render: (row) => row.availability },
          { key: 'centre', header: 'Centre', render: (row) => row.centreName },
          { key: 'status', header: 'Status', render: (row) => <StatusChip value={row.status} /> },
        ]}
        rows={volunteers.data?.rows ?? []}
        rowKey={(row) => row.id}
        page={page}
        pageSize={10}
        total={volunteers.data?.total ?? 0}
        onPageChange={setPage}
      />
      <VolunteerDialog open={open} onClose={() => setOpen(false)} />
      <AssignDialog open={assignOpen} onClose={() => setAssignOpen(false)} />
    </>
  )
}

function VolunteerDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const geo = useApiQuery(['geography'], (actor) => api.listGeography(actor))
  const form = useForm<VolunteerInput>({ resolver: zodResolver(volunteerSchema), defaultValues: { name: '', phone: '', email: '', skills: '', interests: '', availability: '', centreId: '' } })
  const save = useApiCommand((actor, input: VolunteerInput) => api.createVolunteer(actor, input), 'Volunteer registered')
  return (
    <DialogForm title="Register volunteer" open={open} onClose={onClose} loading={save.isPending} onSubmit={form.handleSubmit((input) => { void save.mutateAsync(input).then(onClose) })}>
      <TextField label="Name" {...form.register('name')} />
      <TextField label="Mobile" {...form.register('phone')} />
      <TextField label="Email" {...form.register('email')} />
      <TextField label="Skills" helperText="Separate with commas" {...form.register('skills')} />
      <TextField label="Interests" {...form.register('interests')} />
      <TextField label="Availability" {...form.register('availability')} />
      <TextField select label="Centre" value={form.watch('centreId')} onChange={(event) => form.setValue('centreId', event.target.value)}>
        {geo.data?.centres.map((item) => <MenuItem key={item.id} value={item.id}>{item.name}</MenuItem>)}
      </TextField>
    </DialogForm>
  )
}

function AssignDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const volunteers = useApiQuery(['volunteers', 'assign'], (actor) => api.listVolunteers(actor, { page: 1, pageSize: 200 }))
  const events = useApiQuery(['events', 'assign'], (actor) => api.listEvents(actor, { page: 1, pageSize: 50, status: 'published' }))
  const form = useForm({ resolver: zodResolver(assignmentSchema), defaultValues: { volunteerId: '', eventId: '', role: '' } })
  const save = useApiCommand((actor, input: { volunteerId: string; eventId: string; role: string }) => api.assignVolunteer(actor, input), 'Volunteer assigned')
  return (
    <DialogForm title="Assign to an event" open={open} onClose={onClose} loading={save.isPending} onSubmit={form.handleSubmit((input) => { void save.mutateAsync(input).then(onClose) })}>
      <TextField select label="Volunteer" value={form.watch('volunteerId')} onChange={(event) => form.setValue('volunteerId', event.target.value)}>
        {(volunteers.data?.rows ?? []).map((item) => <MenuItem key={item.id} value={item.id}>{item.name}</MenuItem>)}
      </TextField>
      <TextField select label="Event" value={form.watch('eventId')} onChange={(event) => form.setValue('eventId', event.target.value)}>
        {(events.data?.rows ?? []).map((item) => <MenuItem key={item.id} value={item.id}>{item.title}</MenuItem>)}
      </TextField>
      <TextField label="Role" {...form.register('role')} />
    </DialogForm>
  )
}
