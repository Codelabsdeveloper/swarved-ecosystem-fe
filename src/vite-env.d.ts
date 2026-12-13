/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_DATA_SOURCE?: 'local' | 'frappe'
  readonly VITE_FRAPPE_URL?: string
  readonly VITE_FRAPPE_API_KEY?: string
  readonly VITE_FRAPPE_API_SECRET?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
