import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import { Alert, Snackbar } from '@mui/material'

interface ToastApi {
  success: (message: string) => void
  error: (message: string) => void
}

const ToastContext = createContext<ToastApi>({ success: () => undefined, error: () => undefined })

export function ToastProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState<{ text: string; severity: 'success' | 'error' } | null>(null)
  const api = useMemo<ToastApi>(() => ({
    success: (text) => setMessage({ text, severity: 'success' }),
    error: (text) => setMessage({ text, severity: 'error' }),
  }), [])
  return (
    <ToastContext.Provider value={api}>
      {children}
      <Snackbar open={Boolean(message)} autoHideDuration={4000} onClose={() => setMessage(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}>
        <Alert severity={message?.severity ?? 'success'} variant="outlined" onClose={() => setMessage(null)} sx={{ bgcolor: '#fff' }}>
          {message?.text}
        </Alert>
      </Snackbar>
    </ToastContext.Provider>
  )
}

export function useToast() {
  return useContext(ToastContext)
}
