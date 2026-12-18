import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Wallet,
  Plus,
  Search,
  Trash2,
  Pencil,
  ArrowDownLeft,
  ArrowUpRight,
  Landmark,
  Banknote,
  RefreshCw,
  LayoutDashboard,
  BookOpen,
  ReceiptText,
  BarChart3,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import api, { apiErrorMessage } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import Modal from '../../components/Modal'
import { FormField, Input, Select, Textarea } from '../../components/FormField'
import { PageSpinner } from '../../components/Spinner'
import { EmptyVector } from '../../components/Illustrations'

const TYPE_META = {
  cash: { label: 'Cash', chip: 'bg-rose-50 text-rose-700 border-rose-200' },
  bank: { label: 'Bank', chip: 'bg-sky-50 text-sky-700 border-sky-200' },
  income: { label: 'Income', chip: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  expense: { label: 'Expense', chip: 'bg-rose-50 text-rose-700 border-rose-200' },
  party: { label: 'Party', chip: 'bg-violet-50 text-violet-700 border-violet-200' },
}

const money = (n) => `₹${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`
const money2 = (n) => `₹${Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const todayStr = () => new Date().toISOString().slice(0, 10)

const TABS = [
  { key: 'overview', label: 'Overview', icon: LayoutDashboard },
  { key: 'accounts', label: 'Accounts', icon: BookOpen },
  { key: 'transactions', label: 'Transactions', icon: ReceiptText },
  { key: 'reports', label: 'Reports', icon: BarChart3 },
]

const card = 'rounded-2xl border border-slate-200/70 bg-white shadow-sm shadow-slate-200/40'

function EmptyState({ text }) {
  return (
    <div className="flex flex-col items-center justify-center py-10 text-center">
      <EmptyVector className="h-14 w-14" />
      <p className="mt-2 text-xs font-bold text-slate-400">{text}</p>
    </div>
  )
}

export default function Accounts() {
  const { can } = useAuth()
  const toast = useToast()
  const canCreate = can('accounts.create')
  const canEdit = can('accounts.edit')
  const canDelete = can('accounts.delete')

  const [tab, setTab] = useState('overview')
  const [summary, setSummary] = useState(null)
  const [accounts, setAccounts] = useState([])
  const [txns, setTxns] = useState({ data: [], current_page: 1, last_page: 1, total: 0 })
  const [loading, setLoading] = useState(true)
  const [txnLoading, setTxnLoading] = useState(false)

  const [typeFilter, setTypeFilter] = useState('all')
  const [accountSearch, setAccountSearch] = useState('')
  const [filterAccount, setFilterAccount] = useState('')
  const [filterType, setFilterType] = useState('all')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [reportTab, setReportTab] = useState('summary')

  const [accountModal, setAccountModal] = useState({ open: false, editing: null })
  const [accountForm, setAccountForm] = useState({ name: '', code: '', type: 'cash', opening_balance: 0, status: 'active' })
  const [saving, setSaving] = useState(false)
  const [txnModal, setTxnModal] = useState(false)
  const [txnForm, setTxnForm] = useState({
    account_id: '',
    txn_date: todayStr(),
    txn_type: 'credit',
    category: '',
    reference_no: '',
    payment_mode: 'cash',
    description: '',
    amount: '',
  })

  const loadAll = useCallback(async () => {
    try {
      const [s, a] = await Promise.all([api.get('/accounts/summary'), api.get('/accounts', { params: { status: 'all' } })])
      setSummary(s.data.data)
      setAccounts(a.data.data || [])
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Failed to load accounts'))
    } finally {
      setLoading(false)
    }
  }, [toast])

  const loadTxns = useCallback(async () => {
    setTxnLoading(true)
    try {
      const res = await api.get('/account-transactions', {
        params: {
          page,
          account_id: filterAccount || undefined,
          txn_type: filterType,
          from_date: fromDate || undefined,
          to_date: toDate || undefined,
          search: search || undefined,
        },
      })
      setTxns(res.data.data)
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Failed to load transactions'))
    } finally {
      setTxnLoading(false)
    }
  }, [page, filterAccount, filterType, fromDate, toDate, search, toast])

  useEffect(() => {
    loadAll()
  }, [loadAll])

  useEffect(() => {
    if (tab !== 'transactions') return undefined
    const t = setTimeout(loadTxns, 250)
    return () => clearTimeout(t)
  }, [tab, loadTxns])

  const activeAccounts = useMemo(() => accounts.filter((a) => a.status === 'active'), [accounts])

  const filteredAccounts = useMemo(() => {
    let list = accounts
    if (typeFilter !== 'all') list = list.filter((a) => a.type === typeFilter)
    if (accountSearch.trim()) {
      const q = accountSearch.trim().toLowerCase()
      list = list.filter((a) => (a.name || '').toLowerCase().includes(q) || (a.code || '').toLowerCase().includes(q))
    }
    return list
  }, [accounts, typeFilter, accountSearch])

  // ---------- Actions ----------
  const openAccountModal = (acc = null, presetType = null) => {
    setAccountForm(
      acc
        ? { name: acc.name, code: acc.code || '', type: acc.type, opening_balance: Number(acc.opening_balance) || 0, status: acc.status || 'active' }
        : { name: '', code: '', type: presetType || 'cash', opening_balance: 0, status: 'active' }
    )
    setAccountModal({ open: true, editing: acc })
  }

  const saveAccount = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      if (accountModal.editing) {
        await api.put(`/accounts/${accountModal.editing.id}`, accountForm)
        toast.success('Account updated')
      } else {
        await api.post('/accounts', accountForm)
        toast.success('Account created')
      }
      setAccountModal({ open: false, editing: null })
      loadAll()
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not save account'))
    } finally {
      setSaving(false)
    }
  }

  const deleteAccount = async (acc) => {
    if (!window.confirm(`Delete account "${acc.name}" and all its transactions?`)) return
    try {
      await api.delete(`/accounts/${acc.id}`)
      toast.success('Account deleted')
      loadAll()
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not delete account'))
    }
  }

  const openTxnModal = (type = null) => {
    setTxnForm((f) => ({ ...f, txn_type: type || f.txn_type, account_id: f.account_id || activeAccounts[0]?.id || '' }))
    setTxnModal(true)
  }

  const saveTxn = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await api.post('/account-transactions', txnForm)
      toast.success('Transaction saved')
      setTxnModal(false)
      setTxnForm({ ...txnForm, amount: '', category: '', reference_no: '', description: '' })
      loadAll()
      setPage(1)
      if (tab === 'transactions') loadTxns()
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not save transaction'))
    } finally {
      setSaving(false)
    }
  }

  const deleteTxn = async (txn) => {
    if (!window.confirm('Delete this transaction?')) return
    try {
      await api.delete(`/account-transactions/${txn.id}`)
      toast.success('Transaction deleted')
      loadAll()
      loadTxns()
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not delete transaction'))
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <PageSpinner label="Loading accounts..." />
      </div>
    )
  }

  const s = summary || {}
  const trend = s.trend || []
  const maxTrend = Math.max(1, ...trend.map((t) => Math.max(Number(t.credit || 0), Number(t.debit || 0))))
  const monthNet = Number(s.month_receipts || 0) - Number(s.month_payments || 0)

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#F2544B] to-[#D94137] text-white shadow-md shadow-rose-200">
            <Wallet className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">Accounts</h1>
            <p className="text-xs text-slate-500">Cash, bank and transaction management</p>
          </div>
        </div>
        {canCreate && (
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => openAccountModal()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3.5 py-2 text-xs font-bold text-[#F2544B] hover:bg-rose-50"
            >
              <Plus className="h-4 w-4" /> Add Account
            </button>
            <button
              onClick={() => openTxnModal()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#F2544B] px-3.5 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-[#D94137]"
            >
              <Plus className="h-4 w-4" /> New Entry
            </button>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="inline-flex w-full max-w-xl rounded-2xl border border-slate-200/70 bg-white p-1 shadow-sm">
        {TABS.map((t) => {
          const Icon = t.icon
          const active = tab === t.key
          return (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
                active ? 'bg-[#F2544B] text-white shadow-sm shadow-rose-200' : 'text-slate-500 hover:text-[#F2544B]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          )
        })}
      </div>

      {/* ---------------- OVERVIEW ---------------- */}
      {tab === 'overview' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            <div className={`${card} stat-solid red p-4`}>
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Receipts</span>
                <ArrowDownLeft className="h-4 w-4 text-emerald-500" />
              </div>
              <p className="mt-2 text-xl font-extrabold text-slate-900">{money(s.total_receipts)}</p>
              <p className="text-[11px] font-semibold text-emerald-600">This month {money(s.month_receipts)}</p>
            </div>
            <div className={`${card} stat-solid deep p-4`}>
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Payments</span>
                <ArrowUpRight className="h-4 w-4 text-[#F2544B]" />
              </div>
              <p className="mt-2 text-xl font-extrabold text-slate-900">{money(s.total_payments)}</p>
              <p className="text-[11px] font-semibold text-rose-600">This month {money(s.month_payments)}</p>
            </div>
            <div className={`${card} stat-solid gold p-4`}>
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Cash in Hand</span>
                <Banknote className="h-4 w-4 text-[#F2544B]" />
              </div>
              <p className="mt-2 text-xl font-extrabold text-slate-900">{money(s.cash_balance)}</p>
              <p className="text-[11px] font-semibold text-slate-400">{s.accounts_count || 0} active accounts</p>
            </div>
            <div className={`${card} stat-solid maroon p-4`}>
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Bank Balance</span>
                <Landmark className="h-4 w-4 text-sky-500" />
              </div>
              <p className="mt-2 text-xl font-extrabold text-slate-900">{money(s.bank_balance)}</p>
              <p className="text-[11px] font-semibold text-slate-400">Net {money(s.net_balance)}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
            <div className={`${card} p-5 lg:col-span-3`}>
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-slate-900">Cash Flow · Last 6 Months</h2>
                <div className="flex items-center gap-3 text-[10px] font-bold text-slate-500">
                  <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-emerald-500" /> In</span>
                  <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-[#F2544B]" /> Out</span>
                </div>
              </div>
              <div className="mt-5 flex h-40 items-end justify-between gap-4">
                {trend.map((t, i) => (
                  <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                    <div className="flex h-full w-full items-end justify-center gap-1.5">
                      <div
                        className="w-1/3 max-w-[16px] rounded-t-md bg-emerald-400"
                        style={{ height: `${Math.max(4, (Number(t.credit || 0) / maxTrend) * 100)}%` }}
                        title={`In ${money(t.credit)}`}
                      />
                      <div
                        className="w-1/3 max-w-[16px] rounded-t-md bg-[#F2544B]"
                        style={{ height: `${Math.max(4, (Number(t.debit || 0) / maxTrend) * 100)}%` }}
                        title={`Out ${money(t.debit)}`}
                      />
                    </div>
                    <span className="text-[10px] font-bold text-slate-400">{t.label}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className={`${card} p-5 lg:col-span-2`}>
              <h2 className="text-sm font-extrabold text-slate-900">This Month</h2>
              <div className="mt-4 space-y-2.5">
                <div className="flex items-center justify-between rounded-xl bg-emerald-50/70 px-3 py-2.5 text-xs">
                  <span className="font-bold text-emerald-800">Receipts</span>
                  <span className="font-extrabold text-emerald-700">{money(s.month_receipts)}</span>
                </div>
                <div className="flex items-center justify-between rounded-xl bg-rose-50/70 px-3 py-2.5 text-xs">
                  <span className="font-bold text-rose-800">Payments</span>
                  <span className="font-extrabold text-rose-700">{money(s.month_payments)}</span>
                </div>
                <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2.5 text-xs">
                  <span className="font-bold text-slate-600">Net</span>
                  <span className={`font-extrabold ${monthNet >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                    {monthNet >= 0 ? '+' : '−'} {money(Math.abs(monthNet))}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className={card}>
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h2 className="text-sm font-extrabold text-slate-900">Recent Entries</h2>
              <button
                onClick={() => setTab('transactions')}
                className="cursor-pointer text-[11px] font-extrabold text-[#F2544B] hover:underline"
              >
                View all →
              </button>
            </div>
            {(s.recent_transactions || []).length === 0 ? (
              <EmptyState text="No transactions yet." />
            ) : (
              <div className="divide-y divide-slate-50">
                {(s.recent_transactions || []).map((t) => (
                  <div key={t.id} className="flex items-center justify-between px-5 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-extrabold text-slate-800">{t.category || t.description || 'Entry'}</p>
                      <p className="text-[10px] font-semibold text-slate-400">
                        {t.txn_date?.slice?.(0, 10)} · {t.account?.name || '—'}
                      </p>
                    </div>
                    <span className={`shrink-0 text-xs font-extrabold ${t.txn_type === 'credit' ? 'text-emerald-600' : 'text-rose-600'}`}>
                      {t.txn_type === 'credit' ? '+' : '−'} {money(t.amount)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ---------------- ACCOUNTS ---------------- */}
      {tab === 'accounts' && (
        <div className={card}>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4">
            <div className="flex flex-wrap gap-1.5">
              {['all', 'cash', 'bank', 'income', 'expense', 'party'].map((t) => (
                <button
                  key={t}
                  onClick={() => setTypeFilter(t)}
                  className={`cursor-pointer rounded-full px-3 py-1.5 text-[11px] font-bold capitalize transition ${
                    typeFilter === t ? 'bg-[#F2544B] text-white' : 'bg-slate-100 text-slate-600 hover:bg-rose-50 hover:text-[#F2544B]'
                  }`}
                >
                  {t === 'all' ? 'All' : TYPE_META[t]?.label}
                </button>
              ))}
            </div>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                value={accountSearch}
                onChange={(e) => setAccountSearch(e.target.value)}
                placeholder="Search account..."
                className="w-48 rounded-xl border border-slate-200 bg-white py-2 pl-8 pr-3 text-xs font-semibold text-slate-700 outline-none focus:border-[#F2544B]"
              />
            </div>
          </div>

          {filteredAccounts.length === 0 ? (
            <EmptyState text="No accounts found." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/60 text-[10px] uppercase tracking-wider text-slate-400">
                    <th className="px-4 py-3 font-extrabold">Code</th>
                    <th className="px-4 py-3 font-extrabold">Account</th>
                    <th className="px-4 py-3 font-extrabold">Type</th>
                    <th className="px-4 py-3 text-right font-extrabold">Opening</th>
                    <th className="px-4 py-3 text-right font-extrabold">Balance</th>
                    <th className="px-4 py-3 text-right font-extrabold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {filteredAccounts.map((acc) => {
                    const meta = TYPE_META[acc.type] || TYPE_META.cash
                    return (
                      <tr key={acc.id} className="hover:bg-rose-50/30">
                        <td className="px-4 py-3 font-mono font-bold text-[#F2544B]">{acc.code || '—'}</td>
                        <td className="px-4 py-3">
                          <p className="font-extrabold text-slate-800">{acc.name}</p>
                          {acc.status !== 'active' && <p className="text-[10px] font-semibold text-slate-400">Inactive</p>}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`rounded-full border px-2 py-0.5 text-[10px] font-extrabold uppercase ${meta.chip}`}>{meta.label}</span>
                        </td>
                        <td className="px-4 py-3 text-right font-semibold text-slate-500">{money2(acc.opening_balance)}</td>
                        <td className="px-4 py-3 text-right font-extrabold text-slate-900">{money2(acc.balance)}</td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              onClick={() => {
                                setFilterAccount(String(acc.id))
                                setFilterType('all')
                                setPage(1)
                                setTab('transactions')
                              }}
                              title="View transactions"
                              className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-[#F2544B]"
                            >
                              <BookOpen className="h-3.5 w-3.5" />
                            </button>
                            {canEdit && (
                              <button
                                onClick={() => openAccountModal(acc)}
                                title="Edit"
                                className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                            )}
                            {canDelete && (
                              <button
                                onClick={() => deleteAccount(acc)}
                                title="Delete"
                                className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ---------------- TRANSACTIONS ---------------- */}
      {tab === 'transactions' && (
        <div className={card}>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4">
            <div className="inline-flex rounded-xl bg-slate-100 p-1">
              {[
                { key: 'all', label: 'All' },
                { key: 'credit', label: 'Receipts' },
                { key: 'debit', label: 'Payments' },
              ].map((f) => (
                <button
                  key={f.key}
                  onClick={() => {
                    setFilterType(f.key)
                    setPage(1)
                  }}
                  className={`cursor-pointer rounded-lg px-3 py-1.5 text-[11px] font-bold transition ${
                    filterType === f.key ? 'bg-white text-[#F2544B] shadow-sm' : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value)
                    setPage(1)
                  }}
                  placeholder="Search..."
                  className="w-40 rounded-xl border border-slate-200 bg-white py-2 pl-8 pr-3 text-xs font-semibold text-slate-700 outline-none focus:border-[#F2544B]"
                />
              </div>
              <select
                value={filterAccount}
                onChange={(e) => {
                  setFilterAccount(e.target.value)
                  setPage(1)
                }}
                className="rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 outline-none focus:border-[#F2544B]"
              >
                <option value="">All accounts</option>
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>{a.name}</option>
                ))}
              </select>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => { setFromDate(e.target.value); setPage(1) }}
                className="rounded-xl border border-slate-200 bg-white px-2 py-2 text-xs font-semibold text-slate-600 outline-none focus:border-[#F2544B]"
                title="From date"
              />
              <input
                type="date"
                value={toDate}
                onChange={(e) => { setToDate(e.target.value); setPage(1) }}
                className="rounded-xl border border-slate-200 bg-white px-2 py-2 text-xs font-semibold text-slate-600 outline-none focus:border-[#F2544B]"
                title="To date"
              />
              <button
                onClick={loadTxns}
                title="Refresh"
                className="cursor-pointer rounded-xl border border-slate-200 p-2 text-slate-500 hover:bg-rose-50 hover:text-[#F2544B]"
              >
                <RefreshCw className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {txnLoading && txns.data.length === 0 ? (
            <div className="p-8 text-center text-xs font-semibold text-slate-400">Loading transactions...</div>
          ) : txns.data.length === 0 ? (
            <EmptyState text="No transactions found." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/60 text-[10px] uppercase tracking-wider text-slate-400">
                    <th className="px-4 py-3 font-extrabold">Date</th>
                    <th className="px-4 py-3 font-extrabold">Account</th>
                    <th className="px-4 py-3 font-extrabold">Category</th>
                    <th className="px-4 py-3 font-extrabold">Description</th>
                    <th className="px-4 py-3 font-extrabold">Mode</th>
                    <th className="px-4 py-3 text-right font-extrabold">Debit</th>
                    <th className="px-4 py-3 text-right font-extrabold">Credit</th>
                    {canDelete && <th className="px-4 py-3 text-right font-extrabold" />}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {txns.data.map((t) => (
                    <tr key={t.id} className="hover:bg-rose-50/30">
                      <td className="whitespace-nowrap px-4 py-3 font-semibold text-slate-600">{t.txn_date?.slice?.(0, 10) || t.txn_date}</td>
                      <td className="px-4 py-3 font-extrabold text-slate-800">{t.account?.name || '—'}</td>
                      <td className="px-4 py-3">
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">{t.category || 'General'}</span>
                      </td>
                      <td className="max-w-[200px] truncate px-4 py-3 text-slate-500">
                        {t.description || '—'}
                        {t.reference_no && <span className="ml-1 font-mono text-[10px] text-slate-400">({t.reference_no})</span>}
                      </td>
                      <td className="px-4 py-3 uppercase text-slate-500">{t.payment_mode || 'cash'}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-extrabold text-rose-600">
                        {t.txn_type === 'debit' ? money2(t.amount) : '—'}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-extrabold text-emerald-600">
                        {t.txn_type === 'credit' ? money2(t.amount) : '—'}
                      </td>
                      {canDelete && (
                        <td className="px-4 py-3 text-right">
                          <button
                            onClick={() => deleteTxn(t)}
                            title="Delete"
                            className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {txns.last_page > 1 && (
            <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3">
              <p className="text-[11px] font-semibold text-slate-400">
                Page {txns.current_page} of {txns.last_page} · {txns.total} entries
              </p>
              <div className="flex gap-1">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="cursor-pointer rounded-lg border border-slate-200 p-1.5 text-slate-500 disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  disabled={page >= txns.last_page}
                  onClick={() => setPage((p) => p + 1)}
                  className="cursor-pointer rounded-lg border border-slate-200 p-1.5 text-slate-500 disabled:opacity-40"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ---------------- REPORTS ---------------- */}
      {tab === 'reports' && (
        <div className="space-y-4">
          <div className="inline-flex rounded-xl border border-slate-200/70 bg-white p-1 shadow-sm">
            {[
              { key: 'summary', label: 'Summary' },
              { key: 'monthly', label: 'Monthly Movement' },
            ].map((r) => (
              <button
                key={r.key}
                onClick={() => setReportTab(r.key)}
                className={`cursor-pointer rounded-lg px-3.5 py-1.5 text-[11px] font-bold transition ${
                  reportTab === r.key ? 'bg-[#F2544B] text-white' : 'text-slate-500 hover:text-[#F2544B]'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>

          {reportTab === 'summary' && (
            <>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-2xl p-4 stat-solid red">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700">Total Receipts</p>
                  <p className="mt-1.5 text-xl font-extrabold text-slate-900">{money2(s.total_receipts)}</p>
                </div>
                <div className="rounded-2xl p-4 stat-solid deep">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-rose-700">Total Payments</p>
                  <p className="mt-1.5 text-xl font-extrabold text-slate-900">{money2(s.total_payments)}</p>
                </div>
                <div className="rounded-2xl p-4 stat-solid gold">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Closing Balance</p>
                  <p className="mt-1.5 text-xl font-extrabold text-[#F2544B]">{money2(s.net_balance)}</p>
                </div>
              </div>
              <div className={card}>
                <div className="border-b border-slate-100 px-5 py-3.5">
                  <h2 className="text-sm font-extrabold text-slate-900">Balance by Account</h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[620px] text-left text-xs">
                    <thead>
                      <tr className="bg-slate-50/60 text-[10px] uppercase tracking-wider text-slate-400">
                        <th className="px-5 py-3 font-extrabold">Account</th>
                        <th className="px-5 py-3 font-extrabold">Type</th>
                        <th className="px-5 py-3 text-right font-extrabold">Opening</th>
                        <th className="px-5 py-3 text-right font-extrabold">Balance</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {accounts.map((acc) => (
                        <tr key={acc.id} className="hover:bg-rose-50/30">
                          <td className="px-5 py-3 font-extrabold text-slate-800">
                            {acc.name} <span className="font-mono text-[10px] font-semibold text-slate-400">{acc.code}</span>
                          </td>
                          <td className="px-5 py-3 capitalize text-slate-500">{acc.type}</td>
                          <td className="px-5 py-3 text-right font-semibold text-slate-500">{money2(acc.opening_balance)}</td>
                          <td className="px-5 py-3 text-right font-extrabold text-slate-900">{money2(acc.balance)}</td>
                        </tr>
                      ))}
                      {accounts.length === 0 && (
                        <tr><td colSpan={4} className="px-5 py-8 text-center text-slate-400">No accounts yet.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {reportTab === 'monthly' && (
            <div className={card}>
              <div className="border-b border-slate-100 px-5 py-3.5">
                <h2 className="text-sm font-extrabold text-slate-900">Monthly Movement</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[520px] text-left text-xs">
                  <thead>
                    <tr className="bg-slate-50/60 text-[10px] uppercase tracking-wider text-slate-400">
                      <th className="px-5 py-3 font-extrabold">Month</th>
                      <th className="px-5 py-3 text-right font-extrabold">Receipts</th>
                      <th className="px-5 py-3 text-right font-extrabold">Payments</th>
                      <th className="px-5 py-3 text-right font-extrabold">Net</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {trend.map((t, i) => {
                      const net = Number(t.credit || 0) - Number(t.debit || 0)
                      return (
                        <tr key={i} className="hover:bg-rose-50/30">
                          <td className="px-5 py-3 font-extrabold text-slate-800">{t.label}</td>
                          <td className="px-5 py-3 text-right font-extrabold text-emerald-600">{money2(t.credit)}</td>
                          <td className="px-5 py-3 text-right font-extrabold text-rose-600">{money2(t.debit)}</td>
                          <td className={`px-5 py-3 text-right font-extrabold ${net >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                            {net >= 0 ? '+' : '−'} {money(Math.abs(net))}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Account modal */}
      <Modal
        open={accountModal.open}
        onClose={() => setAccountModal({ open: false, editing: null })}
        title={accountModal.editing ? 'Edit Account' : 'Add Account'}
        size="sm"
      >
        <form onSubmit={saveAccount} className="space-y-4">
          <FormField label="Account Name" required>
            <Input required value={accountForm.name} onChange={(e) => setAccountForm({ ...accountForm, name: e.target.value })} placeholder="e.g. Cash in Hand" />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Type" required>
              <Select value={accountForm.type} onChange={(e) => setAccountForm({ ...accountForm, type: e.target.value })}>
                <option value="cash">Cash</option>
                <option value="bank">Bank</option>
                <option value="income">Income</option>
                <option value="expense">Expense</option>
                <option value="party">Party</option>
              </Select>
            </FormField>
            <FormField label="Code">
              <Input value={accountForm.code} onChange={(e) => setAccountForm({ ...accountForm, code: e.target.value })} placeholder="Auto if empty" />
            </FormField>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Opening Balance">
              <Input type="number" step="0.01" value={accountForm.opening_balance} onChange={(e) => setAccountForm({ ...accountForm, opening_balance: e.target.value })} />
            </FormField>
            <FormField label="Status">
              <Select value={accountForm.status} onChange={(e) => setAccountForm({ ...accountForm, status: e.target.value })}>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </Select>
            </FormField>
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setAccountModal({ open: false, editing: null })}
              className="cursor-pointer rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="cursor-pointer rounded-xl bg-[#F2544B] px-4 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-[#D94137] disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Account'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Transaction modal */}
      <Modal open={txnModal} onClose={() => setTxnModal(false)} title="New Entry" size="md">
        <form onSubmit={saveTxn} className="space-y-4">
          <div className="grid grid-cols-2 gap-2 rounded-2xl bg-rose-50/50 p-3">
            <button
              type="button"
              onClick={() => setTxnForm({ ...txnForm, txn_type: 'credit' })}
              className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-extrabold transition ${
                txnForm.txn_type === 'credit' ? 'border-emerald-300 bg-emerald-50 text-emerald-700' : 'border-slate-200 bg-white text-slate-500'
              }`}
            >
              <ArrowDownLeft className="h-4 w-4" /> Receipt
            </button>
            <button
              type="button"
              onClick={() => setTxnForm({ ...txnForm, txn_type: 'debit' })}
              className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-extrabold transition ${
                txnForm.txn_type === 'debit' ? 'border-rose-300 bg-rose-50 text-rose-700' : 'border-slate-200 bg-white text-slate-500'
              }`}
            >
              <ArrowUpRight className="h-4 w-4" /> Payment
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Account" required>
              <Select required value={txnForm.account_id} onChange={(e) => setTxnForm({ ...txnForm, account_id: e.target.value })}>
                <option value="">Select account</option>
                {activeAccounts.map((a) => (
                  <option key={a.id} value={a.id}>{a.name}</option>
                ))}
              </Select>
            </FormField>
            <FormField label="Date" required>
              <Input type="date" required value={txnForm.txn_date} onChange={(e) => setTxnForm({ ...txnForm, txn_date: e.target.value })} />
            </FormField>
            <FormField label="Amount" required>
              <Input type="number" step="0.01" min="0.01" required value={txnForm.amount} onChange={(e) => setTxnForm({ ...txnForm, amount: e.target.value })} placeholder="0.00" />
            </FormField>
            <FormField label="Payment Mode">
              <Select value={txnForm.payment_mode} onChange={(e) => setTxnForm({ ...txnForm, payment_mode: e.target.value })}>
                <option value="cash">Cash</option>
                <option value="bank">Bank Transfer</option>
                <option value="upi">UPI</option>
                <option value="cheque">Cheque</option>
              </Select>
            </FormField>
            <FormField label="Category">
              <Input value={txnForm.category} onChange={(e) => setTxnForm({ ...txnForm, category: e.target.value })} placeholder="Sales, Salary, Rent..." list="acc-categories" />
              <datalist id="acc-categories">
                {['Sales', 'Lab Charges', 'Purchase', 'Salary', 'Rent', 'Transport', 'Electricity', 'Commission', 'Misc'].map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </FormField>
            <FormField label="Reference No">
              <Input value={txnForm.reference_no} onChange={(e) => setTxnForm({ ...txnForm, reference_no: e.target.value })} placeholder="Bill / Voucher no" />
            </FormField>
          </div>
          <FormField label="Description">
            <Textarea rows={2} value={txnForm.description} onChange={(e) => setTxnForm({ ...txnForm, description: e.target.value })} placeholder="Notes about this transaction" />
          </FormField>
          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setTxnModal(false)}
              className="cursor-pointer rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="cursor-pointer rounded-xl bg-[#F2544B] px-4 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-[#D94137] disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Entry'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
