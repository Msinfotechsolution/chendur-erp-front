import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Plus, Pencil, Trash2, Search, RefreshCw, Printer, RotateCcw, X, Users, FlaskConical,
  MessageSquare, Receipt, FileText, Settings, Globe, IndianRupee,
} from 'lucide-react'
import api, { apiErrorMessage } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import Modal from '../../components/Modal'
import { FormField, Input, Select, Textarea } from '../../components/FormField'

const money = (v) => `₹${Number(v || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const todayStr = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
const btnPrimary = 'inline-flex items-center gap-1.5 rounded-xl bg-[#F2544B] px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-rose-300/40 transition hover:bg-[#D94137] disabled:opacity-50'
const btnGhost = 'inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3 py-2 text-xs font-bold text-[#F2544B] transition hover:bg-rose-50'
const inputSm = 'rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 outline-none focus:border-[#F2544B] focus:ring-2 focus:ring-[#F2544B]/20'

function Card({ title, subtitle, icon: Icon, actions, children }) {
  return (
    <div className="rounded-3xl border border-slate-200/70 bg-white p-5 shadow-sm shadow-slate-200/40">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {Icon && (
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-rose-50 text-[#F2544B]">
              <Icon className="h-5 w-5" />
            </span>
          )}
          <div>
            <h2 className="text-sm font-black uppercase tracking-wider text-slate-600">{title}</h2>
            {subtitle && <p className="text-[11px] font-semibold text-slate-400">{subtitle}</p>}
          </div>
        </div>
        {actions}
      </div>
      {children}
    </div>
  )
}

function TableShell({ headers, children, empty, colSpan }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-400">
            <tr>{headers.map((h) => <th key={h} className="whitespace-nowrap px-4 py-3 font-black">{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {empty ? (
              <tr>
                <td colSpan={colSpan || headers.length} className="px-4 py-10 text-center font-semibold text-slate-400">{empty}</td>
              </tr>
            ) : children}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function useList(url, params = '') {
  const toast = useToast()
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState('')
  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.get(`${url}${params ? `?${params}` : ''}`)
      setRows(Array.isArray(res.data.data) ? res.data.data : [])
    } catch (e) {
      setErr(apiErrorMessage(e, 'Could not load data'))
      toast.error(apiErrorMessage(e, 'Could not load data'))
    } finally {
      setLoading(false)
    }
  }, [url, params, toast])
  useEffect(() => { load() }, [load])
  return { rows, setRows, loading, err, load }
}

// ---------- Customers ----------
export function CustomersTab() {
  const { can } = useAuth()
  const toast = useToast()
  const [search, setSearch] = useState('')
  const [q, setQ] = useState('')
  const { rows, loading, load } = useList('/lab/customers', q ? `search=${encodeURIComponent(q)}` : '')
  const [modal, setModal] = useState({ open: false, row: null })
  const [form, setForm] = useState({ name: '', phone: '', email: '', gender: 'Male', age: '', address: '', notes: '' })
  const [saving, setSaving] = useState(false)

  const open = (row = null) => {
    setForm(row ? { name: row.name || '', phone: row.phone || '', email: row.email || '', gender: row.gender || 'Male', age: row.age || '', address: row.address || '', notes: row.notes || '' } : { name: '', phone: '', email: '', gender: 'Male', age: '', address: '', notes: '' })
    setModal({ open: true, row })
  }
  const save = async (e) => {
    e.preventDefault(); setSaving(true)
    try {
      if (modal.row) await api.put(`/lab/customers/${modal.row.id}`, form)
      else await api.post('/lab/customers', form)
      toast.success(modal.row ? 'Customer updated' : 'Customer created')
      setModal({ open: false, row: null }); load()
    } catch (err) { toast.error(apiErrorMessage(err, 'Could not save customer')) } finally { setSaving(false) }
  }
  const remove = async (row) => {
    if (!window.confirm(`Delete customer "${row.name}"?`)) return
    try { await api.delete(`/lab/customers/${row.id}`); toast.success('Customer deleted'); load() } catch (err) { toast.error(apiErrorMessage(err, 'Could not delete customer')) }
  }

  return (
    <Card title="Customers" subtitle="Patients and clients of the lab" icon={Users}
      actions={<div className="flex flex-wrap gap-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && setQ(search)} placeholder="Search customers..." className={`${inputSm} w-52 pl-8`} />
        </div>
        {can('lab.create') && <button className={btnPrimary} onClick={() => open()}><Plus className="h-4 w-4" /> New Customer</button>}
      </div>}>
      <TableShell headers={['Name', 'Phone', 'Email', 'Age / Gender', 'Address', 'Actions']} empty={loading ? 'Loading customers...' : 'No customers yet.'}>
        {rows.map((row) => (
          <tr key={row.id} className="hover:bg-rose-50/40">
            <td className="px-4 py-3 font-bold text-slate-800">{row.name}</td>
            <td className="px-4 py-3 text-slate-600">{row.phone || '-'}</td>
            <td className="px-4 py-3 text-slate-600">{row.email || '-'}</td>
            <td className="px-4 py-3 text-slate-600">{[row.age, row.gender].filter(Boolean).join(' / ') || '-'}</td>
            <td className="px-4 py-3 text-slate-600">{row.address || '-'}</td>
            <td className="px-4 py-3">
              <div className="flex gap-1.5">
                {can('lab.edit') && <button onClick={() => open(row)} className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:border-rose-300 hover:text-[#F2544B]" title="Edit"><Pencil className="h-3.5 w-3.5" /></button>}
                {can('lab.delete') && <button onClick={() => remove(row)} className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:border-rose-300 hover:text-rose-600" title="Delete"><Trash2 className="h-3.5 w-3.5" /></button>}
              </div>
            </td>
          </tr>
        ))}
      </TableShell>
      <Modal open={modal.open} onClose={() => setModal({ open: false, row: null })} title={modal.row ? 'Edit Customer' : 'New Customer'}>
        <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
          <FormField label="Full Name" required><Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></FormField>
          <FormField label="Phone"><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></FormField>
          <FormField label="Email"><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></FormField>
          <FormField label="Gender"><Select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}><option>Male</option><option>Female</option><option>Other</option></Select></FormField>
          <FormField label="Age"><Input value={form.age} onChange={(e) => setForm({ ...form, age: e.target.value })} /></FormField>
          <FormField label="Address"><Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></FormField>
          <FormField label="Notes" className="sm:col-span-2"><Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></FormField>
          <div className="flex justify-end gap-2 sm:col-span-2">
            <button type="button" className={btnGhost} onClick={() => setModal({ open: false, row: null })}>Cancel</button>
            <button className={btnPrimary} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
          </div>
        </form>
      </Modal>
    </Card>
  )
}

// ---------- Enquiries & Traffic ----------
export function EnquiriesTab() {
  const { can } = useAuth()
  const toast = useToast()
  const [search, setSearch] = useState('')
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('all')
  const params = new URLSearchParams()
  if (q) params.set('search', q)
  if (status !== 'all') params.set('status', status)
  const { rows, loading, load } = useList('/lab/enquiries', params.toString())
  const [stats, setStats] = useState({})
  const loadStats = useCallback(async () => {
    try { const res = await api.get('/lab/enquiries'); setStats(res.data.stats || {}) } catch { /* ignore */ }
  }, [])
  useEffect(() => { loadStats() }, [loadStats, rows.length])
  const [modal, setModal] = useState({ open: false, row: null })
  const [form, setForm] = useState({ name: '', phone: '', email: '', subject: '', message: '', source: 'website', status: 'new', notes: '' })
  const [saving, setSaving] = useState(false)
  const open = (row = null) => {
    setForm(row ? { name: row.name || '', phone: row.phone || '', email: row.email || '', subject: row.subject || '', message: row.message || '', source: row.source || 'website', status: row.status || 'new', notes: row.notes || '' } : { name: '', phone: '', email: '', subject: '', message: '', source: 'website', status: 'new', notes: '' })
    setModal({ open: true, row })
  }
  const save = async (e) => {
    e.preventDefault(); setSaving(true)
    try {
      if (modal.row) await api.put(`/lab/enquiries/${modal.row.id}`, form)
      else await api.post('/lab/enquiries', form)
      toast.success(modal.row ? 'Enquiry updated' : 'Enquiry saved'); setModal({ open: false, row: null }); load(); loadStats()
    } catch (err) { toast.error(apiErrorMessage(err, 'Could not save enquiry')) } finally { setSaving(false) }
  }
  const remove = async (row) => {
    if (!window.confirm(`Delete enquiry from "${row.name}"?`)) return
    try { await api.delete(`/lab/enquiries/${row.id}`); toast.success('Enquiry deleted'); load(); loadStats() } catch (err) { toast.error(apiErrorMessage(err, 'Could not delete enquiry')) }
  }
  const statusChip = (s) => s === 'converted' ? 'bg-emerald-50 text-emerald-700' : s === 'follow_up' ? 'bg-sky-50 text-sky-700' : s === 'closed' ? 'bg-slate-100 text-slate-500' : 'bg-rose-50 text-rose-600'
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {[['Total Enquiries', stats.total || 0], ['New', stats.new || 0], ['Follow Up', stats.follow_up || 0], ['Converted', stats.converted || 0], ['Today', stats.today || 0]].map(([l, v]) => (
          <div key={l} className="rounded-3xl border border-slate-200/70 bg-white p-4 shadow-sm">
            <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">{l}</p>
            <p className="mt-1 text-2xl font-black text-[#1E293B]">{v}</p>
          </div>
        ))}
      </div>
      <Card title="Enquiries & Traffic" subtitle="Website enquiries, walk-ins and phone leads" icon={MessageSquare}
        actions={<div className="flex flex-wrap gap-2">
          <input value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && setQ(search)} placeholder="Search enquiries..." className={`${inputSm} w-44`} />
          <Select value={status} onChange={(e) => setStatus(e.target.value)} className={`${inputSm} !py-2`}>
            <option value="all">All status</option><option value="new">New</option><option value="follow_up">Follow Up</option><option value="converted">Converted</option><option value="closed">Closed</option>
          </Select>
          {can('lab.create') && <button className={btnPrimary} onClick={() => open()}><Plus className="h-4 w-4" /> New Enquiry</button>}
        </div>}>
        <TableShell headers={['Name', 'Contact', 'Subject', 'Source', 'Status', 'Date', 'Actions']} empty={loading ? 'Loading enquiries...' : 'No enquiries found.'}>
          {rows.map((row) => (
            <tr key={row.id} className="hover:bg-rose-50/40">
              <td className="px-4 py-3 font-bold text-slate-800">{row.name}</td>
              <td className="px-4 py-3 text-slate-600">{[row.phone, row.email].filter(Boolean).join(' · ') || '-'}</td>
              <td className="px-4 py-3 text-slate-600">{row.subject || '-'}</td>
              <td className="px-4 py-3 capitalize text-slate-600">{row.source || '-'}</td>
              <td className="px-4 py-3"><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold capitalize ${statusChip(row.status)}`}>{(row.status || 'new').replace('_', ' ')}</span></td>
              <td className="px-4 py-3 text-slate-500">{row.created_at ? String(row.created_at).slice(0, 10) : '-'}</td>
              <td className="px-4 py-3">
                <div className="flex gap-1.5">
                  {can('lab.edit') && <button onClick={() => open(row)} className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:border-rose-300 hover:text-[#F2544B]"><Pencil className="h-3.5 w-3.5" /></button>}
                  {can('lab.delete') && <button onClick={() => remove(row)} className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:border-rose-300 hover:text-rose-600"><Trash2 className="h-3.5 w-3.5" /></button>}
                </div>
              </td>
            </tr>
          ))}
        </TableShell>
      </Card>
      <Modal open={modal.open} onClose={() => setModal({ open: false, row: null })} title={modal.row ? 'Edit Enquiry' : 'New Enquiry'}>
        <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
          <FormField label="Name" required><Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></FormField>
          <FormField label="Phone"><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></FormField>
          <FormField label="Email"><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></FormField>
          <FormField label="Subject"><Input value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} /></FormField>
          <FormField label="Source"><Select value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })}><option value="website">Website</option><option value="phone">Phone</option><option value="walk_in">Walk-in</option><option value="whatsapp">WhatsApp</option><option value="referral">Referral</option></Select></FormField>
          <FormField label="Status"><Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}><option value="new">New</option><option value="follow_up">Follow Up</option><option value="converted">Converted</option><option value="closed">Closed</option></Select></FormField>
          <FormField label="Message" className="sm:col-span-2"><Textarea value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} /></FormField>
          <FormField label="Internal Notes" className="sm:col-span-2"><Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></FormField>
          <div className="flex justify-end gap-2 sm:col-span-2">
            <button type="button" className={btnGhost} onClick={() => setModal({ open: false, row: null })}>Cancel</button>
            <button className={btnPrimary} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

// ---------- Staff Team ----------
export function StaffTab() {
  const { can } = useAuth()
  const toast = useToast()
  const { rows, loading, load } = useList('/lab/staff')
  const [modal, setModal] = useState({ open: false, row: null })
  const [form, setForm] = useState({ name: '', email: '', phone: '', role: 'Technician', status: 'active' })
  const [saving, setSaving] = useState(false)
  const open = (row = null) => {
    setForm(row ? { name: row.name || '', email: row.email || '', phone: row.phone || '', role: row.role || 'Technician', status: row.status || 'active' } : { name: '', email: '', phone: '', role: 'Technician', status: 'active' })
    setModal({ open: true, row })
  }
  const save = async (e) => {
    e.preventDefault(); setSaving(true)
    try {
      if (modal.row) await api.put(`/lab/staff/${modal.row.id}`, form)
      else await api.post('/lab/staff', form)
      toast.success(modal.row ? 'Staff updated' : 'Staff created'); setModal({ open: false, row: null }); load()
    } catch (err) { toast.error(apiErrorMessage(err, 'Could not save staff')) } finally { setSaving(false) }
  }
  const remove = async (row) => {
    if (!window.confirm(`Delete staff "${row.name}"?`)) return
    try { await api.delete(`/lab/staff/${row.id}`); toast.success('Staff deleted'); load() } catch (err) { toast.error(apiErrorMessage(err, 'Could not delete staff')) }
  }
  return (
    <Card title="Staff Team" subtitle="Lab admins, technicians and reception staff" icon={Users}
      actions={can('lab.create') && <button className={btnPrimary} onClick={() => open()}><Plus className="h-4 w-4" /> Add Staff</button>}>
      <TableShell headers={['Name', 'Role', 'Phone', 'Email', 'Status', 'Actions']} empty={loading ? 'Loading staff...' : 'No staff yet.'}>
        {rows.map((row) => (
          <tr key={row.id} className="hover:bg-rose-50/40">
            <td className="px-4 py-3 font-bold text-slate-800">{row.name}</td>
            <td className="px-4 py-3 text-slate-600">{row.role || '-'}</td>
            <td className="px-4 py-3 text-slate-600">{row.phone || '-'}</td>
            <td className="px-4 py-3 text-slate-600">{row.email || '-'}</td>
            <td className="px-4 py-3"><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold capitalize ${row.status === 'active' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>{row.status || 'active'}</span></td>
            <td className="px-4 py-3">
              <div className="flex gap-1.5">
                {can('lab.edit') && <button onClick={() => open(row)} className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:border-rose-300 hover:text-[#F2544B]"><Pencil className="h-3.5 w-3.5" /></button>}
                {can('lab.delete') && <button onClick={() => remove(row)} className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:border-rose-300 hover:text-rose-600"><Trash2 className="h-3.5 w-3.5" /></button>}
              </div>
            </td>
          </tr>
        ))}
      </TableShell>
      <Modal open={modal.open} onClose={() => setModal({ open: false, row: null })} title={modal.row ? 'Edit Staff' : 'Add Staff'}>
        <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
          <FormField label="Name" required><Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></FormField>
          <FormField label="Role"><Select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}><option>Lab Admin</option><option>Lab Technician</option><option>Receptionist</option><option>Phlebotomist</option><option>Accountant</option></Select></FormField>
          <FormField label="Phone"><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></FormField>
          <FormField label="Email"><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></FormField>
          <FormField label="Status"><Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}><option value="active">Active</option><option value="inactive">Inactive</option></Select></FormField>
          <div className="flex justify-end gap-2 sm:col-span-2">
            <button type="button" className={btnGhost} onClick={() => setModal({ open: false, row: null })}>Cancel</button>
            <button className={btnPrimary} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
          </div>
        </form>
      </Modal>
    </Card>
  )
}

// ---------- Parameters ----------
export function ParametersTab({ types }) {
  const { can } = useAuth()
  const toast = useToast()
  const [typeFilter, setTypeFilter] = useState('')
  const [search, setSearch] = useState('')
  const params = new URLSearchParams()
  if (typeFilter) params.set('report_type_id', typeFilter)
  if (search) params.set('search', search)
  const { rows, loading, load } = useList('/lab/parameters', params.toString())
  const [modal, setModal] = useState({ open: false, row: null })
  const [form, setForm] = useState({ report_type_id: '', name: '', unit: '', normal_range: '', sort_order: '' })
  const [saving, setSaving] = useState(false)
  const open = (row = null) => {
    setForm(row ? { report_type_id: row.report_type_id || '', name: row.name || '', unit: row.unit || '', normal_range: row.normal_range || '', sort_order: row.sort_order ?? '' } : { report_type_id: types[0]?.id || '', name: '', unit: '', normal_range: '', sort_order: '' })
    setModal({ open: true, row })
  }
  const save = async (e) => {
    e.preventDefault(); setSaving(true)
    try {
      if (modal.row) await api.put(`/lab/parameters/${modal.row.id}`, form)
      else await api.post('/lab/parameters', form)
      toast.success(modal.row ? 'Parameter updated' : 'Parameter created'); setModal({ open: false, row: null }); load()
    } catch (err) { toast.error(apiErrorMessage(err, 'Could not save parameter')) } finally { setSaving(false) }
  }
  const remove = async (row) => {
    if (!window.confirm(`Move parameter "${row.name}" to trash?`)) return
    try { await api.delete(`/lab/parameters/${row.id}`); toast.success('Parameter moved to trash'); load() } catch (err) { toast.error(apiErrorMessage(err, 'Could not delete parameter')) }
  }
  return (
    <Card title="Parameters" subtitle="All test parameters, units and normal ranges" icon={FlaskConical}
      actions={<div className="flex flex-wrap gap-2">
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search parameters..." className={`${inputSm} w-44`} />
        <Select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className={`${inputSm} !py-2`}>
          <option value="">All tests</option>
          {types.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </Select>
        {can('lab.create') && <button className={btnPrimary} onClick={() => open()}><Plus className="h-4 w-4" /> Add Parameter</button>}
      </div>}>
      <TableShell headers={['Test', 'Parameter', 'Unit', 'Normal Range', 'Order', 'Actions']} empty={loading ? 'Loading parameters...' : 'No parameters found.'}>
        {rows.map((row) => (
          <tr key={row.id} className="hover:bg-rose-50/40">
            <td className="px-4 py-3 text-slate-600">{row.report_type?.name || '-'}</td>
            <td className="px-4 py-3 font-bold text-slate-800">{row.name}</td>
            <td className="px-4 py-3 text-slate-600">{row.unit || '-'}</td>
            <td className="px-4 py-3 text-slate-600">{row.normal_range || '-'}</td>
            <td className="px-4 py-3 text-slate-500">{row.sort_order ?? 0}</td>
            <td className="px-4 py-3">
              <div className="flex gap-1.5">
                {can('lab.edit') && <button onClick={() => open(row)} className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:border-rose-300 hover:text-[#F2544B]"><Pencil className="h-3.5 w-3.5" /></button>}
                {can('lab.delete') && <button onClick={() => remove(row)} className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:border-rose-300 hover:text-rose-600"><Trash2 className="h-3.5 w-3.5" /></button>}
              </div>
            </td>
          </tr>
        ))}
      </TableShell>
      <Modal open={modal.open} onClose={() => setModal({ open: false, row: null })} title={modal.row ? 'Edit Parameter' : 'Add Parameter'}>
        <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
          <FormField label="Test" required><Select required value={form.report_type_id} onChange={(e) => setForm({ ...form, report_type_id: e.target.value })}><option value="">Select test</option>{types.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</Select></FormField>
          <FormField label="Parameter Name" required><Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></FormField>
          <FormField label="Unit"><Input value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} /></FormField>
          <FormField label="Normal Range"><Input value={form.normal_range} onChange={(e) => setForm({ ...form, normal_range: e.target.value })} /></FormField>
          <FormField label="Sort Order"><Input type="number" value={form.sort_order} onChange={(e) => setForm({ ...form, sort_order: e.target.value })} /></FormField>
          <div className="flex justify-end gap-2 sm:col-span-2">
            <button type="button" className={btnGhost} onClick={() => setModal({ open: false, row: null })}>Cancel</button>
            <button className={btnPrimary} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
          </div>
        </form>
      </Modal>
    </Card>
  )
}

// ---------- Invoices & Custom Invoices ----------
export function InvoicesTab({ custom = false }) {
  const { can } = useAuth()
  const toast = useToast()
  const { rows, loading, load } = useList('/lab/invoices', `is_custom=${custom ? 1 : 0}`)
  const [reports, setReports] = useState([])
  const [modal, setModal] = useState({ open: false, row: null })
  const [view, setView] = useState(null)
  const [form, setForm] = useState({ lab_report_id: '', customer_name: '', customer_phone: '', invoice_date: todayStr(), discount: '', gst_rate: '', notes: '', items: [{ name: '', qty: 1, rate: '' }] })
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (custom) return
    api.get('/lab/reports', { params: { per_page: 200 } }).then((res) => setReports(res.data.data?.data || [])).catch(() => setReports([]))
  }, [custom])

  const open = () => {
    setForm({ lab_report_id: '', customer_name: '', customer_phone: '', invoice_date: todayStr(), discount: '', gst_rate: '', notes: '', items: [{ name: '', qty: 1, rate: '' }] })
    setModal({ open: true })
  }
  const totals = useMemo(() => {
    if (custom) {
      const sub = form.items.reduce((s, it) => s + Number(it.qty || 0) * Number(it.rate || 0), 0)
      const taxable = Math.max(0, sub - Number(form.discount || 0))
      const gst = taxable * Number(form.gst_rate || 0) / 100
      return { sub, gst, total: taxable + gst }
    }
    const rep = reports.find((r) => String(r.id) === String(form.lab_report_id))
    const sub = Number(rep?.total_amount || 0)
    const taxable = Math.max(0, sub - Number(form.discount || 0))
    const gst = taxable * Number(form.gst_rate || 0) / 100
    return { sub, gst, total: taxable + gst }
  }, [custom, form, reports])

  const save = async (e) => {
    e.preventDefault(); setSaving(true)
    try {
      const payload = { ...form }
      if (custom) payload.items = form.items.filter((it) => it.name.trim())
      await api.post('/lab/invoices', payload)
      toast.success('Invoice created'); setModal({ open: false }); load()
    } catch (err) { toast.error(apiErrorMessage(err, 'Could not create invoice')) } finally { setSaving(false) }
  }
  const toggleStatus = async (row) => {
    try {
      await api.put(`/lab/invoices/${row.id}`, { payment_status: row.payment_status === 'paid' ? 'unpaid' : 'paid' })
      toast.success('Payment status updated'); load()
    } catch (err) { toast.error(apiErrorMessage(err, 'Could not update invoice')) }
  }
  const remove = async (row) => {
    if (!window.confirm(`Delete invoice ${row.invoice_no}?`)) return
    try { await api.delete(`/lab/invoices/${row.id}`); toast.success('Invoice deleted'); load() } catch (err) { toast.error(apiErrorMessage(err, 'Could not delete invoice')) }
  }
  const title = custom ? 'Custom Invoices' : 'Invoices'
  const subtitle = custom ? 'Create manual invoices for lab services and products' : 'Invoice records generated from lab reports'

  const items = useMemo(() => {
    if (!view) return []
    try { return JSON.parse(view.items || '[]') } catch { return [] }
  }, [view])

  return (
    <Card title={title} subtitle={subtitle} icon={Receipt}
      actions={can('lab.create') && <button className={btnPrimary} onClick={open}><Plus className="h-4 w-4" /> New {custom ? 'Custom Invoice' : 'Invoice'}</button>}>
      <TableShell headers={['Invoice No', 'Customer', 'Date', 'Total', 'Status', 'Actions']} empty={loading ? 'Loading invoices...' : 'No invoices found.'}>
        {rows.map((row) => (
          <tr key={row.id} className="hover:bg-rose-50/40">
            <td className="px-4 py-3 font-bold text-slate-800">{row.invoice_no}</td>
            <td className="px-4 py-3 text-slate-600">{row.customer_name}<div className="text-[10px] text-slate-400">{row.customer_phone || ''}</div></td>
            <td className="px-4 py-3 text-slate-600">{row.invoice_date ? String(row.invoice_date).slice(0, 10) : '-'}</td>
            <td className="px-4 py-3 font-bold text-slate-800">{money(row.total)}</td>
            <td className="px-4 py-3"><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${row.payment_status === 'paid' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-600'}`}>{row.payment_status}</span></td>
            <td className="px-4 py-3">
              <div className="flex gap-1.5">
                <button onClick={() => setView(row)} className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:border-rose-300 hover:text-[#F2544B]" title="View"><FileText className="h-3.5 w-3.5" /></button>
                {can('lab.edit') && <button onClick={() => toggleStatus(row)} className="rounded-lg border border-slate-200 px-2 py-1.5 text-[10px] font-bold text-slate-500 hover:border-emerald-300 hover:text-emerald-600">{row.payment_status === 'paid' ? 'Mark Unpaid' : 'Mark Paid'}</button>}
                {can('lab.delete') && <button onClick={() => remove(row)} className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:border-rose-300 hover:text-rose-600"><Trash2 className="h-3.5 w-3.5" /></button>}
              </div>
            </td>
          </tr>
        ))}
      </TableShell>

      <Modal open={modal.open} onClose={() => setModal({ open: false })} title={custom ? 'New Custom Invoice' : 'New Invoice'} size="lg">
        <form onSubmit={save} className="space-y-4">
          {!custom ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Lab Report" required className="sm:col-span-2">
                <Select required value={form.lab_report_id} onChange={(e) => { const r = reports.find((x) => String(x.id) === String(e.target.value)); setForm({ ...form, lab_report_id: e.target.value, customer_name: r?.patient_name || '', customer_phone: r?.patient_phone || '' }) }}>
                  <option value="">Select report</option>
                  {reports.map((r) => <option key={r.id} value={r.id}>{r.report_no} - {r.patient_name} ({money(r.total_amount)})</option>)}
                </Select>
              </FormField>
              <FormField label="Customer Name"><Input readonly value={form.customer_name} /></FormField>
              <FormField label="Phone"><Input readonly value={form.customer_phone} /></FormField>
            </div>
          ) : (
            <div>
              <div className="mb-2 flex items-center justify-between">
                <p className="text-[11px] font-black uppercase tracking-wider text-slate-500">Items</p>
                <button type="button" className={btnGhost} onClick={() => setForm({ ...form, items: [...form.items, { name: '', qty: 1, rate: '' }] })}><Plus className="h-3.5 w-3.5" /> Add Item</button>
              </div>
              <div className="space-y-2">
                {form.items.map((it, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2">
                    <Input className="col-span-6" placeholder="Service / item name" value={it.name} onChange={(e) => setForm({ ...form, items: form.items.map((x, i) => i === idx ? { ...x, name: e.target.value } : x) })} />
                    <Input className="col-span-2" type="number" min="0" placeholder="Qty" value={it.qty} onChange={(e) => setForm({ ...form, items: form.items.map((x, i) => i === idx ? { ...x, qty: e.target.value } : x) })} />
                    <Input className="col-span-3" type="number" min="0" placeholder="Rate" value={it.rate} onChange={(e) => setForm({ ...form, items: form.items.map((x, i) => i === idx ? { ...x, rate: e.target.value } : x) })} />
                    <button type="button" className="col-span-1 flex items-center justify-center rounded-xl border border-slate-200 text-slate-400 hover:text-rose-600" onClick={() => setForm({ ...form, items: form.items.filter((_, i) => i !== idx) })}><X className="h-4 w-4" /></button>
                  </div>
                ))}
              </div>
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            {custom && <FormField label="Customer Name" required><Input required value={form.customer_name} onChange={(e) => setForm({ ...form, customer_name: e.target.value })} /></FormField>}
            {custom && <FormField label="Phone"><Input value={form.customer_phone} onChange={(e) => setForm({ ...form, customer_phone: e.target.value })} /></FormField>}
            <FormField label="Invoice Date"><Input type="date" value={form.invoice_date} onChange={(e) => setForm({ ...form, invoice_date: e.target.value })} /></FormField>
            <FormField label="Discount (₹)"><Input type="number" min="0" value={form.discount} onChange={(e) => setForm({ ...form, discount: e.target.value })} /></FormField>
            <FormField label="GST %"><Input type="number" min="0" max="100" value={form.gst_rate} onChange={(e) => setForm({ ...form, gst_rate: e.target.value })} /></FormField>
            <FormField label="Notes" className="sm:col-span-2"><Input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></FormField>
          </div>
          <div className="rounded-2xl bg-rose-50/60 p-4 text-xs font-semibold text-slate-600">
            <div className="flex justify-between py-0.5"><span>Subtotal</span><span>{money(totals.sub)}</span></div>
            <div className="flex justify-between py-0.5"><span>GST</span><span>{money(totals.gst)}</span></div>
            <div className="mt-1 flex justify-between border-t border-rose-100 pt-2 text-base font-black text-[#1E293B]"><span>Total</span><span>{money(totals.total)}</span></div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" className={btnGhost} onClick={() => setModal({ open: false })}>Cancel</button>
            <button className={btnPrimary} disabled={saving}>{saving ? 'Saving...' : 'Create Invoice'}</button>
          </div>
        </form>
      </Modal>

      <Modal open={!!view} onClose={() => setView(null)} title={view ? `Invoice ${view.invoice_no}` : 'Invoice'} size="lg">
        {view && (
          <>
            <div id="lab-print-area" className="rounded-2xl border border-slate-200 bg-white p-6 text-xs text-slate-700">
              <div className="mb-4 flex items-start justify-between border-b-2 border-[#F2544B] pb-3">
                <div>
                  <p className="text-lg font-black text-[#D94137]">Chendur Foods</p>
                  <p className="text-[11px] font-semibold text-slate-500">Lab Invoice / Receipt</p>
                </div>
                <div className="text-right">
                  <p className="font-black text-slate-800">{view.invoice_no}</p>
                  <p className="text-[11px] text-slate-500">{String(view.invoice_date || '').slice(0, 10)}</p>
                </div>
              </div>
              <div className="mb-4 grid grid-cols-2 gap-3">
                <div><p className="text-[10px] font-bold uppercase text-slate-400">Customer</p><p className="font-bold text-slate-800">{view.customer_name}</p><p>{view.customer_phone || ''}</p></div>
                <div className="text-right"><p className="text-[10px] font-bold uppercase text-slate-400">Status</p><p className="font-black uppercase text-[#D94137]">{view.payment_status}</p></div>
              </div>
              <table className="w-full border-collapse text-xs">
                <thead><tr className="bg-rose-50 text-left"><th className="border border-rose-100 p-2">Item</th><th className="border border-rose-100 p-2">Qty</th><th className="border border-rose-100 p-2">Rate</th><th className="border border-rose-100 p-2 text-right">Amount</th></tr></thead>
                <tbody>
                  {items.map((it, i) => (
                    <tr key={i}><td className="border border-slate-200 p-2">{it.name}</td><td className="border border-slate-200 p-2">{it.qty}</td><td className="border border-slate-200 p-2">{money(it.rate)}</td><td className="border border-slate-200 p-2 text-right">{money(it.amount)}</td></tr>
                  ))}
                </tbody>
              </table>
              <div className="mt-4 ml-auto w-56 space-y-1 text-xs">
                <div className="flex justify-between"><span>Subtotal</span><span>{money(view.subtotal)}</span></div>
                <div className="flex justify-between"><span>Discount</span><span>-{money(view.discount)}</span></div>
                <div className="flex justify-between"><span>GST ({view.gst_rate || 0}%)</span><span>{money(view.gst_amount)}</span></div>
                <div className="flex justify-between border-t-2 border-[#F2544B] pt-1 text-sm font-black text-[#1E293B]"><span>Total</span><span>{money(view.total)}</span></div>
              </div>
              {view.notes && <p className="mt-4 text-[11px] text-slate-500">Notes: {view.notes}</p>}
              <p className="mt-8 border-t border-slate-200 pt-2 text-center text-[10px] font-semibold text-slate-400">Chendur Foods</p>
            </div>
            <div className="mt-4 flex justify-end gap-2 no-print">
              <button className={btnGhost} onClick={() => setView(null)}>Close</button>
              <button className={btnPrimary} onClick={() => window.print()}><Printer className="h-4 w-4" /> Print / Save PDF</button>
            </div>
          </>
        )}
      </Modal>
    </Card>
  )
}

// ---------- Trash & Archive ----------
export function TrashTab({ onChanged }) {
  const { can } = useAuth()
  const toast = useToast()
  const { rows, loading, load } = useList('/lab/trash')
  const refresh = () => { load(); onChanged?.() }
  const restore = async (row) => {
    try { await api.post(`/lab/trash/${row.type}/${row.id}/restore`); toast.success('Item restored'); refresh() } catch (err) { toast.error(apiErrorMessage(err, 'Could not restore item')) }
  }
  const forceDelete = async (row) => {
    if (!window.confirm(`Permanently delete "${row.title}"? This cannot be undone.`)) return
    try { await api.delete(`/lab/trash/${row.type}/${row.id}`); toast.success('Item permanently deleted'); refresh() } catch (err) { toast.error(apiErrorMessage(err, 'Could not delete item')) }
  }
  const emptyAll = async () => {
    if (!window.confirm('Empty the whole trash? This cannot be undone.')) return
    try { await api.delete('/lab/trash'); toast.success('Trash emptied'); refresh() } catch (err) { toast.error(apiErrorMessage(err, 'Could not empty trash')) }
  }
  return (
    <Card title="Trash & Archive" subtitle="Deleted reports, test types and parameters" icon={Trash2}
      actions={can('lab.delete') && rows.length > 0 ? <button className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50" onClick={emptyAll}><Trash2 className="h-3.5 w-3.5" /> Empty Trash</button> : null}>
      <TableShell headers={['Type', 'Item', 'Details', 'Deleted At', 'Actions']} empty={loading ? 'Loading trash...' : 'Trash is empty.'}>
        {rows.map((row) => (
          <tr key={`${row.type}-${row.id}`} className="hover:bg-rose-50/40">
            <td className="px-4 py-3"><span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold uppercase text-slate-600">{row.type}</span></td>
            <td className="px-4 py-3 font-bold text-slate-800">{row.title}</td>
            <td className="px-4 py-3 capitalize text-slate-500">{row.subtitle || '-'}</td>
            <td className="px-4 py-3 text-slate-500">{row.deleted_at ? String(row.deleted_at).slice(0, 10) : '-'}</td>
            <td className="px-4 py-3">
              <div className="flex gap-1.5">
                {can('lab.edit') && <button onClick={() => restore(row)} className={btnGhost}><RotateCcw className="h-3.5 w-3.5" /> Restore</button>}
                {can('lab.delete') && <button onClick={() => forceDelete(row)} className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:border-rose-300 hover:text-rose-600" title="Delete permanently"><Trash2 className="h-3.5 w-3.5" /></button>}
              </div>
            </td>
          </tr>
        ))}
      </TableShell>
    </Card>
  )
}

// ---------- Website CMS ----------
export function CmsTab() {
  const toast = useToast()
  const [form, setForm] = useState(null)
  const [saving, setSaving] = useState(false)
  const load = useCallback(async () => {
    try { const res = await api.get('/lab/settings'); setForm(res.data.data || {}) } catch (err) { toast.error(apiErrorMessage(err, 'Could not load CMS settings')) }
  }, [toast])
  useEffect(() => { load() }, [load])
  const save = async (e) => {
    e.preventDefault(); setSaving(true)
    try {
      await api.put('/lab/settings', { hero_title: form.hero_title, hero_subtitle: form.hero_subtitle, about_text: form.about_text, cms_phone: form.cms_phone, cms_email: form.cms_email })
      toast.success('Website content saved')
    } catch (err) { toast.error(apiErrorMessage(err, 'Could not save website content')) } finally { setSaving(false) }
  }
  if (!form) return <Card title="Website CMS" icon={Globe}><p className="py-8 text-center text-xs font-semibold text-slate-400">Loading...</p></Card>
  return (
    <Card title="Website CMS" subtitle="Landing page content and contact details" icon={Globe}>
      <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
        <FormField label="Hero Title" className="sm:col-span-2"><Input value={form.hero_title || ''} onChange={(e) => setForm({ ...form, hero_title: e.target.value })} /></FormField>
        <FormField label="Hero Subtitle" className="sm:col-span-2"><Input value={form.hero_subtitle || ''} onChange={(e) => setForm({ ...form, hero_subtitle: e.target.value })} /></FormField>
        <FormField label="About Text" className="sm:col-span-2"><Textarea rows={4} value={form.about_text || ''} onChange={(e) => setForm({ ...form, about_text: e.target.value })} /></FormField>
        <FormField label="Public Phone"><Input value={form.cms_phone || ''} onChange={(e) => setForm({ ...form, cms_phone: e.target.value })} /></FormField>
        <FormField label="Public Email"><Input type="email" value={form.cms_email || ''} onChange={(e) => setForm({ ...form, cms_email: e.target.value })} /></FormField>
        <div className="sm:col-span-2 flex justify-end gap-2">
          <button type="button" className={btnGhost} onClick={load}><RefreshCw className="h-3.5 w-3.5" /> Reload</button>
          <button className={btnPrimary} disabled={saving}>{saving ? 'Saving...' : 'Save Website Content'}</button>
        </div>
      </form>
    </Card>
  )
}

// ---------- Settings ----------
export function SettingsTab() {
  const toast = useToast()
  const [form, setForm] = useState(null)
  const [saving, setSaving] = useState(false)
  const load = useCallback(async () => {
    try { const res = await api.get('/lab/settings'); setForm(res.data.data || {}) } catch (err) { toast.error(apiErrorMessage(err, 'Could not load settings')) }
  }, [toast])
  useEffect(() => { load() }, [load])
  const save = async (e) => {
    e.preventDefault(); setSaving(true)
    try {
      await api.put('/lab/settings', {
        lab_name: form.lab_name, tagline: form.tagline, phone: form.phone, email: form.email,
        address: form.address, gstin: form.gstin, report_prefix: form.report_prefix, report_footer: form.report_footer,
      })
      toast.success('Lab settings saved')
    } catch (err) { toast.error(apiErrorMessage(err, 'Could not save settings')) } finally { setSaving(false) }
  }
  if (!form) return <Card title="Settings" icon={Settings}><p className="py-8 text-center text-xs font-semibold text-slate-400">Loading...</p></Card>
  return (
    <Card title="Lab Settings" subtitle="Report header, footer and contact details" icon={Settings}>
      <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
        <FormField label="Lab Name"><Input value={form.lab_name || ''} onChange={(e) => setForm({ ...form, lab_name: e.target.value })} /></FormField>
        <FormField label="Tagline"><Input value={form.tagline || ''} onChange={(e) => setForm({ ...form, tagline: e.target.value })} /></FormField>
        <FormField label="Phone"><Input value={form.phone || ''} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></FormField>
        <FormField label="Email"><Input type="email" value={form.email || ''} onChange={(e) => setForm({ ...form, email: e.target.value })} /></FormField>
        <FormField label="Address" className="sm:col-span-2"><Input value={form.address || ''} onChange={(e) => setForm({ ...form, address: e.target.value })} /></FormField>
        <FormField label="GSTIN"><Input value={form.gstin || ''} onChange={(e) => setForm({ ...form, gstin: e.target.value })} /></FormField>
        <FormField label="Report Prefix"><Input value={form.report_prefix || ''} onChange={(e) => setForm({ ...form, report_prefix: e.target.value })} /></FormField>
        <FormField label="Report Footer Note" className="sm:col-span-2"><Textarea value={form.report_footer || ''} onChange={(e) => setForm({ ...form, report_footer: e.target.value })} /></FormField>
        <div className="sm:col-span-2 flex justify-end gap-2">
          <button type="button" className={btnGhost} onClick={load}><RefreshCw className="h-3.5 w-3.5" /> Reload</button>
          <button className={btnPrimary} disabled={saving}>{saving ? 'Saving...' : 'Save Settings'}</button>
        </div>
      </form>
    </Card>
  )
}
