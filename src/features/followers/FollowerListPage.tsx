import { Button, MenuItem, Stack, TextField } from '@mui/material'
import { useState } from 'react'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import { useApiQuery } from '@/api/hooks'
import { api } from '@/api/instance'
import { useAuth } from '@/auth/AuthProvider'
import { DataTable } from '@/components/DataTable'
import { PageHeader, StatusChip } from '@/components/ui'
import { downloadCsv, formatDate } from '@/domain/format'
import { LocationFields } from '@/features/fields'

export function FollowerListPage() {
  const navigate = useNavigate()
  const { can, user } = useAuth()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [page, setPage] = useState(1)
  const [place, setPlace] = useState({ stateId: '', regionId: '', districtId: '', centreId: '' })
  const geo = useApiQuery(['geography'], (actor) => api.listGeography(actor))
  const query = useApiQuery(['followers', search, status, page, place], (actor) => api.listFollowers(actor, { search, status, page, pageSize: 10, ...place }))

  return (
    <>
      <PageHeader
        title="Followers"
        description="Search, verify, and maintain follower records for the centres in your area."
        actions={can('followers.create') ? <Button component={RouterLink} to="/followers/new" variant="contained">Register follower</Button> : null}
      />
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} sx={{ mb: 2 }} useFlexGap flexWrap="wrap">
        <TextField size="small" label="Search" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} sx={{ minWidth: 220 }} />
        <TextField size="small" select label="Status" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1) }} sx={{ minWidth: 140 }}>
          {['all', 'pending', 'verified', 'inactive', 'rejected'].map((item) => <MenuItem key={item} value={item}>{item}</MenuItem>)}
        </TextField>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ flex: 1, '& .MuiTextField-root': { minWidth: 140 } }}>
          <LocationFields geo={geo.data} {...place} onChange={(patch) => { setPlace((current) => ({ ...current, ...patch })); setPage(1) }} />
        </Stack>
        {can('reports.view') ? (
          <Button variant="outlined" onClick={async () => {
            if (!user) return
            const exported = await api.listFollowers(user, { search, status, page: 1, pageSize: 5000, ...place })
            downloadCsv('followers.csv', [
              { key: 'id', header: 'Follower ID' },
              { key: 'name', header: 'Name' },
              { key: 'phone', header: 'Mobile' },
              { key: 'centreName', header: 'Centre' },
              { key: 'status', header: 'Status' },
              { key: 'registrationDate', header: 'Registered' },
            ], exported.rows)
          }}>Export</Button>
        ) : null}
      </Stack>
      <DataTable
        columns={[
          { key: 'id', header: 'Follower ID', render: (row) => row.id },
          { key: 'name', header: 'Name', render: (row) => row.name },
          { key: 'phone', header: 'Mobile', render: (row) => row.phone },
          { key: 'centre', header: 'Centre', render: (row) => row.centreName },
          { key: 'district', header: 'District', render: (row) => row.districtName },
          { key: 'status', header: 'Status', render: (row) => <StatusChip value={row.status} /> },
          { key: 'date', header: 'Registered', render: (row) => formatDate(row.registrationDate) },
        ]}
        rows={query.data?.rows ?? []}
        rowKey={(row) => row.id}
        page={page}
        pageSize={10}
        total={query.data?.total ?? 0}
        onPageChange={setPage}
        onRowClick={(row) => navigate(`/followers/${row.id}`)}
        empty={query.isLoading ? 'Loading followers…' : 'No followers match this view.'}
      />
    </>
  )
}
