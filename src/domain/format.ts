import type { DateRangeKey } from '@/domain/types'

export function todayISO(date = new Date()): string {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date)
  next.setDate(next.getDate() + days)
  return next
}

export function daysAgo(days: number): string {
  return todayISO(addDays(new Date(), -days))
}

export function daysAhead(days: number): string {
  return todayISO(addDays(new Date(), days))
}

export function rangeStart(range: DateRangeKey): string | null {
  const now = new Date()
  if (range === 'all') return null
  if (range === '30d') return daysAgo(30)
  if (range === 'quarter') {
    const quarterMonth = Math.floor(now.getMonth() / 3) * 3
    return todayISO(new Date(now.getFullYear(), quarterMonth, 1))
  }
  return todayISO(new Date(now.getFullYear(), 0, 1))
}

export function inRange(date: string, range: DateRangeKey): boolean {
  const start = rangeStart(range)
  if (!start) return true
  return date.slice(0, 10) >= start
}

export function formatDate(value?: string): string {
  if (!value) return '—'
  const date = value.length <= 10 ? new Date(`${value}T00:00:00`) : new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }).format(date)
}

export function formatDateTime(value?: string): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return formatDate(value)
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('en-IN').format(value)
}

export function formatInr(value: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value)
}

export function monthKey(date: string): string {
  return date.slice(0, 7)
}

export function monthLabel(key: string): string {
  const [year, month] = key.split('-')
  const date = new Date(Number(year), Number(month) - 1, 1)
  return new Intl.DateTimeFormat('en-IN', { month: 'short', year: '2-digit' }).format(date)
}

export function daySpan(from: string, to: string): number {
  const start = new Date(`${from}T00:00:00`).getTime()
  const end = new Date(`${to}T00:00:00`).getTime()
  return Math.max(1, Math.round((end - start) / 86_400_000) + 1)
}

export function downloadCsv(filename: string, columns: { key: string; header: string }[], rows: readonly object[]) {
  const escape = (value: unknown) => {
    const text = String(value ?? '')
    if (/[",\n]/.test(text)) return `"${text.replaceAll('"', '""')}"`
    return text
  }
  const lines = [
    columns.map((column) => escape(column.header)).join(','),
    ...rows.map((row) => columns.map((column) => escape((row as Record<string, unknown>)[column.key] ?? '')).join(',')),
  ]
  const blob = new Blob([`\uFEFF${lines.join('\n')}`], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

export function uid(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`
}

export async function sha256(value: string): Promise<string> {
  const data = new TextEncoder().encode(value)
  const digest = await crypto.subtle.digest('SHA-256', data)
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('')
}

export function personName(firstName: string, lastName: string): string {
  return `${firstName} ${lastName}`.trim()
}
