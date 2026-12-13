import { zodResolver } from '@hookform/resolvers/zod'
import { Box, Button, MenuItem, Stack, Tab, Tabs, TextField, Typography } from '@mui/material'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useApiCommand, useApiQuery } from '@/api/hooks'
import { api } from '@/api/instance'
import { useAuth } from '@/auth/AuthProvider'
import { DataTable } from '@/components/DataTable'
import { DialogForm, PageHeader, SectionCard, StatusChip } from '@/components/ui'
import { formatDate, formatInr } from '@/domain/format'
import { checkInSchema, itemSchema, maintenanceSchema, mealSchema, purchaseSchema, stockSchema, type CheckInInput, type ItemInput, type MaintenanceInput, type MealInput, type PurchaseInput } from '@/domain/schemas'

export function CampusPage() {
  const { can } = useAuth()
  const [tab, setTab] = useState(0)
  const [centreId, setCentreId] = useState('')
  const geo = useApiQuery(['geography'], (actor) => api.listGeography(actor))
  const rooms = useApiQuery(['rooms', centreId], (actor) => api.listRooms(actor, centreId || undefined))
  const meals = useApiQuery(['meals', centreId], (actor) => api.listMeals(actor, centreId || undefined))
  const maintenance = useApiQuery(['maintenance'], (actor) => api.listMaintenance(actor))
  const [roomId, setRoomId] = useState<string | null>(null)
  const [requestOpen, setRequestOpen] = useState(false)
  const [mealOpen, setMealOpen] = useState(false)
  const checkout = useApiCommand((actor, id: string) => api.checkOut(actor, id), 'Guest checked out')
  const update = useApiCommand((actor, input: { id: string; status: 'open' | 'in_progress' | 'resolved' }) => api.updateMaintenance(actor, input.id, input.status), 'Maintenance updated')
  return (
    <>
      <PageHeader title="Campus operations" description="Accommodation, meals, and maintenance for the centres you serve." />
      <TextField select size="small" label="Centre" value={centreId} onChange={(event) => setCentreId(event.target.value)} sx={{ mb: 2, minWidth: 220 }}>
        <MenuItem value="">All in my area</MenuItem>
        {geo.data?.centres.map((item) => <MenuItem key={item.id} value={item.id}>{item.name}</MenuItem>)}
      </TextField>
      <Tabs value={tab} onChange={(_event, next) => setTab(next)} sx={{ mb: 2 }}>
        <Tab label="Accommodation" /><Tab label="Food services" /><Tab label="Maintenance" />
      </Tabs>
      {tab === 0 ? (
        <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { sm: '1fr 1fr', lg: '1fr 1fr 1fr' } }}>
          {(rooms.data ?? []).map((room) => (
            <SectionCard key={room.id} title={`${room.number} · ${room.type}`}>
              <StatusChip value={room.status} />
              <Typography variant="body2" sx={{ mt: 1 }}>Capacity {room.capacity}</Typography>
              {room.occupantName ? <Typography variant="body2">{room.occupantName} · until {formatDate(room.checkOut)}</Typography> : null}
              {can('campus.manage') && room.status !== 'occupied' ? <Button sx={{ mt: 1 }} size="small" onClick={() => setRoomId(room.id)}>Check in</Button> : null}
              {can('campus.manage') && room.status === 'occupied' ? <Button sx={{ mt: 1 }} size="small" onClick={() => checkout.mutate(room.id)}>Check out</Button> : null}
            </SectionCard>
          ))}
        </Box>
      ) : null}
      {tab === 1 ? (
        <Stack spacing={1.5}>
          {can('campus.manage') ? <Button sx={{ alignSelf: 'flex-start' }} variant="contained" onClick={() => setMealOpen(true)}>Add meal plan</Button> : null}
          {(meals.data ?? []).map((meal) => (
            <Stack key={meal.id} direction="row" justifyContent="space-between" sx={{ bgcolor: '#fff', border: '1px solid #EEEEEE', borderRadius: 2, px: 2, py: 1.25 }}>
              <Box>
                <Typography variant="body2" fontWeight={600}>{formatDate(meal.date)} · {meal.meal}</Typography>
                <Typography variant="body2">{meal.items}</Typography>
              </Box>
              <Typography variant="body2" color="text.secondary">Expected {meal.expectedCount} · Prepared {meal.preparedCount}</Typography>
            </Stack>
          ))}
        </Stack>
      ) : null}
      {tab === 2 ? (
        <Stack spacing={1.5}>
          <Button sx={{ alignSelf: 'flex-start' }} variant="contained" onClick={() => setRequestOpen(true)}>Report an issue</Button>
          {(maintenance.data ?? []).map((item) => (
            <Stack key={item.id} direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" spacing={1} sx={{ bgcolor: '#fff', border: '1px solid #EEEEEE', borderRadius: 2, px: 2, py: 1.25 }}>
              <Box>
                <Typography variant="body2" fontWeight={600}>{item.asset}</Typography>
                <Typography variant="body2">{item.description}</Typography>
                <Typography variant="caption" color="text.secondary">{item.reportedBy} · {formatDate(item.reportedOn)}</Typography>
              </Box>
              <Stack direction="row" spacing={1} alignItems="center">
                <StatusChip value={item.priority} />
                {can('campus.manage') ? (
                  <TextField select size="small" value={item.status} onChange={(event) => update.mutate({ id: item.id, status: event.target.value as 'open' | 'in_progress' | 'resolved' })}>
                    <MenuItem value="open">Open</MenuItem>
                    <MenuItem value="in_progress">In progress</MenuItem>
                    <MenuItem value="resolved">Resolved</MenuItem>
                  </TextField>
                ) : <StatusChip value={item.status} />}
              </Stack>
            </Stack>
          ))}
        </Stack>
      ) : null}
      <CheckInDialog roomId={roomId} onClose={() => setRoomId(null)} />
      <MaintenanceDialog open={requestOpen} onClose={() => setRequestOpen(false)} />
      <MealDialog open={mealOpen} onClose={() => setMealOpen(false)} centreId={centreId} />
    </>
  )
}

function CheckInDialog({ roomId, onClose }: { roomId: string | null; onClose: () => void }) {
  const form = useForm<CheckInInput>({ resolver: zodResolver(checkInSchema), defaultValues: { occupantName: '', purpose: '', checkOut: '' } })
  const save = useApiCommand((actor, input: CheckInInput) => api.checkIn(actor, roomId ?? '', input), 'Guest checked in')
  return (
    <DialogForm title="Check in" open={Boolean(roomId)} onClose={onClose} loading={save.isPending} onSubmit={form.handleSubmit((input) => { void save.mutateAsync(input).then(onClose) })}>
      <TextField label="Guest name" {...form.register('occupantName')} />
      <TextField label="Purpose" {...form.register('purpose')} />
      <TextField label="Expected check-out" type="date" slotProps={{ inputLabel: { shrink: true } }} {...form.register('checkOut')} />
    </DialogForm>
  )
}

function MaintenanceDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const geo = useApiQuery(['geography'], (actor) => api.listGeography(actor))
  const form = useForm<MaintenanceInput>({ resolver: zodResolver(maintenanceSchema), defaultValues: { centreId: '', asset: '', description: '', priority: 'medium' } })
  const save = useApiCommand((actor, input: MaintenanceInput) => api.createMaintenance(actor, input), 'Maintenance request logged')
  return (
    <DialogForm title="Maintenance request" open={open} onClose={onClose} loading={save.isPending} onSubmit={form.handleSubmit((input) => { void save.mutateAsync(input).then(onClose) })}>
      <TextField select label="Centre" value={form.watch('centreId')} onChange={(event) => form.setValue('centreId', event.target.value)}>
        {geo.data?.centres.map((item) => <MenuItem key={item.id} value={item.id}>{item.name}</MenuItem>)}
      </TextField>
      <TextField label="Asset" {...form.register('asset')} />
      <TextField label="Description" {...form.register('description')} />
      <TextField select label="Priority" value={form.watch('priority')} onChange={(event) => form.setValue('priority', event.target.value as MaintenanceInput['priority'])}>
        <MenuItem value="low">Low</MenuItem><MenuItem value="medium">Medium</MenuItem><MenuItem value="high">High</MenuItem>
      </TextField>
    </DialogForm>
  )
}

function MealDialog({ open, onClose, centreId }: { open: boolean; onClose: () => void; centreId: string }) {
  const form = useForm<MealInput>({ resolver: zodResolver(mealSchema), defaultValues: { date: new Date().toISOString().slice(0, 10), meal: 'lunch', items: '', expectedCount: 0, preparedCount: 0 } })
  const save = useApiCommand((actor, input: MealInput) => api.saveMeal(actor, { ...input, centreId }), 'Meal plan saved')
  return (
    <DialogForm title="Meal plan" open={open} onClose={onClose} loading={save.isPending} onSubmit={form.handleSubmit((input) => { void save.mutateAsync(input).then(onClose) })}>
      <TextField label="Date" type="date" slotProps={{ inputLabel: { shrink: true } }} {...form.register('date')} />
      <TextField select label="Meal" value={form.watch('meal')} onChange={(event) => form.setValue('meal', event.target.value as MealInput['meal'])}>
        <MenuItem value="breakfast">Breakfast</MenuItem><MenuItem value="lunch">Lunch</MenuItem><MenuItem value="dinner">Dinner</MenuItem>
      </TextField>
      <TextField label="Menu" {...form.register('items')} />
      <TextField label="Expected count" type="number" {...form.register('expectedCount', { valueAsNumber: true })} />
      <TextField label="Prepared count" type="number" {...form.register('preparedCount', { valueAsNumber: true })} />
    </DialogForm>
  )
}

export function InventoryPage() {
  const { can } = useAuth()
  const [page, setPage] = useState(1)
  const [open, setOpen] = useState<'item' | 'stock' | null>(null)
  const items = useApiQuery(['items', page], (actor) => api.listItems(actor, { page, pageSize: 12 }))
  return (
    <>
      <PageHeader title="Inventory" description="Item master, stock levels, and transfers between centres." actions={can('inventory.manage') ? <Stack direction="row" spacing={1}><Button variant="outlined" onClick={() => setOpen('stock')}>Adjust stock</Button><Button variant="contained" onClick={() => setOpen('item')}>Add item</Button></Stack> : null} />
      <DataTable
        columns={[
          { key: 'sku', header: 'SKU', render: (row) => row.sku },
          { key: 'name', header: 'Item', render: (row) => row.name },
          { key: 'category', header: 'Category', render: (row) => row.category },
          { key: 'centre', header: 'Centre', render: (row) => row.centreName },
          { key: 'qty', header: 'Quantity', align: 'right', render: (row) => `${row.quantity} ${row.unit}` },
          { key: 'level', header: 'Stock', render: (row) => row.quantity <= row.reorderLevel ? <StatusChip value="low" /> : <StatusChip value="available" /> },
        ]}
        rows={items.data?.rows ?? []}
        rowKey={(row) => row.id}
        page={page}
        pageSize={12}
        total={items.data?.total ?? 0}
        onPageChange={setPage}
      />
      <ItemDialog open={open === 'item'} onClose={() => setOpen(null)} />
      <StockDialog open={open === 'stock'} onClose={() => setOpen(null)} />
    </>
  )
}

function ItemDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const geo = useApiQuery(['geography'], (actor) => api.listGeography(actor))
  const form = useForm<ItemInput>({ resolver: zodResolver(itemSchema), defaultValues: { name: '', sku: '', category: '', unit: '', quantity: 0, reorderLevel: 0, centreId: '' } })
  const save = useApiCommand((actor, input: ItemInput) => api.saveItem(actor, input), 'Item added')
  return (
    <DialogForm title="Add item" open={open} onClose={onClose} loading={save.isPending} onSubmit={form.handleSubmit((input) => { void save.mutateAsync(input).then(onClose) })}>
      <TextField label="Name" {...form.register('name')} />
      <TextField label="SKU" {...form.register('sku')} />
      <TextField label="Category" {...form.register('category')} />
      <TextField label="Unit" {...form.register('unit')} />
      <TextField label="Quantity" type="number" {...form.register('quantity', { valueAsNumber: true })} />
      <TextField label="Reorder level" type="number" {...form.register('reorderLevel', { valueAsNumber: true })} />
      <TextField select label="Centre" value={form.watch('centreId')} onChange={(event) => form.setValue('centreId', event.target.value)}>
        {geo.data?.centres.map((item) => <MenuItem key={item.id} value={item.id}>{item.name}</MenuItem>)}
      </TextField>
    </DialogForm>
  )
}

function StockDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const items = useApiQuery(['items', 'stock'], (actor) => api.listItems(actor, { page: 1, pageSize: 200 }))
  const geo = useApiQuery(['geography'], (actor) => api.listGeography(actor))
  const form = useForm({ resolver: zodResolver(stockSchema), defaultValues: { itemId: '', quantity: 1, direction: 'in' as const, note: '', toCentreId: '' } })
  const adjust = useApiCommand((actor, input: { itemId: string; direction: 'in' | 'out'; quantity: number; note: string }) => api.adjustStock(actor, input.itemId, input.direction, input.quantity, input.note), 'Stock updated')
  const transfer = useApiCommand((actor, input: { itemId: string; quantity: number; toCentreId: string; note: string }) => api.transferStock(actor, input.itemId, input.quantity, input.toCentreId, input.note), 'Stock transferred')
  return (
    <DialogForm title="Stock movement" open={open} onClose={onClose} loading={adjust.isPending || transfer.isPending} onSubmit={form.handleSubmit((input) => {
      const action = input.toCentreId ? transfer.mutateAsync(input) : adjust.mutateAsync(input)
      void action.then(onClose)
    })}>
      <TextField select label="Item" value={form.watch('itemId')} onChange={(event) => form.setValue('itemId', event.target.value)}>
        {(items.data?.rows ?? []).map((item) => <MenuItem key={item.id} value={item.id}>{item.name} · {item.centreName}</MenuItem>)}
      </TextField>
      <TextField select label="Direction" value={form.watch('direction')} onChange={(event) => form.setValue('direction', event.target.value as 'in' | 'out')}>
        <MenuItem value="in">Receipt</MenuItem>
        <MenuItem value="out">Issue</MenuItem>
      </TextField>
      <TextField label="Quantity" type="number" {...form.register('quantity', { valueAsNumber: true })} />
      <TextField select label="Transfer to" value={form.watch('toCentreId')} onChange={(event) => form.setValue('toCentreId', event.target.value)}>
        <MenuItem value="">No transfer</MenuItem>
        {geo.data?.centres.map((item) => <MenuItem key={item.id} value={item.id}>{item.name}</MenuItem>)}
      </TextField>
      <TextField label="Note" {...form.register('note')} />
    </DialogForm>
  )
}

export function ProcurementPage() {
  const { can } = useAuth()
  const [open, setOpen] = useState(false)
  const purchases = useApiQuery(['purchases'], (actor) => api.listPurchases(actor))
  const receive = useApiCommand((actor, id: string) => api.receivePurchase(actor, id), 'Goods received into stock')
  return (
    <>
      <PageHeader title="Procurement" description="Purchase requests follow the approval workflow. Approved requests can be received into inventory." actions={can('procurement.create') ? <Button variant="contained" onClick={() => setOpen(true)}>New request</Button> : null} />
      <Stack spacing={1.25}>
        {(purchases.data ?? []).map((item) => (
          <Stack key={item.id} direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" spacing={1} sx={{ bgcolor: '#fff', border: '1px solid #EEEEEE', borderRadius: 2, px: 2, py: 1.5 }}>
            <Box>
              <Typography variant="body2" fontWeight={600}>{item.requestNo} · {item.itemName}</Typography>
              <Typography variant="body2" color="text.secondary">{item.quantity} {item.unit} · {item.supplier} · {formatInr(item.estimatedAmount)}</Typography>
              <Typography variant="caption" color="text.secondary">{item.justification}</Typography>
            </Box>
            <Stack direction="row" spacing={1} alignItems="center">
              <StatusChip value={item.status} />
              {can('inventory.manage') && item.status === 'approved' ? <Button size="small" onClick={() => receive.mutate(item.id)}>Receive goods</Button> : null}
            </Stack>
          </Stack>
        ))}
      </Stack>
      <PurchaseDialog open={open} onClose={() => setOpen(false)} />
    </>
  )
}

function PurchaseDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const geo = useApiQuery(['geography'], (actor) => api.listGeography(actor))
  const form = useForm<PurchaseInput>({ resolver: zodResolver(purchaseSchema), defaultValues: { centreId: '', itemName: '', quantity: 1, unit: '', estimatedAmount: 0, supplier: '', justification: '' } })
  const save = useApiCommand((actor, input: PurchaseInput) => api.createPurchase(actor, input), 'Purchase request submitted')
  return (
    <DialogForm title="Purchase request" open={open} onClose={onClose} loading={save.isPending} onSubmit={form.handleSubmit((input) => { void save.mutateAsync(input).then(onClose) })}>
      <TextField select label="Centre" value={form.watch('centreId')} onChange={(event) => form.setValue('centreId', event.target.value)}>
        {geo.data?.centres.map((item) => <MenuItem key={item.id} value={item.id}>{item.name}</MenuItem>)}
      </TextField>
      <TextField label="Item" {...form.register('itemName')} />
      <TextField label="Quantity" type="number" {...form.register('quantity', { valueAsNumber: true })} />
      <TextField label="Unit" {...form.register('unit')} />
      <TextField label="Estimated amount" type="number" {...form.register('estimatedAmount', { valueAsNumber: true })} />
      <TextField label="Supplier" {...form.register('supplier')} />
      <TextField label="Justification" {...form.register('justification')} />
    </DialogForm>
  )
}
