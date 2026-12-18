import React, { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import api, { apiErrorMessage } from '../services/api'
import { useAuth } from '../context/AuthContext'
import Accounts from './accounts/Accounts'
import Attendance from './attendance/Attendance'
import LabReports from './lab/LabReports'
import Settlements from './settlements/Settlements'
import {
  Wallet,
  CalendarCheck,
  FlaskConical,
  Scale,
  TrendingUp,
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  Calendar,
  Plus,
  FileText,
  Clock,
  CheckCircle2,
  Package,
} from 'lucide-react'
import { PageSpinner } from '../components'
import { AccountingIcon, BillIcon, BusinessReportIcon, ScienceIcon } from '../components/appIcons'
import { today, monthStart, formatDate, formatMoney } from '../utils/helpers'

const card = 'rounded-3xl border border-slate-200/70 bg-white shadow-sm shadow-slate-200/40'

const DASH_TABS = ['overview', 'accounts', 'attendance', 'lab', 'settlements']

export default function Dashboard() {
  const { can } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const urlTab = searchParams.get('dash')
  const [activeTab, setActiveTab] = useState(() => (DASH_TABS.includes(urlTab) ? urlTab : 'overview'))
  const [data, setData] = useState(null)
  const [accounts, setAccounts] = useState(null)
  const [attendance, setAttendance] = useState(null)
  const [lab, setLab] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [fromDate, setFromDate] = useState(() => monthStart())
  const [toDate, setToDate] = useState(() => today())

  const fetchAll = async () => {
    setLoading(true)
    setError('')
    try {
      const [dash, acc, att, lb] = await Promise.allSettled([
        api.get('/dashboard', { params: { from_date: fromDate, to_date: toDate } }),
        api.get('/accounts/summary'),
        api.get('/attendance/summary'),
        api.get('/lab/summary'),
      ])
      if (dash.status === 'fulfilled') setData(dash.value?.data?.data ?? null)
      else setError(apiErrorMessage(dash.reason, 'Failed to load dashboard data'))
      setAccounts(acc.status === 'fulfilled' ? (acc.value?.data?.data ?? acc.value?.data ?? {}) : {})
      setAttendance(att.status === 'fulfilled' ? (att.value?.data?.data ?? att.value?.data ?? {}) : {})
      setLab(lb.status === 'fulfilled' ? (lb.value?.data?.data ?? lb.value?.data ?? {}) : {})
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchAll()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fromDate, toDate])

  // Keep the open tab in sync with ?tab= without reloading the page.
  useEffect(() => {
    const next = DASH_TABS.includes(urlTab) ? urlTab : 'overview'
    setActiveTab(next)
  }, [urlTab])

  const selectTab = (id) => {
    setActiveTab(id)
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (id === 'overview') next.delete('dash')
        else next.set('dash', id)
        return next
      },
      { replace: true },
    )
  }

  const tabs = [
    { id: 'overview', label: 'Overview', icon: BusinessReportIcon },
    { id: 'accounts', label: 'Accounts', icon: AccountingIcon, perm: 'accounts.view' },
    { id: 'attendance', label: 'Attendance', icon: CalendarCheck, perm: 'attendance.view' },
    { id: 'lab', label: 'Lab Reports', icon: ScienceIcon, perm: 'lab.view' },
    { id: 'settlements', label: 'Settlements', icon: BillIcon, perm: 'settlements.view' },
  ].filter((t) => !t.perm || can(t.perm))

  // Non-overview tabs show their own page content, so skip the overview loader.
  if (activeTab === 'overview' && loading && !data && !accounts) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <PageSpinner label="Loading dashboard metrics..." />
      </div>
    )
  }

  const cards = data?.cards || {}
  const recentSettlements = data?.recent_settlements || []
  const latest = recentSettlements[0] || null
  const acc = accounts || {}
  const att = attendance || {}
  const lb = lab || {}
  const todayCounts = att.today_counts || {}
  const totalEmployees = Number(att.total_employees ?? 0)
  const presentToday = Number(todayCounts.present ?? 0)
  const absentToday = Number(todayCounts.absent ?? 0)
  const halfDayToday = Number(todayCounts.half_day ?? 0)
  const leaveToday = Number(todayCounts.leave ?? 0)
  const presentPct = totalEmployees > 0 ? Math.round((presentToday / totalEmployees) * 100) : 0
  const attTrend = Array.isArray(att.trend) ? att.trend : []
  const maxTrend = Math.max(1, ...attTrend.map((d) => Number(d.present || 0)))
  const pendingDebits = Number(cards.pending_debit_notes ?? 0)
  const pendingLab = Number(lb.pending ?? 0)
  const unmarked = Math.max(0, totalEmployees - presentToday - absentToday - halfDayToday - leaveToday)

  const chartW = 520
  const chartH = 120
  const points = attTrend
    .map((d, i) => {
      const x = attTrend.length > 1 ? (i / (attTrend.length - 1)) * chartW : 0
      const y = chartH - (Number(d.present || 0) / maxTrend) * (chartH - 16) - 8
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')
  const areaPoints = points ? `0,${chartH} ${points} ${chartW},${chartH}` : ''

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-rose-400">Dashboard</p>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Operations overview</h1>
          <p className="text-xs text-slate-500">Settlement, accounts, attendance and Lab Reports at one place</p>
        </div>

        {activeTab === 'overview' && (
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-slate-200/80 bg-white p-1.5 shadow-2xs">
            <Calendar className="ml-1.5 h-4 w-4 text-rose-400" />
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="border-0 bg-transparent p-1 text-xs font-medium text-slate-700 focus:ring-0"
            />
            <span className="text-xs text-slate-400">to</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="border-0 bg-transparent p-1 text-xs font-medium text-slate-700 focus:ring-0"
            />
            <button
              onClick={fetchAll}
              className="rounded-xl bg-[#F2544B] px-3.5 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-[#D94137] transition-colors cursor-pointer"
            >
              Apply
            </button>
          </div>
          <Link
            to="/panel/settlements/new"
            className="flex items-center gap-1.5 rounded-2xl bg-[#F2544B] px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#D94137] transition-colors"
          >
            <Plus className="h-4 w-4" />
            New Settlement
          </Link>
        </div>
        )}
      </div>

      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
          {error}
        </div>
      )}

      {/* Dashboard tabs: switch content in place, no page reload */}
      <div className="flex flex-wrap items-center gap-2">
        {tabs.map((t) => {
          const Icon = t.icon
          const active = activeTab === t.id
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => selectTab(t.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs transition-colors ${
                active
                  ? 'bg-[#F2544B] font-bold text-white shadow-sm'
                  : 'border border-slate-200 bg-white font-semibold text-slate-600 hover:border-rose-200 hover:text-[#F2544B]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          )
        })}
      </div>

      {activeTab === 'accounts' && <Accounts />}
      {activeTab === 'attendance' && <Attendance />}
      {activeTab === 'lab' && <LabReports />}
      {activeTab === 'settlements' && <Settlements />}

      {activeTab === 'overview' && (
      <>
      {/* Row 1 */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        {/* Overall progress */}
        <div className={`${card} p-5 xl:col-span-2`}>
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.35fr_0.9fr]">
            <div>
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-slate-900">Overall progress</h2>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#F2544B]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#F2544B]" />
                  Live
                </span>
              </div>

              <div className="mt-3 flex items-end gap-2">
                <span className="text-4xl font-extrabold tracking-tight text-slate-900">{presentPct}%</span>
                <span className="mb-1.5 text-[11px] font-semibold text-slate-400">staff present today</span>
              </div>
              <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-rose-100">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#F2544B] to-[#FF8A73] transition-all"
                  style={{ width: `${Math.min(100, Math.max(0, presentPct))}%` }}
                />
              </div>

              {/* Mini stats */}
              <div className="mt-4 grid grid-cols-3 gap-2.5">
                <div className="rounded-2xl p-3 stat-solid red">
                  <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    <Wallet className="h-3.5 w-3.5 text-[#F2544B]" />
                    Net balance
                  </div>
                  <p className="mt-1.5 truncate text-sm font-extrabold text-slate-900">{formatMoney(acc.net_balance ?? 0)}</p>
                </div>
                <div className="rounded-2xl p-3 stat-solid deep">
                  <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    <CalendarCheck className="h-3.5 w-3.5 text-[#F2544B]" />
                    Present today
                  </div>
                  <p className="mt-1.5 text-sm font-extrabold text-slate-900">
                    {presentToday}
                    {totalEmployees > 0 ? <span className="text-xs font-semibold text-slate-400"> / {totalEmployees}</span> : null}
                  </p>
                </div>
                <div className="rounded-2xl p-3 stat-solid gold">
                  <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    <FlaskConical className="h-3.5 w-3.5 text-[#F2544B]" />
                    Lab reports
                  </div>
                  <p className="mt-1.5 text-sm font-extrabold text-slate-900">{Number(lb.total_reports ?? 0)}</p>
                </div>
              </div>

              {/* Attendance trend chart */}
              <div className="mt-4 rounded-2xl border border-slate-100 bg-white p-3">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-bold text-slate-500">Attendance trend (present, last 7 days)</p>
                  <TrendingUp className="h-3.5 w-3.5 text-[#F2544B]" />
                </div>
                {attTrend.length > 0 ? (
                  <>
                    <svg viewBox={`0 0 ${chartW} ${chartH}`} className="mt-2 h-24 w-full" preserveAspectRatio="none">
                      <defs>
                        <linearGradient id="attArea" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#F2544B" stopOpacity="0.35" />
                          <stop offset="100%" stopColor="#F2544B" stopOpacity="0.02" />
                        </linearGradient>
                      </defs>
                      <polygon points={areaPoints} fill="url(#attArea)" />
                      <polyline points={points} fill="none" stroke="#F2544B" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                      {attTrend.map((d, i) => {
                        const x = attTrend.length > 1 ? (i / (attTrend.length - 1)) * chartW : 0
                        const y = chartH - (Number(d.present || 0) / maxTrend) * (chartH - 16) - 8
                        return <circle key={i} cx={x} cy={y} r="4" fill="#fff" stroke="#F2544B" strokeWidth="2.5" />
                      })}
                    </svg>
                    <div className="mt-1 flex justify-between text-[9px] font-semibold text-slate-400">
                      {attTrend.map((d, i) => (
                        <span key={i}>{d.label}</span>
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="flex h-24 items-center justify-center text-xs text-slate-400">No attendance trend data yet.</div>
                )}
              </div>
            </div>

            {/* Alerts panel */}
            <div className="flex flex-col rounded-2xl border border-rose-100 bg-rose-50/60 p-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-slate-900">Alerts</h3>
                <Link to="/panel/settlements" className="text-[10px] font-bold text-[#F2544B] hover:underline">
                  View all
                </Link>
              </div>

              <div className="mt-3 space-y-2.5">
                <div className="rounded-xl border border-rose-100 bg-white p-3">
                  <div className="flex items-start gap-2">
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-rose-100 text-[#F2544B]">
                      <AlertCircle className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-slate-800">Pending debit notes</p>
                      <p className="mt-0.5 text-[11px] text-slate-500">{pendingDebits} debit note(s) need review.</p>
                    </div>
                  </div>
                </div>
                <div className="rounded-xl border border-rose-100 bg-white p-3">
                  <div className="flex items-start gap-2">
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-rose-100 text-[#F2544B]">
                      <Clock className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-slate-800">Attendance not marked</p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {unmarked > 0 ? `${unmarked} staff have no mark today.` : 'All staff marks are up to date.'}
                      </p>
                    </div>
                  </div>
                </div>
                <div className="rounded-xl border border-rose-100 bg-white p-3">
                  <div className="flex items-start gap-2">
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-rose-100 text-[#F2544B]">
                      <FlaskConical className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-slate-800">Lab reports pending</p>
                      <p className="mt-0.5 text-[11px] text-slate-500">{pendingLab} sample report(s) are pending.</p>
                    </div>
                  </div>
                </div>
              </div>

              <Link
                to="/panel/settlements"
                className="mt-3 flex items-center justify-center gap-1.5 rounded-xl bg-[#F2544B] px-3 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-[#D94137] transition-colors"
              >
                View details
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>

        {/* Attendance card */}
        <div className={`${card} flex flex-col p-5`}>
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">Today's attendance</h2>
              <p className="text-[11px] text-slate-500">Team capacity for today</p>
            </div>
            <Link to="/panel/attendance" className="inline-flex items-center gap-1 text-[11px] font-bold text-[#F2544B] hover:underline">
              Open <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-4 flex items-center justify-center">
            <div className="relative h-40 w-40">
              <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
                <circle cx="60" cy="60" r="48" fill="none" stroke="#FDE4E2" strokeWidth="12" />
                <circle
                  cx="60"
                  cy="60"
                  r="48"
                  fill="none"
                  stroke="#F2544B"
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={`${(presentPct / 100) * 301.6} 301.6`}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-extrabold text-slate-900">{presentPct}%</span>
                <span className="text-[10px] font-semibold text-slate-400">present</span>
              </div>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2 text-[11px]">
            <div className="flex items-center justify-between rounded-xl bg-rose-50 px-3 py-2">
              <span className="font-semibold text-slate-500">Present</span>
              <span className="font-extrabold text-[#F2544B]">{presentToday}</span>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2">
              <span className="font-semibold text-slate-500">Absent</span>
              <span className="font-extrabold text-slate-800">{absentToday}</span>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2">
              <span className="font-semibold text-slate-500">Half day</span>
              <span className="font-extrabold text-slate-800">{halfDayToday}</span>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2">
              <span className="font-semibold text-slate-500">Leave</span>
              <span className="font-extrabold text-slate-800">{leaveToday}</span>
            </div>
          </div>

          <div className="mt-4 border-t border-slate-100 pt-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-500">Receipts this month</span>
              <span className="font-extrabold text-slate-900">{formatMoney(acc.month_receipts ?? 0)}</span>
            </div>
            <div className="mt-1.5 flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-500">Payments this month</span>
              <span className="font-extrabold text-slate-900">{formatMoney(acc.month_payments ?? 0)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Row 2 */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        {/* Latest settlement */}
        <div className={`${card} p-5 xl:col-span-2`}>
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">Latest settlement</h2>
              <p className="text-[11px] text-slate-500">Most recent agro consignment bill</p>
            </div>
            <Link to="/panel/settlements" className="inline-flex items-center gap-1 text-[11px] font-bold text-[#F2544B] hover:underline">
              More info <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {latest ? (
            <>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#F2544B] to-[#D94137] text-sm font-extrabold text-white">
                  {(latest.vendor?.vendor_name || 'V').slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-extrabold text-slate-900">{latest.vendor?.vendor_name || 'Vendor'}</p>
                  <p className="text-[11px] text-slate-500">
                    {latest.settlement_number} · {formatDate(latest.settlement_date)}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-extrabold text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Processed
                </span>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <div className="rounded-2xl p-3 stat-solid maroon">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Weight</p>
                  <p className="mt-1 text-sm font-extrabold text-slate-900">{Number(latest.final_weight_mt || 0).toFixed(3)} MT</p>
                </div>
                <div className="rounded-2xl p-3 stat-solid red">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Oil content</p>
                  <p className="mt-1 text-sm font-extrabold text-[#F2544B]">{Number(latest.oil_content || 0).toFixed(2)}%</p>
                </div>
                <div className="rounded-2xl p-3 stat-solid deep">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Bran value</p>
                  <p className="mt-1 truncate text-sm font-extrabold text-slate-900">{formatMoney(latest.bran_value ?? 0)}</p>
                </div>
                <div className="rounded-2xl p-3 stat-solid gold">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Net payable</p>
                  <p className="mt-1 truncate text-sm font-extrabold text-[#F2544B]">{formatMoney(latest.net_payable ?? 0)}</p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <div className="flex items-center gap-4 text-[11px] text-slate-500">
                  <span className="inline-flex items-center gap-1.5">
                    <Scale className="h-3.5 w-3.5 text-[#F2544B]" />
                    {Number(cards.total_settlements ?? 0)} total bills
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Package className="h-3.5 w-3.5 text-[#F2544B]" />
                    {Number(cards.total_vendors ?? 0)} vendors
                  </span>
                </div>
                <Link
                  to="/panel/settlements"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#F2544B] px-3.5 py-2 text-[11px] font-extrabold text-white shadow-sm hover:bg-[#D94137] transition-colors"
                >
                  View all settlements
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </>
          ) : (
            <div className="mt-6 flex flex-col items-center justify-center rounded-2xl border border-dashed border-rose-200 bg-rose-50/40 py-8 text-center">
              <FileText className="h-6 w-6 text-rose-300" />
              <p className="mt-2 text-xs font-semibold text-slate-500">No settlement records yet.</p>
            </div>
          )}
        </div>

        {/* Lab reports */}
        <div className={`${card} flex flex-col p-5`}>
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">Lab Reports</h2>
              <p className="text-[11px] text-slate-500">Sample testing summary</p>
            </div>
            <Link to="/panel/lab-reports" className="inline-flex items-center gap-1 text-[11px] font-bold text-[#F2544B] hover:underline">
              Open <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-4 flex items-end gap-2">
            <span className="text-4xl font-extrabold tracking-tight text-slate-900">{Number(lb.total_reports ?? 0)}</span>
            <span className="mb-1.5 text-[11px] font-semibold text-slate-400">total reports</span>
          </div>

          <div className="mt-4 space-y-2 text-xs">
            <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2">
              <span className="font-semibold text-slate-500">Pending</span>
              <span className="font-extrabold text-[#F2544B]">{Number(lb.pending ?? 0)}</span>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2">
              <span className="font-semibold text-slate-500">Completed</span>
              <span className="font-extrabold text-slate-800">{Number(lb.completed ?? 0)}</span>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2">
              <span className="font-semibold text-slate-500">Delivered</span>
              <span className="font-extrabold text-slate-800">{Number(lb.delivered ?? 0)}</span>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2">
              <span className="font-semibold text-slate-500">Today</span>
              <span className="font-extrabold text-slate-800">{Number(lb.today_reports ?? 0)}</span>
            </div>
          </div>

          <Link
            to="/panel/lab-reports"
            className="mt-4 flex items-center justify-center gap-1.5 rounded-xl bg-[#F2544B] px-3 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-[#D94137] transition-colors"
          >
            Open Lab Reports
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
      </>
      )}
    </div>
  )
}
