import { Alert, Box, Button, Collapse, Divider, Stack, TextField, Typography } from '@mui/material'
import { useState } from 'react'
import { Link as RouterLink, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { api, dataSource } from '@/api/instance'
import { DEMO_EMAIL, DEMO_PASSWORD, LOCAL_WORKSPACE_PASSWORD } from '@/api/local/seed'
import { useAuth } from '@/auth/AuthProvider'
import { BrandMark } from '@/components/ui'
import { ApiError } from '@/domain/errors'
import { ROLE_LABELS } from '@/domain/types'
import { colors } from '@/theme/theme'

export function LoginPage() {
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const registered = Boolean((location.state as { registered?: boolean } | null)?.registered)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const [directory, setDirectory] = useState(false)
  const accounts = useQuery({
    queryKey: ['workspace-accounts'],
    queryFn: () => api.listWorkspaceAccounts(),
    enabled: import.meta.env.DEV,
  })
  if (user) return <Navigate to="/dashboard" replace />

  const submit = async (nextEmail = email, nextPassword = password) => {
    setPending(true)
    setError('')
    try {
      await login(nextEmail, nextPassword)
      navigate('/dashboard')
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Sign-in failed')
    } finally {
      setPending(false)
    }
  }

  const primary = (accounts.data ?? []).filter((item) => item.email !== DEMO_EMAIL && (item.role !== 'local_centre_coordinator' || item.email.startsWith('neha')))
  const centres = (accounts.data ?? []).filter((item) => item.role === 'local_centre_coordinator' && !item.email.startsWith('neha'))

  return (
    <Box sx={{ minHeight: '100vh', display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1.15fr 0.85fr' }, bgcolor: '#fff' }}>
      <Box sx={{ display: { xs: 'none', md: 'block' }, position: 'relative', backgroundImage: 'url(/brand/mandir-night.jpg)', backgroundSize: 'cover', backgroundPosition: 'center' }}>
        <Box sx={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(20,12,4,0.05) 20%, rgba(20,12,4,0.78) 100%)' }} />
        <Stack sx={{ position: 'absolute', left: 48, right: 48, bottom: 48, color: '#fff' }} spacing={1.5}>
          <Typography sx={{ letterSpacing: '0.16em', fontSize: '0.72rem', fontWeight: 700 }}>SWARVED MANDIR DHAM</Typography>
          <Typography sx={{ fontSize: '2.4rem', fontWeight: 650, letterSpacing: '-0.03em', lineHeight: 1.1 }}>Swarved Setu</Typography>
          <Typography sx={{ maxWidth: 460, color: 'rgba(255,255,255,0.88)' }}>
            The institutional bridge between the Trust, central administration, regional centres, departments, and followers.
          </Typography>
        </Stack>
      </Box>
      <Stack justifyContent="center" sx={{ px: { xs: 3, sm: 8 }, py: 6 }}>
        <Box sx={{ display: { md: 'none' }, mb: 3, height: 160, borderRadius: 2, backgroundImage: 'url(/brand/mandir-dusk.png)', backgroundSize: 'cover', backgroundPosition: 'center' }} />
        <Stack direction="row" spacing={1.25} alignItems="center" sx={{ mb: 4 }}>
          <BrandMark />
          <Box>
            <Typography sx={{ fontWeight: 700 }}>Swarved Setu</Typography>
            <Typography variant="caption" color="text.secondary">Institutional management</Typography>
          </Box>
        </Stack>
        <Typography variant="h5">Sign in</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75, mb: 3 }}>Use the account issued by the central office.</Typography>
        {registered ? <Alert severity="success" sx={{ mb: 2 }}>Your registration is with the centre for verification. You can sign in to follow its status.</Alert> : null}
        {error ? <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert> : null}
        <Stack component="form" spacing={2} onSubmit={(event) => { event.preventDefault(); void submit() }}>
          <TextField label="Email" type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} />
          <TextField label="Password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} />
          <Button type="submit" variant="contained" size="large" loading={pending}>Sign in</Button>
        </Stack>
        {dataSource === 'local' ? (
          <Button color="inherit" sx={{ mt: 1.5, alignSelf: 'flex-start' }} onClick={() => void submit(DEMO_EMAIL, DEMO_PASSWORD)}>
            Use {DEMO_EMAIL} / {DEMO_PASSWORD}
          </Button>
        ) : null}
        <Button component={RouterLink} to="/register" sx={{ mt: 2, alignSelf: 'flex-start', color: colors.orange }}>Register as a follower</Button>
        {import.meta.env.DEV ? (
          <Box sx={{ mt: 4 }}>
            <Button color="inherit" onClick={() => setDirectory((open) => !open)}>Workspace accounts</Button>
            <Collapse in={directory}>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>Shared workspace password: {LOCAL_WORKSPACE_PASSWORD}</Typography>
              <Stack divider={<Divider flexItem />} sx={{ border: `1px solid ${colors.border}`, borderRadius: 2 }}>
                {primary.map((account) => (
                  <Button key={account.email} color="inherit" onClick={() => void submit(account.email, LOCAL_WORKSPACE_PASSWORD)} sx={{ justifyContent: 'space-between', borderRadius: 0, px: 1.5, py: 1 }}>
                    <span>{account.name}</span>
                    <Typography variant="caption" color="text.secondary">{ROLE_LABELS[account.role]} · {account.area}</Typography>
                  </Button>
                ))}
              </Stack>
              {centres.length ? <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.5 }}>{centres.length} other centre coordinator accounts use the same password. Example: {centres[0]?.email}</Typography> : null}
            </Collapse>
          </Box>
        ) : null}
      </Stack>
    </Box>
  )
}
