import { zodResolver } from '@hookform/resolvers/zod'
import { Alert, Box, Button, Checkbox, FormControlLabel, MenuItem, Stack, TextField, Typography } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import { useApiCommand, useApiQuery } from '@/api/hooks'
import { api } from '@/api/instance'
import { useAuth } from '@/auth/AuthProvider'
import { useToast } from '@/components/feedback'
import { PageHeader, SectionCard } from '@/components/ui'
import { ApiError } from '@/domain/errors'
import { followerSchema, selfRegisterSchema, type FollowerInput } from '@/domain/schemas'
import { LocationFields, type GeoLists } from '@/features/fields'

const empty: FollowerInput = {
  firstName: '', lastName: '', gender: 'female', dateOfBirth: '', phone: '', email: '', occupation: '',
  stateId: '', regionId: '', districtId: '', centreId: '', addressLine1: '', addressLine2: '', city: '', pincode: '',
  familyMode: 'none', familyName: '', existingFamilyId: '', relation: '', notes: '', portalAccess: false, password: '', acknowledgeDuplicate: false,
}

type Duplicate = { id: string; name: string; phone: string; centreName: string }

export function FollowerForm({ mode }: { mode: 'staff' | 'self' }) {
  const navigate = useNavigate()
  const toast = useToast()
  const { user } = useAuth()
  const staffGeo = useApiQuery(['geography'], (actor) => api.listGeography(actor), mode === 'staff')
  const publicGeo = useQuery({ queryKey: ['public-geo'], queryFn: () => api.publicGeography(), enabled: mode === 'self' })
  const families = useApiQuery(['families'], (actor) => api.listFamilies(actor), mode === 'staff')
  const geo = (mode === 'self' ? publicGeo.data : staffGeo.data) as GeoLists | undefined
  const [duplicates, setDuplicates] = useState<Duplicate[] | null>(null)
  const [formError, setFormError] = useState('')
  const form = useForm<FollowerInput>({
    resolver: zodResolver(mode === 'self' ? selfRegisterSchema : followerSchema),
    defaultValues: empty,
  })
  const create = useApiCommand((actor, input: FollowerInput) => api.createFollower(actor, input), 'Follower registered')
  const values = form.watch()

  useEffect(() => {
    if (!geo || !user || mode !== 'staff') return
    if (user.stateId && !form.getValues('stateId')) form.setValue('stateId', user.stateId)
    if (user.regionId) form.setValue('regionId', user.regionId)
    if (user.districtId) form.setValue('districtId', user.districtId)
    if (user.centreId) form.setValue('centreId', user.centreId)
  }, [form, geo, mode, user])

  const submit = form.handleSubmit(async (input) => {
    setFormError('')
    try {
      if (mode === 'self') {
        await api.selfRegister(input)
        toast.success('Registration submitted for verification')
        navigate('/login', { state: { registered: true } })
        return
      }
      const follower = await create.mutateAsync(input)
      if (follower && typeof follower === 'object' && 'id' in follower) navigate(`/followers/${String(follower.id)}`)
    } catch (error) {
      if (error instanceof ApiError && error.code === 'conflict' && Array.isArray(error.details)) {
        setDuplicates(error.details as Duplicate[])
        return
      }
      if (error instanceof ApiError) setFormError(error.message)
    }
  })

  const body = (
    <Box component="form" onSubmit={submit} sx={{ display: 'grid', gap: 2 }}>
      {formError ? <Alert severity="error">{formError}</Alert> : null}
      {duplicates ? (
        <Alert severity="warning" action={<Button color="inherit" size="small" onClick={() => { form.setValue('acknowledgeDuplicate', true); setDuplicates(null); void submit() }}>Register anyway</Button>}>
          A similar record exists: {duplicates.map((item) => `${item.name} (${item.id}, ${item.centreName})`).join('; ')}.
        </Alert>
      ) : null}
      <SectionCard title="Personal information">
        <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { md: '1fr 1fr' } }}>
          <TextField label="First name" {...form.register('firstName')} error={Boolean(form.formState.errors.firstName)} helperText={form.formState.errors.firstName?.message} />
          <TextField label="Last name" {...form.register('lastName')} error={Boolean(form.formState.errors.lastName)} helperText={form.formState.errors.lastName?.message} />
          <TextField select label="Gender" value={values.gender} onChange={(event) => form.setValue('gender', event.target.value as FollowerInput['gender'])}>
            <MenuItem value="female">Female</MenuItem>
            <MenuItem value="male">Male</MenuItem>
            <MenuItem value="other">Other</MenuItem>
          </TextField>
          <TextField label="Date of birth" type="date" slotProps={{ inputLabel: { shrink: true } }} {...form.register('dateOfBirth')} error={Boolean(form.formState.errors.dateOfBirth)} helperText={form.formState.errors.dateOfBirth?.message} />
          <TextField label="Occupation" {...form.register('occupation')} />
        </Box>
      </SectionCard>
      <SectionCard title="Contact and address">
        <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { md: '1fr 1fr' } }}>
          <TextField label="Mobile" {...form.register('phone')} error={Boolean(form.formState.errors.phone)} helperText={form.formState.errors.phone?.message ?? '10-digit mobile number'} />
          <TextField label="Email" {...form.register('email')} error={Boolean(form.formState.errors.email)} helperText={form.formState.errors.email?.message} />
          <TextField label="Address" {...form.register('addressLine1')} error={Boolean(form.formState.errors.addressLine1)} helperText={form.formState.errors.addressLine1?.message} />
          <TextField label="Address line 2" {...form.register('addressLine2')} />
          <TextField label="City" {...form.register('city')} error={Boolean(form.formState.errors.city)} helperText={form.formState.errors.city?.message} />
          <TextField label="PIN code" {...form.register('pincode')} error={Boolean(form.formState.errors.pincode)} helperText={form.formState.errors.pincode?.message} />
        </Box>
      </SectionCard>
      <SectionCard title="Centre">
        <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { md: '1fr 1fr' } }}>
          <LocationFields
            geo={geo}
            stateId={values.stateId}
            regionId={values.regionId}
            districtId={values.districtId}
            centreId={values.centreId}
            onChange={(patch) => {
              for (const [key, value] of Object.entries(patch)) form.setValue(key as 'stateId', value ?? '')
            }}
          />
        </Box>
        {form.formState.errors.centreId ? <Typography variant="caption" color="error">{form.formState.errors.centreId.message}</Typography> : null}
      </SectionCard>
      <SectionCard title="Family">
        <Stack spacing={1.5}>
          <TextField select label="Family link" value={values.familyMode} onChange={(event) => form.setValue('familyMode', event.target.value as FollowerInput['familyMode'])}>
            <MenuItem value="none">Individual record</MenuItem>
            <MenuItem value="new">Create a new family</MenuItem>
            {mode === 'staff' ? <MenuItem value="existing">Add to an existing family</MenuItem> : null}
          </TextField>
          {values.familyMode === 'new' ? <TextField label="Family name" {...form.register('familyName')} /> : null}
          {values.familyMode === 'existing' ? (
            <TextField select label="Family" value={values.existingFamilyId} onChange={(event) => form.setValue('existingFamilyId', event.target.value)}>
              {(families.data ?? []).map((item) => <MenuItem key={item.id} value={item.id}>{item.name}</MenuItem>)}
            </TextField>
          ) : null}
          {values.familyMode !== 'none' ? <TextField label="Relation to head" {...form.register('relation')} placeholder="Spouse, son, daughter" /> : null}
        </Stack>
      </SectionCard>
      <SectionCard title={mode === 'self' ? 'Portal access' : 'Notes and portal'}>
        <Stack spacing={1.5}>
          {mode === 'staff' ? <TextField label="Notes" multiline minRows={2} {...form.register('notes')} /> : null}
          {mode === 'staff' ? (
            <FormControlLabel control={<Checkbox checked={values.portalAccess} onChange={(event) => form.setValue('portalAccess', event.target.checked)} />} label="Create a follower portal login" />
          ) : null}
          {mode === 'self' || values.portalAccess ? (
            <TextField type="password" label="Password" {...form.register('password')} error={Boolean(form.formState.errors.password)} helperText={form.formState.errors.password?.message ?? 'At least 8 characters'} />
          ) : null}
        </Stack>
      </SectionCard>
      <Stack direction="row" spacing={1} justifyContent="flex-end">
        {mode === 'staff' ? <Button component={RouterLink} to="/followers" color="inherit">Cancel</Button> : <Button component={RouterLink} to="/login" color="inherit">Back to sign in</Button>}
        <Button type="submit" variant="contained" loading={create.isPending || form.formState.isSubmitting}>{mode === 'self' ? 'Submit registration' : 'Register follower'}</Button>
      </Stack>
    </Box>
  )

  if (mode === 'self') {
    return (
      <Box sx={{ minHeight: '100vh', bgcolor: colorsBg, py: 4, px: 2 }}>
        <Box sx={{ maxWidth: 880, mx: 'auto' }}>
          <Typography variant="h5">Follower registration</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, mb: 2 }}>Submit your details for Swarved Mandir Dham. A coordinator will verify the record before it becomes active.</Typography>
          {body}
        </Box>
      </Box>
    )
  }

  return (
    <>
      <PageHeader title="Register follower" description="Coordinator-assisted registration creates a unique follower ID and sends the profile for verification." />
      {body}
    </>
  )
}

const colorsBg = '#FAFAFA'
