import ApartmentOutlined from '@mui/icons-material/ApartmentOutlined'
import AssessmentOutlined from '@mui/icons-material/AssessmentOutlined'
import AccountTreeOutlined from '@mui/icons-material/AccountTreeOutlined'
import BadgeOutlined from '@mui/icons-material/BadgeOutlined'
import DashboardOutlined from '@mui/icons-material/DashboardOutlined'
import EventOutlined from '@mui/icons-material/EventOutlined'
import FactCheckOutlined from '@mui/icons-material/FactCheckOutlined'
import Inventory2Outlined from '@mui/icons-material/Inventory2Outlined'
import LogoutOutlined from '@mui/icons-material/LogoutOutlined'
import MenuIcon from '@mui/icons-material/Menu'
import MenuOpenOutlined from '@mui/icons-material/MenuOpenOutlined'
import NotificationsNoneOutlined from '@mui/icons-material/NotificationsNoneOutlined'
import PeopleOutline from '@mui/icons-material/PeopleOutlined'
import PersonOutlined from '@mui/icons-material/PersonOutlined'
import SearchOutlined from '@mui/icons-material/SearchOutlined'
import SettingsOutlined from '@mui/icons-material/SettingsOutlined'
import ShoppingCartOutlined from '@mui/icons-material/ShoppingCartOutlined'
import VolunteerActivismOutlined from '@mui/icons-material/VolunteerActivismOutlined'
import AccountBalanceOutlined from '@mui/icons-material/AccountBalanceOutlined'
import LocationCityOutlined from '@mui/icons-material/LocationCityOutlined'
import {
  Badge,
  Box,
  Breadcrumbs,
  Divider,
  Drawer,
  IconButton,
  InputAdornment,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Stack,
  TextField,
  Toolbar,
  Tooltip,
  Typography,
  useMediaQuery,
} from '@mui/material'
import { useTheme } from '@mui/material/styles'
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link as RouterLink, NavLink, Outlet, useLocation, useMatches, useNavigate } from 'react-router-dom'
import { useApiQuery } from '@/api/hooks'
import { api } from '@/api/instance'
import { useAuth } from '@/auth/AuthProvider'
import { BrandMark } from '@/components/ui'
import { ROLE_LABELS, type Permission } from '@/domain/types'
import { colors } from '@/theme/theme'

const EXPANDED = 252
const COLLAPSED = 76

interface NavItem {
  to: string
  label: string
  icon: typeof DashboardOutlined
  permission?: Permission
  when?: (role: string, followerId?: string) => boolean
}

const NAV: NavItem[] = [
  { to: '/dashboard', label: 'Dashboard', icon: DashboardOutlined, permission: 'dashboard.view' },
  { to: '/approvals', label: 'Approvals', icon: FactCheckOutlined, permission: 'approvals.view' },
  { to: '/followers', label: 'Followers', icon: PeopleOutline, permission: 'followers.view', when: (role) => role !== 'follower' },
  { to: '/my-profile', label: 'My Profile', icon: PersonOutlined, when: (role) => role === 'follower' },
  { to: '/regional', label: 'Regional Management', icon: AccountTreeOutlined, permission: 'regional.view' },
  { to: '/centres', label: 'Centres', icon: LocationCityOutlined, permission: 'centres.view' },
  { to: '/finance', label: 'Finance', icon: AccountBalanceOutlined, permission: 'finance.view' },
  { to: '/hr', label: 'HR & Employees', icon: BadgeOutlined, permission: 'hr.view' },
  { to: '/events', label: 'Events', icon: EventOutlined, permission: 'events.view' },
  { to: '/volunteers', label: 'Volunteers', icon: VolunteerActivismOutlined, permission: 'volunteers.view' },
  { to: '/campus', label: 'Campus Operations', icon: ApartmentOutlined, permission: 'campus.view' },
  { to: '/inventory', label: 'Inventory', icon: Inventory2Outlined, permission: 'inventory.view' },
  { to: '/procurement', label: 'Procurement', icon: ShoppingCartOutlined, permission: 'procurement.view' },
  { to: '/reports', label: 'Reports', icon: AssessmentOutlined, permission: 'reports.view' },
  { to: '/settings', label: 'Settings', icon: SettingsOutlined, permission: 'settings.view' },
]

const CrumbContext = createContext<{ setDetail: (value: string | null) => void }>({ setDetail: () => undefined })

export function useDetailCrumb(label?: string) {
  const { setDetail } = useContext(CrumbContext)
  useEffect(() => {
    setDetail(label ?? null)
    return () => setDetail(null)
  }, [label, setDetail])
}

export function AppShell() {
  const theme = useTheme()
  const mobile = useMediaQuery(theme.breakpoints.down('md'))
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('swarved-setu.sidebar') === '1')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [detail, setDetail] = useState<string | null>(null)
  const location = useLocation()
  const width = mobile ? 0 : collapsed ? COLLAPSED : EXPANDED

  useEffect(() => {
    window.scrollTo(0, 0)
    setMobileOpen(false)
  }, [location.pathname])

  const setStored = (next: boolean) => {
    setCollapsed(next)
    localStorage.setItem('swarved-setu.sidebar', next ? '1' : '0')
  }

  const drawer = (
    <Sidebar collapsed={!mobile && collapsed} onNavigate={() => setMobileOpen(false)} />
  )

  return (
    <CrumbContext.Provider value={{ setDetail }}>
      <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: colors.canvas }}>
        {mobile ? (
          <Drawer open={mobileOpen} onClose={() => setMobileOpen(false)} className="app-sidebar" PaperProps={{ sx: { width: EXPANDED, borderRight: `1px solid ${colors.border}` } }}>
            {drawer}
          </Drawer>
        ) : (
          <Box className="app-sidebar" sx={{ width, flexShrink: 0, transition: 'width 160ms ease' }}>
            <Drawer variant="permanent" open PaperProps={{ sx: { width, overflowX: 'hidden', borderRight: `1px solid ${colors.border}`, transition: 'width 160ms ease' } }}>
              {drawer}
            </Drawer>
          </Box>
        )}
        <Box className="app-content" sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
          <TopBar
            detail={detail}
            onMenu={() => (mobile ? setMobileOpen(true) : setStored(!collapsed))}
            menuIcon={mobile || collapsed ? <MenuIcon /> : <MenuOpenOutlined />}
          />
          <Box component="main" sx={{ p: { xs: 2, md: 3 }, flex: 1 }}>
            <Outlet />
          </Box>
        </Box>
      </Box>
    </CrumbContext.Provider>
  )
}

function Sidebar({ collapsed, onNavigate }: { collapsed: boolean; onNavigate: () => void }) {
  const { can, user } = useAuth()
  const items = NAV.filter((item) => {
    if (item.permission && !can(item.permission)) return false
    if (item.when && user && !item.when(user.role, user.followerId)) return false
    return true
  }).map((item) => item.to === '/my-profile' && user?.followerId ? { ...item, to: `/followers/${user.followerId}` } : item)

  return (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', bgcolor: '#fff' }}>
      <Stack direction="row" spacing={1.25} alignItems="center" sx={{ px: collapsed ? 1.5 : 2, height: 64 }}>
        <BrandMark />
        {collapsed ? null : (
          <Box>
            <Typography sx={{ fontWeight: 700, fontSize: '0.95rem', lineHeight: 1.2 }}>Swarved Setu</Typography>
            <Typography variant="caption" color="text.secondary">Mandir Dham</Typography>
          </Box>
        )}
      </Stack>
      <Divider />
      <List sx={{ px: 1, py: 1.5, overflowY: 'auto', flex: 1 }}>
        {items.map((item) => {
          const Icon = item.icon
          const button = (
            <ListItemButton
              key={item.to}
              component={NavLink}
              to={item.to}
              onClick={onNavigate}
              sx={{
                borderRadius: 1.5,
                mb: 0.4,
                minHeight: 40,
                px: collapsed ? 1.25 : 1.5,
                color: colors.text,
                '&.active': { bgcolor: colors.orangeSoft, color: colors.text, boxShadow: `inset 3px 0 0 ${colors.orange}` },
                '&.active .nav-icon': { color: colors.orange },
              }}
            >
              <ListItemIcon className="nav-icon" sx={{ minWidth: collapsed ? 0 : 34, color: colors.secondary }}>
                <Icon fontSize="small" />
              </ListItemIcon>
              {collapsed ? null : <ListItemText primary={item.label} slotProps={{ primary: { sx: { fontSize: '0.8125rem', fontWeight: 600 } } }} />}
            </ListItemButton>
          )
          return collapsed ? <Tooltip key={item.to} title={item.label} placement="right">{button}</Tooltip> : button
        })}
      </List>
    </Box>
  )
}

function TopBar({ detail, onMenu, menuIcon }: { detail: string | null; onMenu: () => void; menuIcon: ReactNode }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const matches = useMatches()
  const crumbs = matches.flatMap((match) => {
    const handle = match.handle as { crumb?: string } | undefined
    return handle?.crumb ? [{ label: handle.crumb, to: match.pathname }] : []
  })
  const [term, setTerm] = useState('')
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  const [profileAnchor, setProfileAnchor] = useState<HTMLElement | null>(null)
  const [noticeAnchor, setNoticeAnchor] = useState<HTMLElement | null>(null)
  const search = useApiQuery(['search', term], (actor) => api.search(actor, term), term.trim().length >= 2)
  const notices = useApiQuery(['notifications'], (actor) => api.listNotifications(actor))
  const geo = useApiQuery(['geography'], (actor) => api.listGeography(actor))
  const unread = notices.data?.filter((item) => !item.read).length ?? 0
  const area = useMemo(() => {
    if (!user || !geo.data) return 'Central administration'
    if (user.centreId) return geo.data.centres.find((item) => item.id === user.centreId)?.name ?? 'Centre'
    if (user.districtId) return geo.data.districts.find((item) => item.id === user.districtId)?.name ?? 'District'
    if (user.regionId) return geo.data.regions.find((item) => item.id === user.regionId)?.name ?? 'Region'
    if (user.stateId) return geo.data.states.find((item) => item.id === user.stateId)?.name ?? 'State'
    return 'Central administration'
  }, [geo.data, user])

  return (
    <Toolbar className="app-topbar" sx={{ position: 'sticky', top: 0, zIndex: 10, bgcolor: '#fff', borderBottom: `1px solid ${colors.border}`, minHeight: '64px !important', gap: 1.5 }}>
      <IconButton aria-label="Toggle navigation" onClick={onMenu} size="small">{menuIcon}</IconButton>
      <Breadcrumbs sx={{ display: { xs: 'none', sm: 'flex' }, flex: 1 }} separator="›">
        {crumbs.map((crumb, index) => (
          <Typography
            key={crumb.to}
            component={RouterLink}
            to={crumb.to}
            variant="body2"
            sx={{ color: index === crumbs.length - 1 && !detail ? colors.text : colors.secondary, textDecoration: 'none', fontWeight: 600 }}
          >
            {crumb.label}
          </Typography>
        ))}
        {detail ? <Typography variant="body2" fontWeight={600}>{detail}</Typography> : null}
      </Breadcrumbs>
      <Box sx={{ flex: { xs: 1, sm: '0 0 auto' }, position: 'relative' }}>
        <TextField
          size="small"
          placeholder="Search records"
          value={term}
          onChange={(event) => { setTerm(event.target.value); setAnchor(event.currentTarget) }}
          sx={{ width: { xs: '100%', sm: 260 } }}
          slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchOutlined fontSize="small" /></InputAdornment> } }}
        />
        <Menu anchorEl={anchor} open={Boolean(anchor && term.trim().length >= 2)} onClose={() => setAnchor(null)} slotProps={{ paper: { sx: { width: 320, maxHeight: 360 } } }}>
          {(search.data ?? []).length === 0 ? <MenuItem disabled>No matching records</MenuItem> : (search.data ?? []).map((hit) => (
            <MenuItem key={`${hit.kind}-${hit.id}`} onClick={() => { setAnchor(null); setTerm(''); navigate(hit.href) }}>
              <ListItemText primary={hit.title} secondary={hit.subtitle} />
            </MenuItem>
          ))}
        </Menu>
      </Box>
      <IconButton aria-label="Notifications" onClick={(event) => setNoticeAnchor(event.currentTarget)}>
        <Badge color="warning" variant={unread ? 'dot' : 'standard'}>
          <NotificationsNoneOutlined />
        </Badge>
      </IconButton>
      <Menu anchorEl={noticeAnchor} open={Boolean(noticeAnchor)} onClose={() => setNoticeAnchor(null)} slotProps={{ paper: { sx: { width: 340, maxHeight: 380 } } }}>
        <MenuItem onClick={() => { void api.markAllNotificationsRead(user!); setNoticeAnchor(null) }}>Mark all read</MenuItem>
        <Divider />
        {(notices.data ?? []).slice(0, 8).map((item) => (
          <MenuItem key={item.id} onClick={() => { void api.markNotificationRead(user!, item.id); setNoticeAnchor(null); navigate(item.href) }}>
            <ListItemText primary={item.title} secondary={item.body} slotProps={{ primary: { sx: { fontWeight: item.read ? 500 : 700, fontSize: '0.8125rem' } } }} />
          </MenuItem>
        ))}
        {(notices.data ?? []).length === 0 ? <MenuItem disabled>No notifications</MenuItem> : null}
      </Menu>
      <Stack direction="row" spacing={1} alignItems="center" sx={{ cursor: 'pointer' }} onClick={(event) => setProfileAnchor(event.currentTarget)}>
        <Box sx={{ width: 32, height: 32, borderRadius: '50%', bgcolor: colors.orangeSoft, color: colors.orange, display: 'grid', placeItems: 'center', fontWeight: 700, fontSize: '0.8rem' }}>
          {user?.name.slice(0, 1)}
        </Box>
        <Box sx={{ display: { xs: 'none', md: 'block' }, lineHeight: 1.2 }}>
          <Typography variant="body2" fontWeight={600}>{user?.name}</Typography>
          <Typography variant="caption" color="text.secondary">{user ? ROLE_LABELS[user.role] : ''} · {area}</Typography>
        </Box>
      </Stack>
      <Menu anchorEl={profileAnchor} open={Boolean(profileAnchor)} onClose={() => setProfileAnchor(null)}>
        <MenuItem disabled>{user ? ROLE_LABELS[user.role] : ''} · {area}</MenuItem>
        <MenuItem onClick={() => { setProfileAnchor(null); navigate('/settings') }}>Settings</MenuItem>
        <MenuItem onClick={() => { setProfileAnchor(null); logout(); navigate('/login') }}>
          <ListItemIcon><LogoutOutlined fontSize="small" /></ListItemIcon>
          Log out
        </MenuItem>
      </Menu>
    </Toolbar>
  )
}
