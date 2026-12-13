import { MenuItem, TextField } from '@mui/material'
import type { Centre, District, GeoState, Region } from '@/domain/types'

export interface GeoLists {
  states: GeoState[]
  regions: Region[]
  districts: District[]
  centres: Centre[]
}

export function LocationFields({
  geo,
  stateId,
  regionId,
  districtId,
  centreId,
  onChange,
  centreMode = 'active',
  includeCentre = true,
}: {
  geo?: GeoLists
  stateId: string
  regionId: string
  districtId: string
  centreId: string
  onChange: (patch: Partial<{ stateId: string; regionId: string; districtId: string; centreId: string }>) => void
  centreMode?: 'active' | 'any'
  includeCentre?: boolean
}) {
  const regions = geo?.regions.filter((item) => item.stateId === stateId) ?? []
  const districts = geo?.districts.filter((item) => item.regionId === regionId) ?? []
  const centres = (geo?.centres ?? []).filter((item) => item.districtId === districtId && (centreMode === 'any' || item.status === 'active'))
  return (
    <>
      <TextField select label="State" value={stateId} onChange={(event) => onChange({ stateId: event.target.value, regionId: '', districtId: '', centreId: '' })}>
        {geo?.states.map((item) => <MenuItem key={item.id} value={item.id}>{item.name}</MenuItem>)}
      </TextField>
      <TextField select label="Region" value={regionId} disabled={!stateId} onChange={(event) => onChange({ regionId: event.target.value, districtId: '', centreId: '' })}>
        {regions.map((item) => <MenuItem key={item.id} value={item.id}>{item.name}</MenuItem>)}
      </TextField>
      <TextField select label="District" value={districtId} disabled={!regionId} onChange={(event) => onChange({ districtId: event.target.value, centreId: '' })}>
        {districts.map((item) => <MenuItem key={item.id} value={item.id}>{item.name}</MenuItem>)}
      </TextField>
      {includeCentre ? (
        <TextField select label="Centre" value={centreId} disabled={!districtId} onChange={(event) => onChange({ centreId: event.target.value })}>
          {centres.map((item) => <MenuItem key={item.id} value={item.id}>{item.name}</MenuItem>)}
        </TextField>
      ) : null}
    </>
  )
}
