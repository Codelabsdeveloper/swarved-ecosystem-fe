import { createFrappeApi } from '@/api/frappe/client'
import { localApi, type InstitutionApi } from '@/api/local/store'

export const dataSource = import.meta.env.VITE_DATA_SOURCE === 'frappe' ? 'frappe' : 'local'

export const api: InstitutionApi = dataSource === 'frappe' ? createFrappeApi() : localApi()
