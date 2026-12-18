import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
  CalendarCheck,
  Plus,
  Users,
  UserCheck,
  UserX,
  Clock,
  CheckCircle2,
  Pencil,
  Trash2,
  Check,
  ChevronLeft,
  ChevronRight,
  CalendarDays,
} from 'lucide-react'
import api, { apiErrorMessage } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import Modal from '../../components/Modal'
import { FormField, Input, Select } from '../../components/FormField'
import { PageSpinner } from '../../components/Spinner'
import { AttendanceVector, EmptyVector } from '../../components/Illustrations'

const todayStr = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
const monthStr = () => todayStr().slice(0, 7)

const STATUS = {
  present: { label: 'Present', btn: 'bg-emerald-500 text-white border-emerald-500', chip: 'bg-emerald-50 text-emerald-700 border-emerald-200', dot: 'bg-emerald-500' },
  absent: { label: 'Absent', btn: 'bg-rose-500 text-white border-rose-500', chip: 'bg-rose-50 text-rose-700 border-rose-200', dot: 'bg-rose-500' },
  half_day: { label: 'Half Day', btn: 'bg-rose-500 text-white border-rose-500', chip: 'bg-rose-50 text-rose-700 border-rose-200', dot: 'bg-rose-500' },
  leave: { label: 'Leave', btn: 'bg-sky-500 text-white border-sky-500', chip: 'bg-sky-50 text-sky-700 border-sky-200', dot: 'bg-sky-500' },
}

const STATUS_ORDER = ['present', 'absent', 'half_day', 'leave']

export default function Attendance() {
  const { can } = useAuth()
  const toast = useToast()
  const canCreate = can('attendance.create')
  const canEdit = can('attendance.edit')
  const canDelete = can('attendance.delete')

  const [tab, setTab] = useState('today')
  const [selectedDate, setSelectedDate] = useState(todayStr())
  const [month, setMonth] = useState(monthStr())
  const [employees, setEmployees] = useState([])
  const [summary, setSummary] = useState(null)
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(true)
  const [savingId, setSavingId] = useState(null)
  const [bulkSaving, setBulkSaving] = useState(false)

  const [empModal, setEmpModal] = useState({ open: false, editing: null })
  const [empForm, setEmpForm] = useState({
    name: '',
    employee_code: '',
    designation: '',
    department: '',
    phone: '',
    email: '',
    join_date: todayStr(),
    salary: '',
    status: 'active',
  })
  const [saving, setSaving] = useState(false)

  const loadAll = useCallback(async () => {
    try {
      const [empRes, sumRes] = await Promise.all([
        api.get('/employees', { params: { status: 'all' } }),
        api.get('/attendance/summary', { params: { month } }),
      ])
      setEmployees(empRes.data.data || [])
      setSummary(sumRes.data.data)
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Failed to load attendance data'))
    } finally {
      setLoading(false)
    }
  }, [month, toast])

  const loadRecords = useCallback(async () => {
    try {
      const res = await api.get('/attendance', { params: { date: selectedDate } })
      setRecords(res.data.data || [])
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Failed to load attendance'))
    }
  }, [selectedDate, toast])

  useEffect(() => {
    loadAll()
  }, [loadAll])

  useEffect(() => {
    loadRecords()
  }, [loadRecords])

  const activeEmployees = useMemo(() => employees.filter((e) => e.status === 'active'), [employees])

  const recordByEmployee = useMemo(() => {
    const map = {}
    records.forEach((r) => {
      map[r.employee_id] = r
    })
    return map
  }, [records])

  const todayCounts = useMemo(() => {
    const counts = { present: 0, absent: 0, half_day: 0, leave: 0, unmarked: 0 }
    activeEmployees.forEach((emp) => {
      const rec = recordByEmployee[emp.id]
      if (rec && counts[rec.status] !== undefined) counts[rec.status]++
      else counts.unmarked++
    })
    return counts
  }, [activeEmployees, recordByEmployee])

  const markEmployee = async (employeeId, status) => {
    setSavingId(employeeId)
    try {
      const isWorking = status === 'present' || status === 'half_day'
      await api.post('/attendance', {
        employee_id: employeeId,
        attendance_date: selectedDate,
        status,
        check_in: isWorking ? (status === 'half_day' ? '09:00' : '09:00') : null,
        check_out: status === 'present' ? '18:00' : status === 'half_day' ? '13:30' : null,
      })
      await Promise.all([loadRecords(), loadAll()])
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not save attendance'))
    } finally {
      setSavingId(null)
    }
  }

  const markAllPresent = async () => {
    if (activeEmployees.length === 0) return
    if (!window.confirm(`Mark all ${activeEmployees.length} active employees as Present on ${selectedDate}?`)) return
    setBulkSaving(true)
    try {
      const payload = {
        attendance_date: selectedDate,
        records: activeEmployees.map((e) => ({
          employee_id: e.id,
          status: 'present',
          check_in: '09:00',
          check_out: '18:00',
        })),
      }
      await api.post('/attendance/bulk', payload)
      toast.success('Attendance marked for all employees')
      await Promise.all([loadRecords(), loadAll()])
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not mark attendance'))
    } finally {
      setBulkSaving(false)
    }
  }

  const openEmpModal = (emp = null) => {
    setEmpForm(
      emp
        ? {
            name: emp.name || '',
            employee_code: emp.employee_code || '',
            designation: emp.designation || '',
            department: emp.department || '',
            phone: emp.phone || '',
            email: emp.email || '',
            join_date: emp.join_date?.slice?.(0, 10) || '',
            salary: emp.salary || '',
            status: emp.status || 'active',
          }
        : {
            name: '',
            employee_code: '',
            designation: '',
            department: '',
            phone: '',
            email: '',
            join_date: todayStr(),
            salary: '',
            status: 'active',
          },
    )
    setEmpModal({ open: true, editing: emp })
  }

  const saveEmployee = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      if (empModal.editing) {
        await api.put(`/employees/${empModal.editing.id}`, empForm)
        toast.success('Employee updated')
      } else {
        await api.post('/employees', empForm)
        toast.success('Employee added')
      }
      setEmpModal({ open: false, editing: null })
      loadAll()
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not save employee'))
    } finally {
      setSaving(false)
    }
  }

  const deleteEmployee = async (emp) => {
    if (!window.confirm(`Delete employee "${emp.name}" and their attendance?`)) return
    try {
      await api.delete(`/employees/${emp.id}`)
      toast.success('Employee deleted')
      await Promise.all([loadAll(), loadRecords()])
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not delete employee'))
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <PageSpinner label="Loading attendance..." />
      </div>
    )
  }

  const monthCounts = summary?.month_counts || {}
  const maxTrend = Math.max(1, ...(summary?.trend || []).map((t) => t.present + t.absent))

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#F2544B] to-[#F2544B] text-white shadow-lg shadow-rose-300/40">
            <CalendarCheck className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-black tracking-tight text-[#1E293B]">Attendance</h1>
            <p className="text-xs font-semibold text-slate-500">Daily attendance and monthly staff summary</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {canCreate && (
            <button
              onClick={() => openEmpModal()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-4 py-2.5 text-xs font-bold text-[#F2544B] shadow-sm transition hover:bg-rose-50"
            >
              <Plus className="h-4 w-4" /> Add Employee
            </button>
          )}
          {(canEdit || canCreate) && tab === 'today' && (
            <button
              onClick={markAllPresent}
              disabled={bulkSaving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#F2544B] px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-rose-300/40 transition hover:bg-[#D94137] disabled:opacity-60"
            >
              <CheckCircle2 className="h-4 w-4" /> {bulkSaving ? 'Saving...' : 'Mark All Present'}
            </button>
          )}
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <div className="rounded-2xl p-5 shadow-sm stat-solid red">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-400">Employees</span>
            <span className="stat-bubble flex h-9 w-9 items-center justify-center rounded-xl">
              <Users className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-black text-[#1E293B]">{summary?.total_employees ?? activeEmployees.length}</p>
          <p className="text-[11px] font-semibold text-slate-400">Active staff</p>
        </div>
        <div className="rounded-2xl p-5 shadow-sm stat-solid deep">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-400">Present Today</span>
            <span className="stat-bubble flex h-9 w-9 items-center justify-center rounded-xl">
              <UserCheck className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-black text-emerald-600">{todayCounts.present}</p>
          <p className="text-[11px] font-semibold text-slate-400">
            {todayCounts.unmarked} not marked · {todayCounts.half_day} half day
          </p>
        </div>
        <div className="rounded-2xl p-5 shadow-sm stat-solid gold">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-400">Absent Today</span>
            <span className="stat-bubble flex h-9 w-9 items-center justify-center rounded-xl">
              <UserX className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-black text-rose-600">{todayCounts.absent}</p>
          <p className="text-[11px] font-semibold text-slate-400">{todayCounts.leave} on leave</p>
        </div>
        <div className="rounded-2xl p-5 shadow-sm stat-solid maroon">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-400">This Month</span>
            <span className="stat-bubble flex h-9 w-9 items-center justify-center rounded-xl">
              <CalendarDays className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-black text-[#1E293B]">{monthCounts.present ?? 0}</p>
          <p className="text-[11px] font-semibold text-slate-400">
            Present · {monthCounts.absent ?? 0} absent · {monthCounts.leave ?? 0} leave
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-rose-100 bg-white p-1 shadow-sm">
          <button
            onClick={() => setTab('today')}
            className={`rounded-lg px-4 py-1.5 text-xs font-bold transition ${tab === 'today' ? 'bg-[#F2544B] text-white shadow-md shadow-rose-200' : 'text-slate-500 hover:text-slate-800'}`}
          >
            Daily Attendance
          </button>
          <button
            onClick={() => setTab('summary')}
            className={`rounded-lg px-4 py-1.5 text-xs font-bold transition ${tab === 'summary' ? 'bg-[#F2544B] text-white shadow-md shadow-rose-200' : 'text-slate-500 hover:text-slate-800'}`}
          >
            Monthly Summary
          </button>
          <button
            onClick={() => setTab('employees')}
            className={`rounded-lg px-4 py-1.5 text-xs font-bold transition ${tab === 'employees' ? 'bg-[#F2544B] text-white shadow-md shadow-rose-200' : 'text-slate-500 hover:text-slate-800'}`}
          >
            Employees
          </button>
        </div>

        {tab === 'today' && (
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 shadow-sm">
            <CalendarDays className="h-4 w-4 text-[#F2544B]" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="bg-transparent text-xs font-bold text-slate-700 outline-none"
            />
            <button
              onClick={() => setSelectedDate(todayStr())}
              className="rounded-lg bg-rose-50 px-2 py-1 text-[10px] font-bold text-[#F2544B] hover:bg-rose-100"
            >
              Today
            </button>
          </div>
        )}
        {tab === 'summary' && (
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 shadow-sm">
            <CalendarDays className="h-4 w-4 text-[#F2544B]" />
            <input
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="bg-transparent text-xs font-bold text-slate-700 outline-none"
            />
          </div>
        )}
      </div>

      {/* Daily Attendance */}
      {tab === 'today' && (
        <div className="rounded-2xl border border-slate-200/70 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <div>
              <h2 className="text-sm font-black uppercase tracking-wider text-slate-500">Attendance for {selectedDate}</h2>
              <p className="text-[11px] font-semibold text-slate-400">Tap a status to mark and save attendance instantly.</p>
            </div>
            <AttendanceVector className="hidden h-14 w-14 sm:block" />
          </div>
          {activeEmployees.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10">
              <EmptyVector />
              <p className="mt-2 text-sm font-bold text-slate-500">No employees yet</p>
              <p className="text-xs text-slate-400">Add employees to start marking attendance.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-[10px] uppercase tracking-wider text-slate-400">
                    <th className="px-4 py-3 font-black">Employee</th>
                    <th className="px-4 py-3 font-black">Designation</th>
                    <th className="px-4 py-3 font-black">Status</th>
                    <th className="px-4 py-3 text-center font-black">Check In</th>
                    <th className="px-4 py-3 text-center font-black">Check Out</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {activeEmployees.map((emp) => {
                    const rec = recordByEmployee[emp.id]
                    const status = rec?.status
                    const busy = savingId === emp.id
                    return (
                      <tr key={emp.id} className="transition hover:bg-rose-50/40">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2.5">
                            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-rose-100 text-[11px] font-black text-[#F2544B]">
                              {emp.name?.slice(0, 1)?.toUpperCase()}
                            </span>
                            <div>
                              <p className="font-black text-[#1E293B]">{emp.name}</p>
                              <p className="text-[10px] font-semibold text-slate-400">{emp.employee_code}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-slate-600">{emp.designation || '—'}</p>
                          <p className="text-[10px] text-slate-400">{emp.department || ''}</p>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {STATUS_ORDER.map((s) => {
                              const active = status === s
                              return (
                                <button
                                  key={s}
                                  disabled={busy}
                                  onClick={() => markEmployee(emp.id, s)}
                                  className={`rounded-lg border px-2 py-1 text-[10px] font-bold transition disabled:opacity-50 ${
                                    active ? STATUS[s].btn : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300 hover:bg-slate-50'
                                  }`}
                                >
                                  {active && <Check className="mr-0.5 inline h-3 w-3" />}
                                  {STATUS[s].label}
                                </button>
                              )
                            })}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-center font-mono text-[11px] font-semibold text-slate-500">{rec?.check_in || '—'}</td>
                        <td className="px-4 py-3 text-center font-mono text-[11px] font-semibold text-slate-500">{rec?.check_out || '—'}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Monthly Summary */}
      {tab === 'summary' && (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
          <div className="rounded-2xl border border-slate-200/70 bg-white shadow-sm xl:col-span-2">
            <div className="border-b border-slate-100 px-4 py-3">
              <h2 className="text-sm font-black uppercase tracking-wider text-slate-500">Employee Summary · {month}</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-[10px] uppercase tracking-wider text-slate-400">
                    <th className="px-4 py-3 font-black">Employee</th>
                    <th className="px-3 py-3 text-center font-black">Present</th>
                    <th className="px-3 py-3 text-center font-black">Absent</th>
                    <th className="px-3 py-3 text-center font-black">Half Day</th>
                    <th className="px-3 py-3 text-center font-black">Leave</th>
                    <th className="px-4 py-3 font-black">Attendance %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {(summary?.by_employee || []).map((e) => (
                    <tr key={e.id} className="hover:bg-rose-50/40">
                      <td className="px-4 py-3">
                        <p className="font-black text-[#1E293B]">{e.name}</p>
                        <p className="text-[10px] font-semibold text-slate-400">
                          {e.employee_code} · {e.designation || '—'}
                        </p>
                      </td>
                      <td className="px-3 py-3 text-center font-bold text-emerald-600">{e.present}</td>
                      <td className="px-3 py-3 text-center font-bold text-rose-600">{e.absent}</td>
                      <td className="px-3 py-3 text-center font-bold text-rose-600">{e.half_day}</td>
                      <td className="px-3 py-3 text-center font-bold text-sky-600">{e.leave}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="h-2 w-28 overflow-hidden rounded-full bg-slate-100">
                            <div
                              className={`h-full rounded-full ${e.attendance_percent >= 85 ? 'bg-emerald-500' : e.attendance_percent >= 60 ? 'bg-rose-500' : 'bg-rose-500'}`}
                              style={{ width: `${Math.min(100, e.attendance_percent)}%` }}
                            />
                          </div>
                          <span className="text-[11px] font-black text-slate-600">{e.attendance_percent}%</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-black uppercase tracking-wider text-slate-500">Last 7 Days</h2>
              <Clock className="h-4 w-4 text-[#F2544B]" />
            </div>
            <div className="flex h-48 items-end justify-between gap-2">
              {(summary?.trend || []).map((d) => (
                <div key={d.date} className="flex flex-1 flex-col items-center gap-1.5">
                  <div className="flex w-full flex-col items-center justify-end gap-0.5" style={{ height: '150px' }}>
                    <div
                      className="w-full max-w-[26px] rounded-t-md bg-[#F2544B]"
                      style={{ height: `${(d.present / maxTrend) * 100}%`, minHeight: d.present ? '4px' : 0 }}
                      title={`${d.present} present`}
                    />
                    <div
                      className="w-full max-w-[26px] rounded-b-md bg-rose-200"
                      style={{ height: `${(d.absent / maxTrend) * 100}%`, minHeight: d.absent ? '3px' : 0 }}
                      title={`${d.absent} absent`}
                    />
                  </div>
                  <span className="text-[9px] font-bold text-slate-400">{d.label}</span>
                </div>
              ))}
            </div>
            <div className="mt-4 flex items-center gap-4 text-[10px] font-bold text-slate-500">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#F2544B]" /> Present
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-200" /> Absent
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Employees */}
      {tab === 'employees' && (
        <div className="rounded-2xl border border-slate-200/70 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-4 py-3">
            <h2 className="text-sm font-black uppercase tracking-wider text-slate-500">Employees</h2>
          </div>
          {employees.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10">
              <EmptyVector />
              <p className="mt-2 text-sm font-bold text-slate-500">No employees yet</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-[10px] uppercase tracking-wider text-slate-400">
                    <th className="px-4 py-3 font-black">Code</th>
                    <th className="px-4 py-3 font-black">Name</th>
                    <th className="px-4 py-3 font-black">Designation</th>
                    <th className="px-4 py-3 font-black">Department</th>
                    <th className="px-4 py-3 font-black">Phone</th>
                    <th className="px-4 py-3 text-right font-black">Salary</th>
                    <th className="px-4 py-3 font-black">Status</th>
                    <th className="px-4 py-3 text-right font-black">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {employees.map((emp) => (
                    <tr key={emp.id} className="hover:bg-rose-50/40">
                      <td className="px-4 py-3 font-mono font-bold text-slate-500">{emp.employee_code}</td>
                      <td className="px-4 py-3 font-black text-[#1E293B]">{emp.name}</td>
                      <td className="px-4 py-3 text-slate-600">{emp.designation || '—'}</td>
                      <td className="px-4 py-3 text-slate-600">{emp.department || '—'}</td>
                      <td className="px-4 py-3 text-slate-600">{emp.phone || '—'}</td>
                      <td className="px-4 py-3 text-right font-bold text-slate-700">₹{Number(emp.salary || 0).toLocaleString('en-IN')}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-black uppercase ${
                            emp.status === 'active' ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-slate-200 bg-slate-50 text-slate-500'
                          }`}
                        >
                          {emp.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {canEdit && (
                          <button
                            onClick={() => openEmpModal(emp)}
                            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                            title="Edit employee"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                        )}
                        {canDelete && (
                          <button
                            onClick={() => deleteEmployee(emp)}
                            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                            title="Delete employee"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Employee modal */}
      <Modal open={empModal.open} onClose={() => setEmpModal({ open: false, editing: null })} title={empModal.editing ? 'Edit Employee' : 'Add Employee'} size="md">
        <form onSubmit={saveEmployee} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Full Name" required>
              <Input required value={empForm.name} onChange={(e) => setEmpForm({ ...empForm, name: e.target.value })} placeholder="Employee name" />
            </FormField>
            <FormField label="Employee Code">
              <Input value={empForm.employee_code} onChange={(e) => setEmpForm({ ...empForm, employee_code: e.target.value })} placeholder="Auto if empty" />
            </FormField>
            <FormField label="Designation">
              <Input value={empForm.designation} onChange={(e) => setEmpForm({ ...empForm, designation: e.target.value })} placeholder="e.g. Lab Technician" />
            </FormField>
            <FormField label="Department">
              <Select value={empForm.department} onChange={(e) => setEmpForm({ ...empForm, department: e.target.value })}>
                <option value="">Select department</option>
                {['Management', 'Accounts', 'Lab', 'Inventory', 'Sales', 'Front Office', 'Logistics', 'Production'].map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </Select>
            </FormField>
            <FormField label="Phone">
              <Input value={empForm.phone} onChange={(e) => setEmpForm({ ...empForm, phone: e.target.value })} placeholder="Mobile number" />
            </FormField>
            <FormField label="Email">
              <Input type="email" value={empForm.email} onChange={(e) => setEmpForm({ ...empForm, email: e.target.value })} placeholder="Email address" />
            </FormField>
            <FormField label="Join Date">
              <Input type="date" value={empForm.join_date} onChange={(e) => setEmpForm({ ...empForm, join_date: e.target.value })} />
            </FormField>
            <FormField label="Monthly Salary">
              <Input type="number" step="0.01" value={empForm.salary} onChange={(e) => setEmpForm({ ...empForm, salary: e.target.value })} placeholder="0.00" />
            </FormField>
            <FormField label="Status">
              <Select value={empForm.status} onChange={(e) => setEmpForm({ ...empForm, status: e.target.value })}>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </Select>
            </FormField>
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setEmpModal({ open: false, editing: null })}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-[#F2544B] px-4 py-2 text-xs font-bold text-white shadow-md shadow-rose-200 transition hover:bg-[#D94137] disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Employee'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
