import { createTheme } from '@mui/material/styles'

export const colors = {
  orange: '#FF8C00',
  orangeSoft: '#FFF6EB',
  orangeHover: '#E67E00',
  canvas: '#FAFAFA',
  border: '#EEEEEE',
  text: '#252525',
  secondary: '#777777',
  muted: '#999999',
  success: '#2E9D65',
  successSoft: '#E7F6EE',
  warning: '#E6A23C',
  warningSoft: '#FDF4E7',
  error: '#D9534F',
  errorSoft: '#FDECEC',
  info: '#4285C5',
  infoSoft: '#E8F1FA',
} as const

export const theme = createTheme({
  palette: {
    primary: { main: colors.orange, contrastText: colors.text },
    secondary: { main: colors.text },
    success: { main: colors.success },
    warning: { main: colors.warning },
    error: { main: colors.error },
    info: { main: colors.info },
    text: { primary: colors.text, secondary: colors.secondary },
    divider: colors.border,
    background: { default: colors.canvas, paper: '#FFFFFF' },
  },
  typography: {
    fontFamily: '"Inter", "Segoe UI", sans-serif',
    h5: { fontSize: '1.25rem', fontWeight: 600, letterSpacing: '-0.02em', color: colors.text },
    h6: { fontSize: '1rem', fontWeight: 600, letterSpacing: '-0.01em' },
    subtitle1: { fontWeight: 600 },
    subtitle2: { fontWeight: 600, fontSize: '0.8125rem' },
    body2: { fontSize: '0.8125rem' },
    button: { textTransform: 'none', fontWeight: 600, letterSpacing: 0 },
  },
  shape: { borderRadius: 10 },
  components: {
    MuiCssBaseline: {
      styleOverrides: { body: { backgroundColor: colors.canvas } },
    },
    MuiButton: {
      styleOverrides: {
        root: { borderRadius: 8, boxShadow: 'none', paddingInline: 14 },
        containedPrimary: {
          color: colors.text,
          '&:hover': { backgroundColor: colors.orangeHover, boxShadow: 'none' },
        },
        outlined: { borderColor: colors.border, color: colors.text },
      },
    },
    MuiPaper: {
      defaultProps: { elevation: 0 },
      styleOverrides: { root: { backgroundImage: 'none', border: `1px solid ${colors.border}` } },
    },
    MuiDialog: {
      styleOverrides: { paper: { borderRadius: 14 } },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: { borderRadius: 8, backgroundColor: '#fff' },
        notchedOutline: { borderColor: colors.border },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        root: { borderColor: colors.border, padding: '12px 16px', fontSize: '0.8125rem' },
        head: {
          backgroundColor: colors.canvas,
          color: colors.secondary,
          fontWeight: 600,
          fontSize: '0.75rem',
        },
      },
    },
    MuiTableRow: {
      styleOverrides: { root: { '&:last-child td': { borderBottom: 0 } } },
    },
    MuiChip: { styleOverrides: { root: { fontWeight: 600, borderRadius: 6 } } },
    MuiTab: { styleOverrides: { root: { textTransform: 'none', fontWeight: 600, minHeight: 44 } } },
  },
})
