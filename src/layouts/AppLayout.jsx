import React, { useState, useRef, useEffect, useCallback } from 'react'
import { NavLink, Outlet, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../services/api'
import CompanyLogo from '../components/CompanyLogo'
import chendurEmblem from '../assets/chendur-emblem.png'
import ChangePasswordModal from '../components/ChangePasswordModal'
import {
  AccountingIcon,
  BillIcon,
  BusinessReportIcon,
  DeliveryTruckIcon,
  FarmIcon,
  RecycleBinIcon,
  ScienceIcon,
  SeoIcon,
  ShoppingIcon,
} from '../components/appIcons'
import { formatMoney } from '../utils/helpers'
import {
  LayoutDashboard,
  Building2,
  Users2,
  Package,
  Scale,
  BookOpen,
  UserCheck,
  LogOut,
  Menu,
  X,
  ChevronDown,
  Boxes,
  PlusCircle,
  MinusCircle,
  Globe,
  Search,
  Check,
  Briefcase,
  Trash2,
  ShieldCheck,
  Crown,
  Factory,
  ArrowRightLeft,
  Image,
  KeyRound,
  Wallet,
  CalendarCheck,
  FlaskConical,
  Bell,
  ArrowRight,
  FolderKanban,
  ChevronLeft,
  ChevronRight,
  Plus,
  FileText,
  Users,
  Receipt,
  MessageSquare,
  Settings,
} from 'lucide-react'

const SETTLEMENT_NAVIGATION = [
  { label: 'Dashboard', to: '/panel', icon: BusinessReportIcon, perm: 'dashboard.view', end: true },
  { label: 'Accounts', to: '/panel/accounts', icon: AccountingIcon, perm: 'accounts.view' },
  { label: 'Attendance', to: '/panel/attendance', icon: CalendarCheck, perm: 'attendance.view' },
  { label: 'Lab Reports', to: '/panel/lab-reports', icon: ScienceIcon, perm: 'lab.view' },
  { label: 'Projects', to: '/panel/projects', icon: FolderKanban, perm: 'projects.view' },
  { label: 'Vendors', to: '/panel/vendors', icon: DeliveryTruckIcon, perm: 'vendors.view' },
  { label: 'Products', to: '/panel/products', icon: ShoppingIcon, perm: 'products.view' },
  { label: 'Settlements', to: '/panel/settlements', icon: BillIcon, perm: 'settlements.view' },
  { label: 'Vendor Ledger', to: '/panel/vendor-ledger', icon: BookOpen, perm: 'vendor_ledger.view' },
]

const LAB_NAVIGATION = [
  { id: 'dashboard', label: 'Lab Dashboard', to: '/panel/lab-reports', icon: BusinessReportIcon },
  { id: 'reports', label: 'Lab Reports', to: '/panel/lab-reports?tab=reports', icon: ScienceIcon },
  { id: 'customers', label: 'Lab Customers', to: '/panel/lab-reports?tab=customers', icon: Users },
  { id: 'invoices', label: 'Lab Invoices', to: '/panel/lab-reports?tab=invoices', icon: BillIcon },
  { id: 'custom-invoices', label: 'Custom Invoices', to: '/panel/lab-reports?tab=custom-invoices', icon: BillIcon },
  { id: 'report-types', label: 'Report Types', to: '/panel/lab-reports?tab=report-types', icon: ScienceIcon },
  { id: 'parameters', label: 'Parameters', to: '/panel/lab-reports?tab=parameters', icon: ScienceIcon },
  { id: 'settings', label: 'Lab Settings', to: '/panel/lab-reports?tab=settings', icon: Settings },
  { id: 'trash', label: 'Trash & Archive', to: '/panel/lab-reports?tab=trash', icon: RecycleBinIcon },
]

// Enquiries, staff team and website CMS belong to the inventory & settlements side, not lab staff.
const ENQUIRY_ADMIN_NAVIGATION = [
  { id: 'enquiries', label: 'Enquiries & Traffic', to: '/panel/lab-reports?tab=enquiries', icon: SeoIcon },
  { id: 'staff', label: 'Staff Team', to: '/panel/lab-reports?tab=staff', icon: Users },
  { id: 'cms', label: 'Website CMS', to: '/panel/lab-reports?tab=cms', icon: SeoIcon },
]

const MASTER_ADMIN_NAVIGATION = [
  { label: 'Godowns', to: '/panel/branches', icon: FarmIcon },
  { label: 'Companies', to: '/panel/companies', icon: Briefcase },
  { label: 'Logo Management', to: '/panel/logo-management', icon: Image },
]

const INVENTORY_NAVIGATION = [
  { id: 'inventory-overview', label: 'Inventory Dashboard', to: '/panel/inventory', icon: ShoppingIcon, perm: 'inventory.view', end: true },
  { id: 'inward', label: 'Inward (Receipt)', to: '/panel/inventory/inward', icon: DeliveryTruckIcon, perm: 'inventory.view' },
  { id: 'outward', label: 'Outward / Dispatch', to: '/panel/inventory/outward', icon: DeliveryTruckIcon, perm: 'inventory.view' },
  { id: 'production', label: 'Mixing / Production', to: '/panel/inventory/production', icon: Factory, perm: 'inventory.view' },
  { id: 'transfer', label: 'Stock Transfer', to: '/panel/inventory?tab=transfer', icon: DeliveryTruckIcon, perm: 'inventory.transfer' },
  { id: 'lots', label: 'Lotwise Stock', to: '/panel/inventory/lots', icon: Boxes, perm: 'inventory.view' },
  { id: 'current-stock', label: 'Current Items Stock', to: '/panel/inventory?tab=current-stock', icon: ShoppingIcon, perm: 'inventory.view' },
  { id: 'ledger', label: 'Stock Ledger', to: '/panel/inventory?tab=ledger', icon: BookOpen, perm: 'inventory.view' },
  { id: 'items', label: 'Items', to: '/panel/inventory/items', icon: ShoppingIcon, perm: 'products.view' },
  { id: 'units', label: 'Units', to: '/panel/inventory/units', icon: Scale, perm: 'products.view' },
]

const navItemCls = (isActive) =>
  `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-semibold transition-all duration-150 ${
    isActive
      ? 'bg-[#F2544B] text-white font-extrabold shadow-lg shadow-rose-300/50'
      : 'text-slate-500 hover:bg-rose-50 hover:text-[#F2544B]'
  }`

const sectionLabelCls =
  'px-3 pt-1 pb-1 flex items-center justify-between select-none pointer-events-none'

function SuperAdminBranchSelector({ branches, branchId, setBranchId, user, companyName = 'CHENDUR FOODS' }) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [summary, setSummary] = useState(null)
  const dropdownRef = useRef(null)

  const fetchSummary = useCallback(() => {
    // Consolidated stock across every godown (no branch_id → company-wide totals).
    api
      .get('/lots/summary')
      .then((res) => setSummary(res.data))
      .catch(() => {})
  }, [])

  useEffect(() => {
    fetchSummary()
  }, [fetchSummary])

  // Retry whenever the switcher opens so totals never stay missing.
  useEffect(() => {
    if (open) fetchSummary()
  }, [open, fetchSummary])

  const fmtQty = (n) => Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 3 })
  const fmtValue = (n) => `₹${Math.round(Number(n || 0)).toLocaleString('en-IN')}`

  // Per-godown combined stock (sum of by_item rows per branch) from the same call.
  const branchTotals = {}
  for (const row of summary?.by_item || []) {
    const key = row.branch_id
    if (!branchTotals[key]) branchTotals[key] = { qty: 0, value: 0 }
    branchTotals[key].qty += Number(row.available_qty) || 0
    branchTotals[key].value += Number(row.stock_value) || 0
  }
  const combined = summary?.totals || null

  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Only resolve from the (company-scoped) branches list — never fall back to a
  // default_branch belonging to the previous company after a switch.
  const selectedBranch = (branches || []).find((b) => Number(b.id) === Number(branchId)) || null

  const isMulti = (branches && branches.length > 1) || user?.is_super_admin || user?.role?.name === 'SUPER ADMIN'

  const filteredBranches = (branches || []).filter((b) => {
    if (!search) return true
    const q = search.toLowerCase()
    return (
      (b.branch_name || b.name || '').toLowerCase().includes(q) ||
      (b.branch_code || b.code || '').toLowerCase().includes(q) ||
      (b.city || '').toLowerCase().includes(q)
    )
  })

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Inline Location Trigger Header */}
      <button
        type="button"
        onClick={() => isMulti && setOpen(!open)}
        className={`flex items-center gap-2 px-2 py-1 text-xs sm:text-sm font-bold text-[#1E293B] transition-colors rounded-lg ${
          isMulti ? 'hover:text-rose-700 hover:bg-slate-100/80 cursor-pointer' : 'cursor-default'
        }`}
      >
        <Building2 className="w-4 h-4 text-rose-500 shrink-0" />
        <span className="truncate max-w-[240px] sm:max-w-[340px] tracking-tight">
          {selectedBranch
            ? `${companyName} - ${selectedBranch.branch_name || selectedBranch.name}`
            : branchId
            ? `${companyName} - Godown #${branchId}`
            : `${companyName} - ALL GODOWNS${combined ? ` (${fmtQty(combined.total_qty)} MT)` : ''}`}
        </span>
        {isMulti && (
          <ChevronDown
            className={`w-3.5 h-3.5 text-slate-500 transition-transform duration-200 ${
              open ? 'rotate-180 text-rose-700' : ''
            }`}
          />
        )}
      </button>

      {/* Popover Glass Menu */}
      {open && isMulti && (
        <div className="absolute left-0 mt-2 w-80 sm:w-96 rounded-2xl bg-white/95 backdrop-blur-xl border border-rose-200/80 shadow-2xl z-50 p-4 space-y-3 animate-in fade-in zoom-in-95 duration-150">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-rose-100 pb-2.5">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#F2544B] text-white font-black">
                <Crown className="w-4 h-4 text-white" />
              </div>
              <div>
                <h4 className="text-xs font-extrabold text-[#1E293B] uppercase tracking-wide">
                  Godown Location Switcher
                </h4>
                <p className="text-[10px] text-slate-500 font-medium">
                  {branches.length} Operational Locations Available
                </p>
              </div>
            </div>
            <span className="rounded-full bg-rose-100 border border-rose-300 px-2 py-0.5 text-[9px] font-black text-rose-800">
              SUPER ADMIN ACCESS
            </span>
          </div>

          {/* Search Input */}
          <div className="relative">
            <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search godown name, code or city..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-slate-50/80 pl-8 pr-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:border-rose-400 focus:bg-white focus:outline-none"
            />
          </div>

          {/* Consolidated Option */}
          <div
            onClick={() => {
              setBranchId(null)
              setOpen(false)
            }}
            className={`flex items-center justify-between p-2.5 rounded-xl border cursor-pointer transition-all ${
              branchId === null
                ? 'border-rose-300 bg-rose-50 shadow-2xs font-bold text-rose-900'
                : 'border-slate-200 bg-slate-50/60 hover:bg-slate-100 text-slate-700'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-900 text-rose-300 font-black">
                <Globe className="w-3.5 h-3.5" />
              </div>
              <div>
                <div className="text-xs font-extrabold text-[#1E293B]">All Godowns (Consolidated)</div>
                <div className="text-[10px] text-slate-500">
                  {combined
                    ? `Combined stock: ${fmtQty(combined.total_qty)} MT • ${fmtValue(combined.total_value)}`
                    : 'Live combined stock across all branches'}
                </div>
              </div>
            </div>
            {branchId === null && (
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#F2544B] text-white font-black">
                <Check className="w-3.5 h-3.5" />
              </span>
            )}
          </div>

          {/* Individual Godowns List */}
          <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
            <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block px-1">
              Select Specific Godown:
            </span>

            {filteredBranches.length === 0 ? (
              <div className="py-4 text-center text-xs text-slate-400">No godowns match search.</div>
            ) : (
              filteredBranches.map((b) => {
                const isSelected = Number(branchId) === Number(b.id)
                return (
                  <div
                    key={b.id}
                    onClick={() => {
                      setBranchId(Number(b.id))
                      setOpen(false)
                    }}
                    className={`flex items-center justify-between p-2.5 rounded-xl border cursor-pointer transition-all ${
                      isSelected
                        ? 'border-rose-300 bg-rose-50 shadow-2xs font-bold text-rose-900'
                        : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-800 font-bold shrink-0">
                        <Building2 className="w-3.5 h-3.5 text-rose-500" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold text-[#1E293B] truncate">
                          {b.branch_name || b.name}
                        </div>
                        <div className="text-[10px] text-slate-500 flex items-center gap-1">
                          <span>Code: {b.branch_code || b.code || `BR-${b.id}`}</span>
                          {b.city && <span>• {b.city}</span>}
                        </div>
                      </div>
                    </div>

                    {branchTotals[b.id] && (
                      <span className="text-[10px] font-bold text-slate-500 shrink-0 mr-1">
                        {fmtQty(branchTotals[b.id].qty)} MT
                      </span>
                    )}

                    {isSelected && (
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#F2544B] text-white font-black shrink-0">
                        <Check className="w-3.5 h-3.5" />
                      </span>
                    )}
                  </div>
                )
              })
            )}
          </div>
        </div>
      )}
    </div>
  )
}

function CompanySwitcher({ companies = [], activeCompany, onSelect }) {
  const [open, setOpen] = useState(false)
  const dropdownRef = useRef(null)

  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const isMulti = Boolean(companies && companies.length > 1)
  const label = activeCompany?.company_name || activeCompany?.short_name || 'Active Company'

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => isMulti && setOpen(!open)}
        className={`flex items-center gap-2.5 rounded-xl px-2.5 py-1 text-xs font-bold text-[#1E293B] transition-all sm:text-sm border border-slate-200/90 bg-white shadow-2xs ${
          isMulti ? 'cursor-pointer hover:border-rose-400 hover:bg-rose-50/50' : 'cursor-default'
        }`}
        title={isMulti ? 'Switch active company' : label}
      >
        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-50 border border-slate-200 p-0.5 shadow-2xs">
          <CompanyLogo company={activeCompany} initialsClass="text-[9px]" />
        </div>
        <div className="flex flex-col text-left min-w-0">
          <span className="max-w-[150px] truncate tracking-tight sm:max-w-[220px] font-extrabold text-xs text-[#1E293B] leading-tight">
            {label}
          </span>
          <span className="text-[9px] font-bold text-rose-700 uppercase tracking-wider leading-none mt-0.5">
            {activeCompany?.short_name || 'Active Company'}
          </span>
        </div>
        {isMulti && (
          <ChevronDown
            className={`w-3.5 h-3.5 text-slate-500 transition-transform duration-200 ${
              open ? 'rotate-180 text-rose-700' : ''
            }`}
          />
        )}
      </button>

      {open && isMulti && (
        <div className="absolute left-0 z-50 mt-2 w-80 rounded-2xl border border-rose-200/80 bg-white/95 p-4 shadow-2xl backdrop-blur-xl animate-in fade-in zoom-in-95 duration-150 sm:w-96">
          <div className="flex items-center justify-between border-b border-rose-100 pb-2.5">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#F2544B] font-black text-white">
                <Briefcase className="w-4 h-4 text-white" />
              </div>
              <div>
                <h4 className="text-xs font-extrabold uppercase tracking-wide text-[#1E293B]">Company Switcher</h4>
                <p className="text-[10px] font-medium text-slate-500">{companies.length} companies available</p>
              </div>
            </div>
          </div>

          <div className="mt-3 space-y-1.5 max-h-72 overflow-y-auto pr-1">
            {companies.map((c) => {
              const isSelected = Number(activeCompany?.id) === Number(c.id)
              return (
                <div
                  key={c.id}
                  onClick={() => {
                    onSelect(c)
                    setOpen(false)
                  }}
                  className={`flex cursor-pointer items-center justify-between rounded-xl border p-2.5 transition-all ${
                    isSelected
                      ? 'border-rose-300 bg-rose-50 font-bold text-rose-900 shadow-2xs'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white border border-slate-200 p-0.5 shadow-2xs">
                      <CompanyLogo company={c} initialsClass="text-[10px]" />
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-xs font-extrabold text-[#1E293B]">{c.company_name}</div>
                      <div className="flex items-center gap-1 text-[10px] text-slate-500">
                        {c.gstin && <span>GSTIN: {c.gstin}</span>}
                        {c.city && <span>• {c.city}</span>}
                      </div>
                    </div>
                  </div>
                  {isSelected && (
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#F2544B] font-black text-white">
                      <Check className="w-3.5 h-3.5" />
                    </span>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

export default function AppLayout() {
  const { user, isSuperAdmin, can, logout, branchId, setBranchId, branches, companies, activeCompany, setCompanyById } =
    useAuth()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem('senthur-sidebar-collapsed') !== '0'
    } catch {
      return true
    }
  })
  const toggleCollapsed = () => {
    setCollapsed((c) => {
      const next = !c
      try {
        localStorage.setItem('senthur-sidebar-collapsed', next ? '1' : '0')
      } catch {
        // ignore
      }
      return next
    })
  }
  const [passwordOpen, setPasswordOpen] = useState(false)
  const [menuQuery, setMenuQuery] = useState('')
  const [sideStats, setSideStats] = useState({ net: 0, present: 0, total: 0, lab: 0 })
  const location = useLocation()
  const navigate = useNavigate()
  const { slug: companySlug } = useParams()
  const [searchParams] = useSearchParams()
  const panelBase = companySlug ? `/panel/${companySlug}` : '/panel'
  const navTo = (to) => (to === '/panel' ? panelBase : `${panelBase}${to.slice('/panel'.length)}`)

  const currentTab = searchParams.get('tab') || 'gold-dashboard'
  const labTab = searchParams.get('tab') || 'dashboard'

  const displayName = user?.name || 'Administrator'
  const displayEmail = user?.email || ''
  const initials = displayName ? displayName.slice(0, 2).toUpperCase() : 'LG'
  const companyShort = activeCompany?.short_name || activeCompany?.company_name || 'Active Company'
  const isInventorySection = location.pathname.includes('/inventory')

  // Sidebar bottom card: live stats from the local ERP modules.
  useEffect(() => {
    let alive = true
    const load = async () => {
      const [acc, att, lab] = await Promise.allSettled([
        api.get('/accounts/summary'),
        api.get('/attendance/summary'),
        api.get('/lab/summary'),
      ])
      if (!alive) return
      const a = acc.status === 'fulfilled' ? (acc.value?.data?.data ?? acc.value?.data ?? {}) : {}
      const t = att.status === 'fulfilled' ? (att.value?.data?.data ?? att.value?.data ?? {}) : {}
      const l = lab.status === 'fulfilled' ? (lab.value?.data?.data ?? lab.value?.data ?? {}) : {}
      setSideStats({
        net: Number(a.net_balance ?? 0),
        present: Number(t.today_counts?.present ?? t.present_today ?? 0),
        total: Number(t.total_employees ?? t.total ?? 0),
        lab: Number(l.total_reports ?? 0),
      })
    }
    load()
    return () => {
      alive = false
    }
  }, [location.pathname])

  const q = menuQuery.trim().toLowerCase()
  const filterNav = (items) => (q ? items.filter((item) => item.label.toLowerCase().includes(q)) : items)

  const settlementNav = filterNav(SETTLEMENT_NAVIGATION.filter((item) => !item.perm || can(item.perm)))
  const inventoryNav = filterNav(INVENTORY_NAVIGATION.filter((item) => !item.perm || can(item.perm)))
  const masterAdminNav = filterNav(MASTER_ADMIN_NAVIGATION)
  const showLabNav = can('lab.view') && !isSuperAdmin
  const labNav = showLabNav ? filterNav(LAB_NAVIGATION) : []
  const roleName = String(user?.role?.name || user?.role?.label || '').toLowerCase()
  const isLabStaff = roleName.includes('lab')
  const enquiryAdminNav = can('lab.view') && !isSuperAdmin && !isLabStaff ? filterNav(ENQUIRY_ADMIN_NAVIGATION) : []
  const showUserManagement = can('users.view')

  return (
    <div className="flex h-screen overflow-hidden bg-[#F5F5F7] font-sans text-slate-800">
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/30 backdrop-blur-xs lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed top-3 bottom-3 left-3 z-50 flex w-64 flex-col rounded-[26px] bg-white ring-1 ring-slate-200/80 shadow-xl shadow-slate-300/40 overflow-hidden transition-all duration-200 ease-in-out lg:static lg:m-3 lg:translate-x-0 ${
          collapsed ? 'lg:w-[76px]' : 'lg:w-68'
        } ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        {/* Brand */}
        <div className={`flex items-center border-b border-rose-100/80 ${collapsed ? 'justify-center px-2 py-3' : 'gap-2.5 px-4 py-3'}`}>
          <img
            src={chendurEmblem}
            alt="Chendur Foods"
            title="Chendur Foods"
            className="h-11 w-11 shrink-0 object-contain"
          />
          {!collapsed && (
            <div className="min-w-0">
              <p className="truncate text-sm font-black leading-tight tracking-tight text-slate-900">Chendur Foods</p>
              <p className="truncate text-[9px] font-bold uppercase tracking-[0.14em] text-[#F2544B]">Business Software</p>
            </div>
          )}
        </div>

        {/* Greeting Header */}
        <div className={`flex items-center gap-3 border-b border-rose-100/80 ${collapsed ? 'flex-col justify-center gap-2 px-2 py-3 lg:flex-col lg:justify-center' : 'px-4 py-4'}`}>
          <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full bg-rose-100 ring-2 ring-rose-200">
            <span className="absolute inset-0 flex items-center justify-center text-xs font-extrabold text-[#F2544B]">
              {initials}
            </span>
          </div>
          {!collapsed && (
            <div className="flex-1 min-w-0">
              <p className="text-[11px] font-medium text-slate-400 leading-none">Hello,</p>
              <p className="mt-1 truncate text-sm font-extrabold tracking-tight text-slate-900">{displayName}</p>
              <p className="mt-0.5 truncate text-[10px] font-bold uppercase tracking-wider text-[#F2544B]">
                {companyShort}
              </p>
            </div>
          )}
          <button
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-[#F2544B] lg:hidden cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={toggleCollapsed}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden cursor-pointer items-center justify-center rounded-xl border border-rose-100 bg-rose-50/60 p-1.5 text-[#F2544B] transition hover:bg-rose-100 lg:flex"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-3">
          {settlementNav.length > 0 && (
            <div className="space-y-1">
              <div className={`${sectionLabelCls} ${collapsed ? "lg:hidden" : ""}`}>
                <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-rose-400">
                  Main Menu
                </span>
                <div className="h-px w-10 bg-rose-100" />
              </div>

              {settlementNav.map((item) => {
                const Icon = item.icon
                return (
                  <NavLink
                    key={item.to}
                    title={item.label}
                    to={navTo(item.to)}
                    end={item.end || item.to === '/panel'}
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) => `${navItemCls(isActive)} ${collapsed ? "justify-center px-0" : ""}`}
                  >
                    <Icon className="w-[18px] h-[18px] shrink-0" strokeWidth={2.1} />
                    <span className={`truncate flex-1 ${collapsed ? "lg:hidden" : ""}`}>{item.label}</span>
                  </NavLink>
                )
              })}
            </div>
          )}

          {inventoryNav.length > 0 && (
            <div className="space-y-1 pt-2 border-t border-rose-100/80">
              <div className={`${sectionLabelCls} ${collapsed ? "lg:hidden" : ""}`}>
                <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-rose-400">
                  Inventory
                </span>
                <div className="h-px w-10 bg-rose-100" />
              </div>

              {inventoryNav.map((item) => {
                const Icon = item.icon
                const targetPath = item.to.split('?')[0]
                const targetSearch = item.to.includes('?') ? `?${item.to.split('?')[1]}` : ''
                const fullHref = navTo(targetPath) + targetSearch

                const isQueryItem = item.to.includes('?tab=')
                const isItemActive = isQueryItem
                  ? location.pathname.endsWith('/inventory') && currentTab === item.id
                  : item.end
                  ? location.pathname === navTo(targetPath) && !location.search
                  : location.pathname.startsWith(navTo(targetPath))

                return (
                  <NavLink
                    key={item.id || item.to}
                    title={item.label}
                    to={fullHref}
                    onClick={() => setSidebarOpen(false)}
                    className={`${navItemCls(isItemActive)} ${collapsed ? "justify-center px-0" : ""}`}
                  >
                    <Icon className="w-[18px] h-[18px] shrink-0" strokeWidth={2.1} />
                    <span className={`truncate flex-1 ${collapsed ? "lg:hidden" : ""}`}>{item.label}</span>
                  </NavLink>
                )
              })}
            </div>
          )}

          {enquiryAdminNav.length > 0 && (
            <div className="space-y-1 pt-2 border-t border-rose-100/80">
              <div className={`${sectionLabelCls} ${collapsed ? "lg:hidden" : ""}`}>
                <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-rose-400">
                  Enquiries &amp; Website
                </span>
                <div className="h-px w-10 bg-rose-100" />
              </div>

              {enquiryAdminNav.map((item) => {
                const Icon = item.icon
                const targetPath = item.to.split('?')[0]
                const targetSearch = item.to.includes('?') ? `?${item.to.split('?')[1]}` : ''
                const fullHref = navTo(targetPath) + targetSearch
                const isLabRoute = location.pathname.endsWith('/lab-reports')
                const isItemActive = isLabRoute && labTab === item.id

                return (
                  <NavLink
                    key={item.id}
                    title={item.label}
                    to={fullHref}
                    onClick={() => setSidebarOpen(false)}
                    className={`${navItemCls(isItemActive)} ${collapsed ? "justify-center px-0" : ""}`}
                  >
                    <Icon className="w-[18px] h-[18px] shrink-0" strokeWidth={2.1} />
                    <span className={`truncate flex-1 ${collapsed ? "lg:hidden" : ""}`}>{item.label}</span>
                  </NavLink>
                )
              })}
            </div>
          )}

          {labNav.length > 0 && (
            <div className="space-y-1 pt-2 border-t border-rose-100/80">
              <div className={`${sectionLabelCls} ${collapsed ? "lg:hidden" : ""}`}>
                <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-rose-400">
                  Lab Quick Links
                </span>
                <div className="h-px w-10 bg-rose-100" />
              </div>

              {labNav.map((item) => {
                const Icon = item.icon
                const targetPath = item.to.split('?')[0]
                const targetSearch = item.to.includes('?') ? `?${item.to.split('?')[1]}` : ''
                const fullHref = navTo(targetPath) + targetSearch
                const isLabRoute = location.pathname.endsWith('/lab-reports')
                const isItemActive = isLabRoute && (labTab === item.id || (item.id === 'reports' && (labTab === 'view-report' || labTab === 'edit-report')))

                return (
                  <NavLink
                    key={item.id}
                    title={item.label}
                    to={fullHref}
                    onClick={() => setSidebarOpen(false)}
                    className={`${navItemCls(isItemActive)} ${collapsed ? "justify-center px-0" : ""}`}
                  >
                    <Icon className="w-[18px] h-[18px] shrink-0" strokeWidth={2.1} />
                    <span className={`truncate flex-1 ${collapsed ? "lg:hidden" : ""}`}>{item.label}</span>
                  </NavLink>
                )
              })}
            </div>
          )}

          {showUserManagement && (
            <div className="space-y-1 pt-2 border-t border-rose-100/80">
              <div className={`${sectionLabelCls} ${collapsed ? "lg:hidden" : ""}`}>
                <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-rose-400">
                  User Management
                </span>
              </div>
              <NavLink
                to={navTo('/panel/users')}
                title="Users & Staff"
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) => `${navItemCls(isActive)} ${collapsed ? "justify-center px-0" : ""}`}
              >
                <UserCheck className="w-[18px] h-[18px] shrink-0" strokeWidth={2.1} />
                <span className={`truncate flex-1 ${collapsed ? "lg:hidden" : ""}`}>Users & Staff</span>
              </NavLink>
              {isSuperAdmin && (
                <NavLink
                  to={navTo('/panel/roles')}
                  title="Roles & Permissions"
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) => `${navItemCls(isActive)} ${collapsed ? "justify-center px-0" : ""}`}
                >
                  <ShieldCheck className="w-[18px] h-[18px] shrink-0" strokeWidth={2.1} />
                  <span className={`truncate flex-1 ${collapsed ? "lg:hidden" : ""}`}>Roles & Permissions</span>
                </NavLink>
              )}
            </div>
          )}

          {isSuperAdmin && masterAdminNav.length > 0 && (
            <div className="space-y-1 pt-2 border-t border-rose-100/80">
              <div className={`${sectionLabelCls} ${collapsed ? "lg:hidden" : ""}`}>
                <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-rose-400">
                  Master Admin
                </span>
              </div>

              {masterAdminNav.map((item) => {
                const Icon = item.icon
                return (
                  <NavLink
                    key={item.to}
                    title={item.label}
                    to={navTo(item.to)}
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) => `${navItemCls(isActive)} ${collapsed ? "justify-center px-0" : ""}`}
                  >
                    <Icon className="w-[18px] h-[18px] shrink-0" strokeWidth={2.1} />
                    <span className={`truncate flex-1 ${collapsed ? "lg:hidden" : ""}`}>{item.label}</span>
                  </NavLink>
                )
              })}
            </div>
          )}

          {isSuperAdmin && (
            <div className="pt-2 border-t border-rose-100/80">
              <NavLink
                to={navTo('/panel/trash')}
                title="Trash"
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) => `${navItemCls(isActive)} ${collapsed ? "justify-center px-0" : ""}`}
              >
                <RecycleBinIcon className="w-[18px] h-[18px] shrink-0" />
                <span className={`truncate flex-1 ${collapsed ? "lg:hidden" : ""}`}>Trash</span>
              </NavLink>
            </div>
          )}
        </nav>

        {/* Bottom red stats card + user row */}
        <div className="space-y-2.5 border-t border-rose-100/80 p-3">
          <div className={`rounded-2xl bg-gradient-to-br from-[#F2544B] via-[#EC4A42] to-[#D94137] p-3.5 text-white shadow-lg shadow-rose-200/70 ${collapsed ? "lg:hidden" : ""}`}>
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-rose-100">Today at a glance</p>
              <span className="h-1.5 w-1.5 rounded-full bg-white/80" />
            </div>
            <div className="mt-2.5 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-rose-100">Net balance</span>
                <span className="text-[11px] font-extrabold">{formatMoney(sideStats.net)}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-rose-100">Present today</span>
                <span className="text-[11px] font-extrabold">
                  {sideStats.present}
                  {sideStats.total > 0 ? ` / ${sideStats.total}` : ''}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-rose-100">Lab reports</span>
                <span className="text-[11px] font-extrabold">{sideStats.lab}</span>
              </div>
            </div>
            <NavLink
              to={panelBase}
              onClick={() => setSidebarOpen(false)}
              className="mt-3 flex items-center justify-center gap-1.5 rounded-xl bg-white px-3 py-2 text-[11px] font-extrabold text-[#F2544B] shadow-sm hover:bg-rose-50 transition-colors"
            >
              Open Dashboard
              <ArrowRight className="h-3.5 w-3.5" />
            </NavLink>
          </div>

          <div className={`flex items-center justify-between gap-2 rounded-2xl bg-slate-50 px-3 py-2 ring-1 ring-slate-200/80 ${collapsed ? 'lg:justify-center lg:px-1.5' : ''}`}>
            <div className={`flex items-center gap-2.5 min-w-0 ${collapsed ? 'lg:hidden' : ''}`}>
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#F2544B] text-[10px] font-extrabold text-white">
                {initials}
              </div>
              <div className={`min-w-0 ${collapsed ? 'lg:hidden' : ''}`}>
                <p className="text-[11px] font-extrabold text-slate-800 truncate">{displayName}</p>
                <p className="text-[10px] font-medium text-slate-500 truncate">{user?.role?.label || 'Administrator'}</p>
              </div>
            </div>
            <div className={`flex items-center gap-1 shrink-0 ${collapsed ? 'lg:flex-col lg:gap-0.5' : ''}`}>
              <button
                onClick={() => setPasswordOpen(true)}
                title="Change password"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-white hover:text-[#F2544B] ring-1 ring-transparent hover:ring-rose-100 transition-colors cursor-pointer"
              >
                <KeyRound className="w-4 h-4" />
              </button>
              <button
                onClick={() => logout()}
                title="Sign out"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-white hover:text-[#F2544B] ring-1 ring-transparent hover:ring-rose-100 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Container */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden text-slate-800">
        {/* Top Navbar */}
        <header className="flex h-16 shrink-0 items-center justify-between gap-3 px-4 lg:px-8 z-20">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              className="rounded-lg p-1.5 text-slate-600 hover:bg-white lg:hidden"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu className="w-4 h-4" />
            </button>

            <CompanySwitcher
              companies={companies}
              activeCompany={activeCompany}
              onSelect={(c) => {
                setCompanyById(c.id)
                if (c.slug) navigate(`/panel/${c.slug}`)
              }}
            />

            {isInventorySection && (
              <SuperAdminBranchSelector
                branches={branches}
                branchId={branchId}
                setBranchId={setBranchId}
                user={user}
                companyName={companyShort}
              />
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <div className="relative hidden md:block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={menuQuery}
                onChange={(e) => setMenuQuery(e.target.value)}
                placeholder="Search menu..."
                className="w-44 rounded-xl border border-slate-200 bg-white py-2 pl-8 pr-3 text-xs font-medium text-slate-700 shadow-2xs placeholder:text-slate-400 focus:border-[#F2544B] focus:outline-none lg:w-56"
              />
            </div>
            <button
              type="button"
              title="Notifications"
              className="relative rounded-xl border border-slate-200 bg-white p-2 text-slate-500 shadow-2xs hover:text-[#F2544B] hover:border-rose-200 transition-colors cursor-pointer"
            >
              <Bell className="h-4 w-4" />
              <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-[#F2544B]" />
            </button>
            <div className="hidden md:flex flex-col text-right">
              <span className="text-xs font-bold text-slate-900">{displayName}</span>
              <span className="text-[10px] text-slate-500">{displayEmail}</span>
            </div>
            <div className="relative h-9 w-9 shrink-0 rounded-full overflow-hidden bg-[#F2544B] ring-2 ring-white shadow-md">
              <span className="absolute inset-0 flex items-center justify-center text-[11px] font-extrabold text-white">
                {initials}
              </span>
            </div>
          </div>
        </header>

        {/* Content Area */}
        <main id="panel-main" className="flex-1 overflow-y-auto overflow-x-hidden px-4 pb-6 pt-1 lg:px-8 lg:pb-8">
          <Outlet />
        </main>
      </div>

      <ChangePasswordModal open={passwordOpen} onClose={() => setPasswordOpen(false)} />
    </div>
  )
}
