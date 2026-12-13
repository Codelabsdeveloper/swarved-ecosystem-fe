import { zodResolver } from '@hookform/resolvers/zod'
import { Box, Button, MenuItem, Tab, Tabs, TextField } from '@mui/material'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useApiCommand, useApiQuery } from '@/api/hooks'
import { api } from '@/api/instance'
import { useAuth } from '@/auth/AuthProvider'
import { DataTable } from '@/components/DataTable'
import { DialogForm, MetricCard, PageHeader, StatusChip } from '@/components/ui'
import { formatDate, formatInr } from '@/domain/format'
import { donationSchema, expenseSchema, type DonationInput, type ExpenseInput } from '@/domain/schemas'
import { DEPARTMENTS, EXPENSE_CATEGORIES } from '@/domain/types'

export function FinancePage() {
  const { can } = useAuth()
  const [tab, setTab] = useState(0)
  const [page, setPage] = useState(1)
  const [open, setOpen] = useState<'donation' | 'expense' | null>(null)
  const summary = useApiQuery(['dashboard', 'finance'], (actor) => api.getDashboard(actor, { range: 'year', stateId: '', regionId: '', districtId: '', centreId: '' }))
  const donations = useApiQuery(['donations', page], (actor) => api.listDonations(actor, { page, pageSize: 10 }))
  const expenses = useApiQuery(['expenses', page], (actor) => api.listExpenses(actor, { page, pageSize: 10 }))
  return (
    <>
      <PageHeader
        title="Finance"
        description="Donations are recorded as receipts. Expenses stay pending until a finance approver accepts them. In ERPNext mode these post to Accounts."
        actions={
          <>
            {can('finance.donate') ? <Button variant="contained" onClick={() => setOpen('donation')}>Record donation</Button> : null}
            {can('finance.expense') ? <Button variant="outlined" onClick={() => setOpen('expense')}>Submit expense</Button> : null}
          </>
        }
      />
      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { sm: '1fr 1fr' }, mb: 2 }}>
        <MetricCard label="Donations this year" value={formatInr(summary.data?.donations ?? 0)} icon={<span />} />
        <MetricCard label="Approved expenses this year" value={formatInr(summary.data?.expenses ?? 0)} icon={<span />} />
      </Box>
      <Tabs value={tab} onChange={(_event, next) => { setTab(next); setPage(1) }} sx={{ mb: 2 }}>
        <Tab label="Donations" />
        <Tab label="Expenses" />
      </Tabs>
      {tab === 0 ? (
        <DataTable
          columns={[
            { key: 'receipt', header: 'Receipt', render: (row) => row.receiptNo },
            { key: 'date', header: 'Date', render: (row) => formatDate(row.date) },
            { key: 'donor', header: 'Donor', render: (row) => row.donorName },
            { key: 'centre', header: 'Centre', render: (row) => row.centreName },
            { key: 'purpose', header: 'Purpose', render: (row) => row.purpose },
            { key: 'amount', header: 'Amount', align: 'right', render: (row) => formatInr(row.amount) },
          ]}
          rows={donations.data?.rows ?? []}
          rowKey={(row) => row.id}
          page={page}
          pageSize={10}
          total={donations.data?.total ?? 0}
          onPageChange={setPage}
        />
      ) : (
        <DataTable
          columns={[
            { key: 'voucher', header: 'Voucher', render: (row) => row.voucherNo },
            { key: 'date', header: 'Date', render: (row) => formatDate(row.date) },
            { key: 'centre', header: 'Centre', render: (row) => row.centreName },
            { key: 'department', header: 'Department', render: (row) => row.department },
            { key: 'category', header: 'Category', render: (row) => row.category },
            { key: 'status', header: 'Status', render: (row) => <StatusChip value={row.status} /> },
            { key: 'amount', header: 'Amount', align: 'right', render: (row) => formatInr(row.amount) },
          ]}
          rows={expenses.data?.rows ?? []}
          rowKey={(row) => row.id}
          page={page}
          pageSize={10}
          total={expenses.data?.total ?? 0}
          onPageChange={setPage}
        />
      )}
      <DonationDialog open={open === 'donation'} onClose={() => setOpen(null)} />
      <ExpenseDialog open={open === 'expense'} onClose={() => setOpen(null)} />
    </>
  )
}

function DonationDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const geo = useApiQuery(['geography'], (actor) => api.listGeography(actor))
  const form = useForm<DonationInput>({ resolver: zodResolver(donationSchema), defaultValues: { date: new Date().toISOString().slice(0, 10), donorName: '', followerId: '', centreId: '', amount: 0, mode: 'upi', purpose: 'General' } })
  const save = useApiCommand((actor, input: DonationInput) => api.createDonation(actor, input), 'Donation recorded')
  return (
    <DialogForm title="Record donation" open={open} onClose={onClose} loading={save.isPending} onSubmit={form.handleSubmit((input) => { void save.mutateAsync(input).then(onClose) })}>
      <TextField label="Date" type="date" slotProps={{ inputLabel: { shrink: true } }} {...form.register('date')} />
      <TextField label="Donor name" {...form.register('donorName')} />
      <TextField label="Follower ID" {...form.register('followerId')} />
      <TextField select label="Centre" value={form.watch('centreId')} onChange={(event) => form.setValue('centreId', event.target.value)}>
        {geo.data?.centres.filter((item) => item.status === 'active').map((item) => <MenuItem key={item.id} value={item.id}>{item.name}</MenuItem>)}
      </TextField>
      <TextField label="Amount" type="number" {...form.register('amount', { valueAsNumber: true })} />
      <TextField select label="Mode" value={form.watch('mode')} onChange={(event) => form.setValue('mode', event.target.value as DonationInput['mode'])}>
        {['upi', 'cash', 'bank', 'cheque'].map((item) => <MenuItem key={item} value={item}>{item}</MenuItem>)}
      </TextField>
      <TextField select label="Purpose" value={form.watch('purpose')} onChange={(event) => form.setValue('purpose', event.target.value as DonationInput['purpose'])}>
        {['General', 'Annadanam', 'Construction', 'Festival', 'Education', 'Gau Seva'].map((item) => <MenuItem key={item} value={item}>{item}</MenuItem>)}
      </TextField>
    </DialogForm>
  )
}

function ExpenseDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const geo = useApiQuery(['geography'], (actor) => api.listGeography(actor))
  const form = useForm<ExpenseInput>({ resolver: zodResolver(expenseSchema), defaultValues: { date: new Date().toISOString().slice(0, 10), centreId: '', department: 'Administration', category: 'Supplies', amount: 0, description: '' } })
  const save = useApiCommand((actor, input: ExpenseInput) => api.createExpense(actor, input), 'Expense submitted for approval')
  return (
    <DialogForm title="Submit expense" open={open} onClose={onClose} loading={save.isPending} onSubmit={form.handleSubmit((input) => { void save.mutateAsync(input).then(onClose) })}>
      <TextField label="Date" type="date" slotProps={{ inputLabel: { shrink: true } }} {...form.register('date')} />
      <TextField select label="Centre" value={form.watch('centreId')} onChange={(event) => form.setValue('centreId', event.target.value)}>
        {geo.data?.centres.map((item) => <MenuItem key={item.id} value={item.id}>{item.name}</MenuItem>)}
      </TextField>
      <TextField select label="Department" value={form.watch('department')} onChange={(event) => form.setValue('department', event.target.value as ExpenseInput['department'])}>
        {DEPARTMENTS.map((item) => <MenuItem key={item} value={item}>{item}</MenuItem>)}
      </TextField>
      <TextField select label="Category" value={form.watch('category')} onChange={(event) => form.setValue('category', event.target.value as ExpenseInput['category'])}>
        {EXPENSE_CATEGORIES.map((item) => <MenuItem key={item} value={item}>{item}</MenuItem>)}
      </TextField>
      <TextField label="Amount" type="number" {...form.register('amount', { valueAsNumber: true })} />
      <TextField label="Description" {...form.register('description')} />
    </DialogForm>
  )
}
