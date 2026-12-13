import { Box, Button, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, Stack, Typography } from '@mui/material'
import type { ReactNode } from 'react'
import { colors } from '@/theme/theme'

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} justifyContent="space-between" alignItems={{ sm: 'flex-end' }} sx={{ mb: 2.5 }}>
      <Box>
        <Typography variant="h5">{title}</Typography>
        {description ? <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, maxWidth: 640 }}>{description}</Typography> : null}
      </Box>
      {actions ? <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap" className="no-print">{actions}</Stack> : null}
    </Stack>
  )
}

export function SectionCard({ title, action, children }: { title?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <Box sx={{ bgcolor: '#fff', border: `1px solid ${colors.border}`, borderRadius: 2, p: 2 }}>
      {title ? (
        <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1} sx={{ mb: 1.5 }}>
          <Typography variant="subtitle1">{title}</Typography>
          {action}
        </Stack>
      ) : null}
      {children}
    </Box>
  )
}

export function MetricCard({ label, value, hint, icon }: { label: string; value: string; hint?: string; icon: ReactNode }) {
  return (
    <Box sx={{ bgcolor: '#fff', border: `1px solid ${colors.border}`, borderRadius: 2, p: 2, minHeight: 104 }}>
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1}>
        <Box>
          <Typography variant="body2" color="text.secondary">{label}</Typography>
          <Typography sx={{ mt: 0.75, fontSize: '1.5rem', fontWeight: 600, letterSpacing: '-0.03em', lineHeight: 1.15 }}>{value}</Typography>
          {hint ? <Typography variant="caption" color="text.secondary">{hint}</Typography> : null}
        </Box>
        <Box sx={{ width: 36, height: 36, borderRadius: 1.5, bgcolor: colors.orangeSoft, color: colors.orange, display: 'grid', placeItems: 'center', flexShrink: 0 }}>
          {icon}
        </Box>
      </Stack>
    </Box>
  )
}

const statusTones: Record<string, { bg: string; color: string }> = {
  verified: { bg: colors.successSoft, color: '#1F7A4D' },
  active: { bg: colors.successSoft, color: '#1F7A4D' },
  approved: { bg: colors.successSoft, color: '#1F7A4D' },
  published: { bg: colors.successSoft, color: '#1F7A4D' },
  present: { bg: colors.successSoft, color: '#1F7A4D' },
  resolved: { bg: colors.successSoft, color: '#1F7A4D' },
  recorded: { bg: colors.successSoft, color: '#1F7A4D' },
  received: { bg: colors.successSoft, color: '#1F7A4D' },
  reviewed: { bg: colors.successSoft, color: '#1F7A4D' },
  available: { bg: colors.successSoft, color: '#1F7A4D' },
  completed: { bg: colors.infoSoft, color: '#2C5F8A' },
  pending: { bg: colors.warningSoft, color: '#9A6B12' },
  submitted: { bg: colors.warningSoft, color: '#9A6B12' },
  occupied: { bg: colors.warningSoft, color: '#9A6B12' },
  in_progress: { bg: colors.infoSoft, color: '#2C5F8A' },
  open: { bg: colors.infoSoft, color: '#2C5F8A' },
  draft: { bg: '#F4F4F4', color: '#666666' },
  inactive: { bg: '#F4F4F4', color: '#666666' },
  unmarked: { bg: '#F4F4F4', color: '#666666' },
  rejected: { bg: colors.errorSoft, color: '#B42318' },
  cancelled: { bg: colors.errorSoft, color: '#B42318' },
  absent: { bg: colors.errorSoft, color: '#B42318' },
  maintenance: { bg: colors.errorSoft, color: '#B42318' },
  high: { bg: colors.errorSoft, color: '#B42318' },
  medium: { bg: colors.warningSoft, color: '#9A6B12' },
  low: { bg: '#F4F4F4', color: '#666666' },
  on_leave: { bg: colors.warningSoft, color: '#9A6B12' },
}

export function StatusChip({ value }: { value: string }) {
  const tone = statusTones[value] ?? { bg: '#F4F4F4', color: colors.text }
  const label = value.replaceAll('_', ' ')
  return (
    <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', px: 1, py: 0.25, borderRadius: 1, bgcolor: tone.bg, color: tone.color, fontSize: '0.75rem', fontWeight: 600, textTransform: 'capitalize', lineHeight: 1.6 }}>
      {label}
    </Box>
  )
}

export function BarList({ items }: { items: { label: string; value: number }[] }) {
  const max = Math.max(...items.map((item) => item.value), 1)
  if (!items.length) return <Typography variant="body2" color="text.secondary">No records in this view.</Typography>
  return (
    <Stack spacing={1.4}>
      {items.map((item) => (
        <Box key={item.label}>
          <Stack direction="row" justifyContent="space-between" spacing={2}>
            <Typography variant="body2">{item.label}</Typography>
            <Typography variant="body2" fontWeight={600}>{item.value.toLocaleString('en-IN')}</Typography>
          </Stack>
          <Box sx={{ mt: 0.6, height: 6, borderRadius: 99, bgcolor: '#F3F3F3' }}>
            <Box sx={{ width: `${(item.value / max) * 100}%`, height: '100%', borderRadius: 99, bgcolor: colors.orange }} />
          </Box>
        </Box>
      ))}
    </Stack>
  )
}

export function QueryState({ loading, error, children }: { loading: boolean; error: unknown; children: ReactNode }) {
  if (loading) {
    return (
      <Stack alignItems="center" sx={{ py: 8 }}>
        <CircularProgress size={28} />
      </Stack>
    )
  }
  if (error) {
    return <Typography color="error">{error instanceof Error ? error.message : 'The records could not be loaded.'}</Typography>
  }
  return children
}

export function AccessDenied() {
  return (
    <SectionCard>
      <Typography variant="h6">Access is limited</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75 }}>
        Your role does not include this part of Swarved Setu. If you need it for your duty, ask the central office to update your access.
      </Typography>
    </SectionCard>
  )
}

export function DialogForm({
  title,
  open,
  onClose,
  onSubmit,
  loading,
  children,
  submitLabel = 'Save',
}: {
  title: string
  open: boolean
  onClose: () => void
  onSubmit: () => void
  loading?: boolean
  children: ReactNode
  submitLabel?: string
}) {
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <Box component="form" onSubmit={(event) => { event.preventDefault(); onSubmit() }}>
        <DialogTitle>{title}</DialogTitle>
        <DialogContent sx={{ display: 'grid', gap: 2 }}>{children}</DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onClose} color="inherit">Cancel</Button>
          <Button type="submit" variant="contained" loading={loading}>{submitLabel}</Button>
        </DialogActions>
      </Box>
    </Dialog>
  )
}

export function BrandMark({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" aria-hidden="true">
      <rect width="36" height="36" rx="10" fill={colors.orangeSoft} />
      <path d="M8 25c0-6.4 4.5-11.5 10-11.5S28 18.6 28 25" fill="none" stroke={colors.orange} strokeWidth="1.8" />
      <path d="M12 25c0-4.1 2.8-7.2 6-7.2s6 3.1 6 7.2" fill="none" stroke={colors.orange} strokeWidth="1.8" />
      <circle cx="18" cy="10.2" r="1.45" fill={colors.orange} />
    </svg>
  )
}
