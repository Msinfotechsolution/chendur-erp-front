import React, { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import {
  FlaskConical, LayoutDashboard, Plus, FileText, Users, Receipt, MessageSquare,
  Settings, Globe, Trash2,
} from 'lucide-react'
import {
  BillIcon,
  BusinessReportIcon,
  RecycleBinIcon,
  ScienceIcon,
  SeoIcon,
} from '../../components/appIcons'
import { Dashboard } from '../../kl/pages/Dashboard'
import { NewReport } from '../../kl/pages/NewReport'
import { Reports } from '../../kl/pages/Reports'
import { ViewReport } from '../../kl/pages/ViewReport'
import { EditReport } from '../../kl/pages/EditReport'
import { Trash } from '../../kl/pages/Trash'
import { Customers } from '../../kl/pages/admin/Customers'
import { Invoices } from '../../kl/pages/admin/Invoices'
import { CustomInvoice } from '../../kl/pages/admin/CustomInvoice'
import { ReportTypes } from '../../kl/pages/admin/ReportTypes'
import { Parameters } from '../../kl/pages/admin/Parameters'
import { Enquiries } from '../../kl/pages/admin/Enquiries'
import { Staff } from '../../kl/pages/admin/Staff'
import { Cms } from '../../kl/pages/admin/Cms'
import { Settings as LabSettings } from '../../kl/pages/admin/Settings'

const LAB_NAV = [
  { id: 'dashboard', label: 'Dashboard', icon: BusinessReportIcon, hint: 'Overview' },
  { id: 'new-report', label: 'New Report', icon: Plus, hint: 'Create sample' },
  { id: 'reports', label: 'Reports', icon: ScienceIcon, hint: 'All reports' },
  { id: 'customers', label: 'Customers', icon: Users, hint: 'Parties & groups' },
  { id: 'invoices', label: 'Invoices', icon: BillIcon, hint: 'Billing & settlement' },
  { id: 'custom-invoices', label: 'Custom Invoices', icon: BillIcon, hint: 'Custom bill' },
  { id: 'report-types', label: 'Report Types', icon: ScienceIcon, hint: 'Test categories' },
  { id: 'parameters', label: 'Parameters', icon: ScienceIcon, hint: 'Test list' },
  { id: 'enquiries', label: 'Enquiries & Traffic', icon: SeoIcon, hint: 'Leads & visits' },
  { id: 'staff', label: 'Staff Team', icon: Users, hint: 'Team access' },
  { id: 'cms', label: 'Website CMS', icon: SeoIcon, hint: 'Website content' },
  { id: 'settings', label: 'Settings', icon: Settings, hint: 'Lab profile' },
  { id: 'trash', label: 'Trash & Archive', icon: RecycleBinIcon, hint: 'Deleted items' },
]

const LAB_TAB_IDS = new Set(LAB_NAV.map((item) => item.id))

export default function LabReports() {
  const { isSuperAdmin, isAdmin } = useAuth()
  const showQuickGrid = isSuperAdmin || isAdmin
  const [searchParams, setSearchParams] = useSearchParams()
  const tabParam = searchParams.get('tab')
  const [activeTab, setActiveTabState] = useState(() => (tabParam && LAB_TAB_IDS.has(tabParam) ? tabParam : 'dashboard'))
  const [selectedReportId, setSelectedReportId] = useState(null)

  const currentUrlTab = activeTab === 'view-report' || activeTab === 'edit-report' ? 'reports' : activeTab

  // Sidebar lab quick links change ?tab= - keep the open tab in sync.
  useEffect(() => {
    const urlTab = tabParam && LAB_TAB_IDS.has(tabParam) ? tabParam : 'dashboard'
    if (urlTab !== currentUrlTab) setActiveTabState(urlTab)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tabParam])

  const setActiveTab = (tab) => {
    setActiveTabState(tab)
    const urlTab = tab === 'view-report' || tab === 'edit-report' ? 'reports' : tab
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (urlTab === 'dashboard') next.delete('tab')
        else next.set('tab', urlTab)
        return next
      },
      { replace: true },
    )
  }

  const navTab = currentUrlTab

  return (
    <div className="space-y-5">
      {/* Hero header */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#B3261E] via-[#D94137] to-[#F2544B] px-5 py-5 sm:px-7 sm:py-6 shadow-[0_12px_35px_rgba(179,38,30,0.25)]">
        <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-white/10" />
        <div className="pointer-events-none absolute -bottom-24 right-24 h-48 w-48 rounded-full bg-[#C99A2E]/25" />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-white ring-1 ring-white/25 backdrop-blur-sm">
              <FlaskConical className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-extrabold uppercase tracking-[0.22em] text-amber-100/90">Chendur Foods · Laboratory</p>
              <h1 className="text-2xl font-black tracking-tight text-white">Lab Reports</h1>
              <p className="text-xs font-medium text-rose-50/90">Lab tests, sample reports, invoices and lab administration</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setActiveTab('new-report')}
              className="inline-flex items-center gap-1.5 rounded-2xl bg-white px-4 py-2.5 text-xs font-extrabold text-[#B3261E] shadow-lg shadow-black/10 transition hover:-translate-y-0.5 hover:bg-amber-50"
            >
              <Plus className="h-4 w-4" /> New Report
            </button>
            <button
              onClick={() => setActiveTab('reports')}
              className="inline-flex items-center gap-1.5 rounded-2xl border border-white/30 bg-white/10 px-4 py-2.5 text-xs font-bold text-white backdrop-blur-sm transition hover:bg-white/20"
            >
              <FileText className="h-4 w-4" /> View Reports
            </button>
          </div>
        </div>
      </div>

      {/* Lab navigation: wraps into grid, no horizontal scroll.
          Hidden for lab staff because the same quick links are in the sidebar. */}
      <div className={`rounded-3xl border border-rose-100/80 bg-white p-3 shadow-[0_4px_25px_rgba(0,0,0,0.03)] ${showQuickGrid ? '' : 'hidden'}`}>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-7">
          {LAB_NAV.map((item) => {
            const Icon = item.icon
            const active = navTab === item.id
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                title={item.label}
                className={`group flex min-w-0 items-center gap-2.5 rounded-2xl border px-3 py-2.5 text-left transition-all ${
                  active
                    ? 'border-transparent bg-gradient-to-r from-[#F2544B] to-[#D94137] text-white shadow-[0_6px_18px_rgba(217,65,55,0.30)]'
                    : 'border-slate-100 bg-slate-50/60 text-slate-600 hover:-translate-y-0.5 hover:border-rose-200 hover:bg-rose-50 hover:text-[#B3261E] hover:shadow-sm'
                }`}
              >
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition ${
                    active ? 'bg-white/20 text-white' : 'bg-white text-[#D94137] ring-1 ring-rose-100 group-hover:bg-[#F2544B] group-hover:text-white group-hover:ring-[#F2544B]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[11px] font-extrabold leading-tight">{item.label}</span>
                  <span className={`block truncate text-[9px] font-semibold ${active ? 'text-rose-50/85' : 'text-slate-400'}`}>{item.hint}</span>
                </span>
              </button>
            )
          })}
        </div>
      </div>

      <div className="lab-kl-root min-w-0 max-w-full">
        {activeTab === 'dashboard' && <Dashboard setActiveTab={setActiveTab} setSelectedReportId={setSelectedReportId} />}
        {activeTab === 'new-report' && <NewReport setActiveTab={setActiveTab} setSelectedReportId={setSelectedReportId} />}
        {activeTab === 'reports' && <Reports setActiveTab={setActiveTab} setSelectedReportId={setSelectedReportId} />}
        {activeTab === 'view-report' && <ViewReport reportId={selectedReportId} setActiveTab={setActiveTab} setSelectedReportId={setSelectedReportId} />}
        {activeTab === 'edit-report' && <EditReport reportId={selectedReportId} setActiveTab={setActiveTab} setSelectedReportId={setSelectedReportId} />}
        {activeTab === 'customers' && <Customers />}
        {activeTab === 'invoices' && <Invoices />}
        {activeTab === 'custom-invoices' && <CustomInvoice onSaved={() => {}} showForm={true} showEntries={false} />}
        {activeTab === 'report-types' && <ReportTypes />}
        {activeTab === 'parameters' && <Parameters />}
        {activeTab === 'enquiries' && <Enquiries />}
        {activeTab === 'staff' && <Staff />}
        {activeTab === 'cms' && <Cms />}
        {activeTab === 'settings' && <LabSettings />}
        {activeTab === 'trash' && <Trash setActiveTab={setActiveTab} />}
      </div>
    </div>
  )
}
