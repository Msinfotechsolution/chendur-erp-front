import React, { useEffect, useMemo, useState } from 'react'
import api, { apiErrorMessage } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import {
  FolderKanban,
  Plus,
  Clock,
  CheckCircle2,
  ListTodo,
  Pencil,
  Trash2,
  CalendarDays,
  User,
  X,
  Timer,
  TrendingUp,
} from 'lucide-react'

const card = 'rounded-3xl border border-slate-200/70 bg-white shadow-sm shadow-slate-200/40'

const statusStyles = {
  active: 'bg-rose-50 text-[#F2544B]',
  on_hold: 'bg-rose-50 text-rose-700',
  completed: 'bg-emerald-50 text-emerald-700',
}
const taskStatusStyles = {
  todo: 'bg-slate-100 text-slate-600',
  in_progress: 'bg-rose-50 text-[#F2544B]',
  review: 'bg-rose-50 text-rose-700',
  done: 'bg-emerald-50 text-emerald-700',
}
const priorityStyles = {
  low: 'bg-slate-100 text-slate-600',
  medium: 'bg-rose-50 text-rose-700',
  high: 'bg-rose-50 text-[#F2544B]',
}

const labelCls = 'text-[10px] font-bold uppercase tracking-wider text-slate-400'
const inputCls =
  'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 placeholder:text-slate-400 focus:border-[#F2544B] focus:outline-none'

function Empty({ text }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-rose-200 bg-rose-50/30 py-10 text-center">
      <FolderKanban className="h-6 w-6 text-rose-300" />
      <p className="mt-2 text-xs font-semibold text-slate-500">{text}</p>
    </div>
  )
}

export default function Projects() {
  const { can } = useAuth()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')
  const [tab, setTab] = useState('projects')
  const [projects, setProjects] = useState([])
  const [tasks, setTasks] = useState([])
  const [timesheets, setTimesheets] = useState([])
  const [summary, setSummary] = useState({})
  const [employees, setEmployees] = useState([])
  const [taskFilter, setTaskFilter] = useState('all')
  const [timesheetFilter, setTimesheetFilter] = useState('all')

  const [projectModal, setProjectModal] = useState(null)
  const [taskModal, setTaskModal] = useState(null)
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState('')
  const [tsForm, setTsForm] = useState({
    project_id: '',
    task_id: '',
    employee_id: '',
    work_date: new Date().toISOString().slice(0, 10),
    hours: '',
    description: '',
  })

  const flash = (msg) => {
    setToast(msg)
    setTimeout(() => setToast(''), 2500)
  }

  const loadAll = async () => {
    setError('')
    try {
      const [list, sum] = await Promise.all([api.get('/projects'), api.get('/projects/summary')])
      const d = list?.data?.data || {}
      setProjects(d.projects || [])
      setTasks(d.tasks || [])
      setTimesheets(d.timesheets || [])
      setSummary(sum?.data?.data || {})
    } catch (err) {
      setError(apiErrorMessage(err, 'Failed to load projects'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAll()
    api
      .get('/employees', { params: { status: 'active' } })
      .then((res) => setEmployees(res?.data?.data || []))
      .catch(() => setEmployees([]))
  }, [])

  const projectName = (id) => projects.find((p) => Number(p.id) === Number(id))?.name || '—'
  const projectTasks = useMemo(
    () => tasks.filter((t) => Number(t.project_id) === Number(tsForm.project_id)),
    [tasks, tsForm.project_id],
  )
  const filteredTasks = useMemo(
    () => tasks.filter((t) => taskFilter === 'all' || Number(t.project_id) === Number(taskFilter)),
    [tasks, taskFilter],
  )
  const filteredTimesheets = useMemo(
    () => timesheets.filter((t) => timesheetFilter === 'all' || Number(t.project_id) === Number(timesheetFilter)),
    [timesheets, timesheetFilter],
  )

  // ---------- Project actions ----------
  const openProject = (project = null) => {
    setFormError('')
    setProjectModal(
      project
        ? { ...project, allocated_hours: project.allocated_hours ?? 0, start_date: project.start_date || '', end_date: project.end_date || '' }
        : {
            name: '',
            description: '',
            manager_name: '',
            start_date: '',
            end_date: '',
            allocated_hours: '',
            status: 'active',
            priority: 'medium',
          },
    )
  }

  const saveProject = async (e) => {
    e.preventDefault()
    setBusy(true)
    setFormError('')
    try {
      const payload = {
        name: projectModal.name,
        description: projectModal.description || null,
        manager_name: projectModal.manager_name || null,
        start_date: projectModal.start_date || null,
        end_date: projectModal.end_date || null,
        allocated_hours: Number(projectModal.allocated_hours || 0),
        status: projectModal.status || 'active',
        priority: projectModal.priority || 'medium',
      }
      if (projectModal.id) await api.patch(`/projects/${projectModal.id}`, payload)
      else await api.post('/projects', payload)
      setProjectModal(null)
      flash(projectModal.id ? 'Project updated' : 'Project created')
      await loadAll()
    } catch (err) {
      setFormError(apiErrorMessage(err, 'Could not save project'))
    } finally {
      setBusy(false)
    }
  }

  const removeProject = async (p) => {
    if (!window.confirm(`Delete project "${p.name}" and all its tasks and timesheets?`)) return
    try {
      await api.delete(`/projects/${p.id}`)
      flash('Project deleted')
      await loadAll()
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not delete project'))
    }
  }

  // ---------- Task actions ----------
  const openTask = (task = null, projectId = '') => {
    setFormError('')
    setTaskModal(
      task
        ? { ...task, deadline: task.deadline || '', allocated_hours: task.allocated_hours ?? 0 }
        : {
            project_id: projectId || projects[0]?.id || '',
            title: '',
            description: '',
            assigned_to: '',
            priority: 'medium',
            status: 'todo',
            deadline: '',
            allocated_hours: '',
          },
    )
  }

  const saveTask = async (e) => {
    e.preventDefault()
    setBusy(true)
    setFormError('')
    try {
      const payload = {
        project_id: Number(taskModal.project_id),
        title: taskModal.title,
        description: taskModal.description || null,
        assigned_to: taskModal.assigned_to || null,
        priority: taskModal.priority || 'medium',
        status: taskModal.status || 'todo',
        deadline: taskModal.deadline || null,
        allocated_hours: Number(taskModal.allocated_hours || 0),
      }
      if (taskModal.id) await api.patch(`/project-tasks/${taskModal.id}`, payload)
      else await api.post('/project-tasks', payload)
      setTaskModal(null)
      flash(taskModal.id ? 'Task updated' : 'Task created')
      await loadAll()
    } catch (err) {
      setFormError(apiErrorMessage(err, 'Could not save task'))
    } finally {
      setBusy(false)
    }
  }

  const changeTaskStatus = async (task, status) => {
    try {
      await api.patch(`/project-tasks/${task.id}`, { status })
      setTasks((prev) => prev.map((t) => (Number(t.id) === Number(task.id) ? { ...t, status } : t)))
      flash('Task status updated')
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not update task'))
    }
  }

  const removeTask = async (task) => {
    if (!window.confirm(`Delete task "${task.title}"?`)) return
    try {
      await api.delete(`/project-tasks/${task.id}`)
      flash('Task deleted')
      await loadAll()
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not delete task'))
    }
  }

  // ---------- Timesheet actions ----------
  const addTimesheet = async (e) => {
    e.preventDefault()
    setFormError('')
    if (!tsForm.project_id || !tsForm.hours) {
      setFormError('Pick a project and enter hours.')
      return
    }
    setBusy(true)
    try {
      await api.post('/timesheets', {
        project_id: Number(tsForm.project_id),
        task_id: tsForm.task_id ? Number(tsForm.task_id) : null,
        employee_id: tsForm.employee_id ? Number(tsForm.employee_id) : null,
        work_date: tsForm.work_date,
        hours: Number(tsForm.hours),
        description: tsForm.description || null,
      })
      setTsForm({ ...tsForm, task_id: '', hours: '', description: '' })
      flash('Hours logged')
      await loadAll()
    } catch (err) {
      setFormError(apiErrorMessage(err, 'Could not log hours'))
    } finally {
      setBusy(false)
    }
  }

  const removeTimesheet = async (ts) => {
    if (!window.confirm('Delete this timesheet entry?')) return
    try {
      await api.delete(`/timesheets/${ts.id}`)
      flash('Timesheet deleted')
      await loadAll()
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not delete timesheet'))
    }
  }

  const canCreate = can('projects.create')
  const canEdit = can('projects.edit')
  const canDelete = can('projects.delete')

  const tabs = [
    { id: 'projects', label: 'Projects', count: projects.length },
    { id: 'tasks', label: 'Tasks', count: tasks.length },
    { id: 'timesheets', label: 'Timesheets', count: timesheets.length },
  ]

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-rose-400">Operations</p>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Projects & Timesheets</h1>
          <p className="text-xs text-slate-500">Plan projects, track tasks and log team hours.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canCreate && (
            <button
              onClick={() => openProject()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#F2544B] px-4 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-[#D94137] transition-colors cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              New Project
            </button>
          )}
          {canCreate && (
            <button
              onClick={() => openTask(null, taskFilter !== 'all' ? taskFilter : '')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-4 py-2.5 text-xs font-bold text-[#F2544B] hover:bg-rose-50 transition-colors cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              New Task
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
          {error}
        </div>
      )}
      {toast && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-700">
          {toast}
        </div>
      )}

      {/* Summary cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className={`${card} stat-solid red p-4`}>
          <div className="flex items-center justify-between">
            <span className={labelCls}>Active projects</span>
            <FolderKanban className="h-4 w-4 text-[#F2544B]" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">{summary.active_projects ?? 0}</p>
          <p className="text-[11px] text-slate-400">{summary.total_projects ?? 0} total</p>
        </div>
        <div className={`${card} stat-solid deep p-4`}>
          <div className="flex items-center justify-between">
            <span className={labelCls}>Logged hours</span>
            <Clock className="h-4 w-4 text-[#F2544B]" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">{Number(summary.logged_hours ?? 0).toFixed(1)} h</p>
          <p className="text-[11px] text-slate-400">of {Number(summary.allocated_hours ?? 0).toFixed(1)} h planned</p>
        </div>
        <div className={`${card} stat-solid gold p-4`}>
          <div className="flex items-center justify-between">
            <span className={labelCls}>Open tasks</span>
            <ListTodo className="h-4 w-4 text-[#F2544B]" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">{summary.pending_tasks ?? 0}</p>
          <p className="text-[11px] text-slate-400">{summary.done_tasks ?? 0} done</p>
        </div>
        <div className={`${card} stat-solid maroon p-4`}>
          <div className="flex items-center justify-between">
            <span className={labelCls}>Overdue tasks</span>
            <Timer className="h-4 w-4 text-[#F2544B]" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">{summary.overdue_tasks ?? 0}</p>
          <p className="text-[11px] text-slate-400">{Number(summary.today_hours ?? 0).toFixed(1)} h logged today</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition-colors cursor-pointer ${
              tab === t.id
                ? 'bg-[#F2544B] text-white shadow-sm'
                : 'border border-slate-200 bg-white text-slate-600 hover:border-rose-200 hover:text-[#F2544B]'
            }`}
          >
            {t.label}
            <span className={`rounded-full px-1.5 py-0.5 text-[10px] ${tab === t.id ? 'bg-white/20' : 'bg-slate-100'}`}>
              {t.count}
            </span>
          </button>
        ))}
      </div>

      {loading ? (
        <div className="py-10 text-center text-xs text-slate-400">Loading projects...</div>
      ) : tab === 'projects' ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {projects.length === 0 ? (
            <div className="lg:col-span-2">
              <Empty text="No projects yet. Create your first project." />
            </div>
          ) : (
            projects.map((p) => (
              <div key={p.id} className={`${card} p-5`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-extrabold text-slate-900">{p.name}</h3>
                    <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-500">{p.description || 'No description'}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    {canEdit && (
                      <button
                        onClick={() => openProject(p)}
                        title="Edit project"
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-[#F2544B] cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                    )}
                    {canDelete && (
                      <button
                        onClick={() => removeProject(p)}
                        title="Delete project"
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <span className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold capitalize ${statusStyles[p.status] || statusStyles.active}`}>
                    {String(p.status || 'active').replace('_', ' ')}
                  </span>
                  <span className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold capitalize ${priorityStyles[p.priority] || priorityStyles.medium}`}>
                    {p.priority || 'medium'} priority
                  </span>
                  {p.manager_name && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-50 px-2.5 py-1 text-[10px] font-semibold text-slate-500">
                      <User className="h-3 w-3" />
                      {p.manager_name}
                    </span>
                  )}
                </div>

                <div className="mt-4">
                  <div className="flex items-center justify-between text-[11px] font-semibold">
                    <span className="text-slate-500">
                      {Number(p.spent_hours ?? 0).toFixed(1)} h logged / {Number(p.allocated_hours ?? 0).toFixed(1)} h planned
                    </span>
                    <span className="text-[#F2544B]">{p.progress ?? 0}%</span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-rose-100">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#F2544B] to-[#FF8A73]"
                      style={{ width: `${Math.min(100, Math.max(0, p.progress || 0))}%` }}
                    />
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays className="h-3.5 w-3.5 text-[#F2544B]" />
                    {p.start_date || '—'} → {p.end_date || '—'}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#F2544B]" />
                    {p.done_tasks ?? 0}/{p.tasks_count ?? 0} tasks done
                  </span>
                  <button
                    onClick={() => {
                      setTaskFilter(String(p.id))
                      setTab('tasks')
                    }}
                    className="font-bold text-[#F2544B] hover:underline cursor-pointer"
                  >
                    Open tasks →
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      ) : tab === 'tasks' ? (
        <div className={`${card} p-5`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold text-slate-900">Tasks</h2>
            <select
              value={taskFilter}
              onChange={(e) => setTaskFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 focus:border-[#F2544B] focus:outline-none"
            >
              <option value="all">All projects</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          {filteredTasks.length === 0 ? (
            <div className="mt-4">
              <Empty text="No tasks found." />
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    <th className="py-2 pr-3">Task</th>
                    <th className="py-2 pr-3">Project</th>
                    <th className="py-2 pr-3">Assigned</th>
                    <th className="py-2 pr-3">Deadline</th>
                    <th className="py-2 pr-3">Hours</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {filteredTasks.map((t) => (
                    <tr key={t.id} className="hover:bg-rose-50/30">
                      <td className="py-2.5 pr-3">
                        <p className="font-bold text-slate-800">{t.title}</p>
                        <span className={`mt-0.5 inline-block rounded-full px-2 py-0.5 text-[9px] font-extrabold capitalize ${priorityStyles[t.priority] || priorityStyles.medium}`}>
                          {t.priority || 'medium'}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3 text-slate-600">{t.project?.name || projectName(t.project_id)}</td>
                      <td className="py-2.5 pr-3 text-slate-600">{t.assigned_to || '—'}</td>
                      <td className="py-2.5 pr-3 text-slate-600">{t.deadline || '—'}</td>
                      <td className="py-2.5 pr-3 font-semibold text-slate-700">
                        {Number(t.spent_hours ?? 0).toFixed(1)} / {Number(t.allocated_hours ?? 0).toFixed(1)} h
                      </td>
                      <td className="py-2.5 pr-3">
                        {canEdit ? (
                          <select
                            value={t.status || 'todo'}
                            onChange={(e) => changeTaskStatus(t, e.target.value)}
                            className={`rounded-full border-0 px-2.5 py-1 text-[10px] font-extrabold capitalize focus:outline-none cursor-pointer ${taskStatusStyles[t.status] || taskStatusStyles.todo}`}
                          >
                            <option value="todo">Todo</option>
                            <option value="in_progress">In progress</option>
                            <option value="review">Review</option>
                            <option value="done">Done</option>
                          </select>
                        ) : (
                          <span className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold capitalize ${taskStatusStyles[t.status] || taskStatusStyles.todo}`}>
                            {String(t.status || 'todo').replace('_', ' ')}
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          {canEdit && (
                            <button
                              onClick={() => openTask(t)}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-[#F2544B] cursor-pointer"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                          )}
                          {canDelete && (
                            <button
                              onClick={() => removeTask(t)}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
          {/* Log hours form */}
          <div className={`${card} p-5`}>
            <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-slate-900">
              <Timer className="h-4 w-4 text-[#F2544B]" />
              Log hours
            </h2>
            {!canCreate ? (
              <p className="mt-3 text-xs text-slate-400">You do not have permission to add timesheets.</p>
            ) : projects.length === 0 ? (
              <p className="mt-3 text-xs text-slate-400">Create a project first.</p>
            ) : (
              <form onSubmit={addTimesheet} className="mt-3 space-y-3">
                <div>
                  <label className={labelCls}>Project</label>
                  <select
                    value={tsForm.project_id}
                    onChange={(e) => setTsForm({ ...tsForm, project_id: e.target.value, task_id: '' })}
                    className={`${inputCls} mt-1`}
                    required
                  >
                    <option value="">Select project</option>
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Task (optional)</label>
                  <select
                    value={tsForm.task_id}
                    onChange={(e) => setTsForm({ ...tsForm, task_id: e.target.value })}
                    className={`${inputCls} mt-1`}
                  >
                    <option value="">No task</option>
                    {projectTasks.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className={labelCls}>Employee</label>
                    <select
                      value={tsForm.employee_id}
                      onChange={(e) => setTsForm({ ...tsForm, employee_id: e.target.value })}
                      className={`${inputCls} mt-1`}
                    >
                      <option value="">Select</option>
                      {employees.map((emp) => (
                        <option key={emp.id} value={emp.id}>
                          {emp.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={labelCls}>Hours</label>
                    <input
                      type="number"
                      min="0.1"
                      max="24"
                      step="0.25"
                      value={tsForm.hours}
                      onChange={(e) => setTsForm({ ...tsForm, hours: e.target.value })}
                      className={`${inputCls} mt-1`}
                      placeholder="e.g. 2.5"
                      required
                    />
                  </div>
                </div>
                <div>
                  <label className={labelCls}>Date</label>
                  <input
                    type="date"
                    value={tsForm.work_date}
                    onChange={(e) => setTsForm({ ...tsForm, work_date: e.target.value })}
                    className={`${inputCls} mt-1`}
                    required
                  />
                </div>
                <div>
                  <label className={labelCls}>Note</label>
                  <input
                    type="text"
                    value={tsForm.description}
                    onChange={(e) => setTsForm({ ...tsForm, description: e.target.value })}
                    className={`${inputCls} mt-1`}
                    placeholder="Work summary"
                  />
                </div>
                {formError && <p className="text-[11px] font-semibold text-rose-600">{formError}</p>}
                <button
                  type="submit"
                  disabled={busy}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#F2544B] px-3 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-[#D94137] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  {busy ? 'Saving...' : 'Add timesheet'}
                </button>
              </form>
            )}
          </div>

          {/* Timesheet list */}
          <div className={`${card} p-5 xl:col-span-2`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-extrabold text-slate-900">Recent timesheets</h2>
              <select
                value={timesheetFilter}
                onChange={(e) => setTimesheetFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 focus:border-[#F2544B] focus:outline-none"
              >
                <option value="all">All projects</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            {filteredTimesheets.length === 0 ? (
              <div className="mt-4">
                <Empty text="No hours logged yet." />
              </div>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      <th className="py-2 pr-3">Date</th>
                      <th className="py-2 pr-3">Project / Task</th>
                      <th className="py-2 pr-3">Employee</th>
                      <th className="py-2 pr-3">Note</th>
                      <th className="py-2 pr-3 text-right">Hours</th>
                      {canDelete && <th className="py-2 text-right">Action</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {filteredTimesheets.map((ts) => (
                      <tr key={ts.id} className="hover:bg-rose-50/30">
                        <td className="py-2.5 pr-3 font-semibold text-slate-700">{ts.work_date}</td>
                        <td className="py-2.5 pr-3">
                          <p className="font-bold text-slate-800">{ts.project?.name || projectName(ts.project_id)}</p>
                          {ts.task?.title && <p className="text-[10px] text-slate-400">{ts.task.title}</p>}
                        </td>
                        <td className="py-2.5 pr-3 text-slate-600">{ts.employee?.name || '—'}</td>
                        <td className="max-w-[180px] truncate py-2.5 pr-3 text-slate-500">{ts.description || '—'}</td>
                        <td className="py-2.5 pr-3 text-right font-extrabold text-[#F2544B]">{Number(ts.hours ?? 0).toFixed(2)} h</td>
                        {canDelete && (
                          <td className="py-2.5 text-right">
                            <button
                              onClick={() => removeTimesheet(ts)}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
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
          </div>
        </div>
      )}

      {/* Project modal */}
      {projectModal && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/50 p-4 pt-10"
          onClick={(e) => e.target === e.currentTarget && setProjectModal(null)}
        >
          <div className="w-full max-w-xl rounded-3xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-rose-100 px-5 py-3.5">
              <h3 className="text-sm font-extrabold text-slate-900">{projectModal.id ? 'Edit Project' : 'New Project'}</h3>
              <button onClick={() => setProjectModal(null)} className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={saveProject} className="space-y-3 p-5">
              <div>
                <label className={labelCls}>Project name</label>
                <input
                  value={projectModal.name}
                  onChange={(e) => setProjectModal({ ...projectModal, name: e.target.value })}
                  className={`${inputCls} mt-1`}
                  required
                />
              </div>
              <div>
                <label className={labelCls}>Description</label>
                <textarea
                  value={projectModal.description || ''}
                  onChange={(e) => setProjectModal({ ...projectModal, description: e.target.value })}
                  className={`${inputCls} mt-1`}
                  rows={2}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Manager</label>
                  <input
                    value={projectModal.manager_name || ''}
                    onChange={(e) => setProjectModal({ ...projectModal, manager_name: e.target.value })}
                    className={`${inputCls} mt-1`}
                  />
                </div>
                <div>
                  <label className={labelCls}>Planned hours</label>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={projectModal.allocated_hours ?? ''}
                    onChange={(e) => setProjectModal({ ...projectModal, allocated_hours: e.target.value })}
                    className={`${inputCls} mt-1`}
                  />
                </div>
                <div>
                  <label className={labelCls}>Start date</label>
                  <input
                    type="date"
                    value={projectModal.start_date || ''}
                    onChange={(e) => setProjectModal({ ...projectModal, start_date: e.target.value })}
                    className={`${inputCls} mt-1`}
                  />
                </div>
                <div>
                  <label className={labelCls}>End date</label>
                  <input
                    type="date"
                    value={projectModal.end_date || ''}
                    onChange={(e) => setProjectModal({ ...projectModal, end_date: e.target.value })}
                    className={`${inputCls} mt-1`}
                  />
                </div>
                <div>
                  <label className={labelCls}>Status</label>
                  <select
                    value={projectModal.status || 'active'}
                    onChange={(e) => setProjectModal({ ...projectModal, status: e.target.value })}
                    className={`${inputCls} mt-1`}
                  >
                    <option value="active">Active</option>
                    <option value="on_hold">On hold</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Priority</label>
                  <select
                    value={projectModal.priority || 'medium'}
                    onChange={(e) => setProjectModal({ ...projectModal, priority: e.target.value })}
                    className={`${inputCls} mt-1`}
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
              </div>
              {formError && <p className="text-[11px] font-semibold text-rose-600">{formError}</p>}
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setProjectModal(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-xl bg-[#F2544B] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#D94137] disabled:opacity-60 cursor-pointer"
                >
                  {busy ? 'Saving...' : 'Save project'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Task modal */}
      {taskModal && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/50 p-4 pt-10"
          onClick={(e) => e.target === e.currentTarget && setTaskModal(null)}
        >
          <div className="w-full max-w-xl rounded-3xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-rose-100 px-5 py-3.5">
              <h3 className="text-sm font-extrabold text-slate-900">{taskModal.id ? 'Edit Task' : 'New Task'}</h3>
              <button onClick={() => setTaskModal(null)} className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={saveTask} className="space-y-3 p-5">
              <div>
                <label className={labelCls}>Project</label>
                <select
                  value={taskModal.project_id || ''}
                  onChange={(e) => setTaskModal({ ...taskModal, project_id: e.target.value })}
                  className={`${inputCls} mt-1`}
                  required
                >
                  <option value="">Select project</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelCls}>Task title</label>
                <input
                  value={taskModal.title}
                  onChange={(e) => setTaskModal({ ...taskModal, title: e.target.value })}
                  className={`${inputCls} mt-1`}
                  required
                />
              </div>
              <div>
                <label className={labelCls}>Description</label>
                <textarea
                  value={taskModal.description || ''}
                  onChange={(e) => setTaskModal({ ...taskModal, description: e.target.value })}
                  className={`${inputCls} mt-1`}
                  rows={2}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Assigned to</label>
                  <input
                    value={taskModal.assigned_to || ''}
                    onChange={(e) => setTaskModal({ ...taskModal, assigned_to: e.target.value })}
                    className={`${inputCls} mt-1`}
                  />
                </div>
                <div>
                  <label className={labelCls}>Allocated hours</label>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={taskModal.allocated_hours ?? ''}
                    onChange={(e) => setTaskModal({ ...taskModal, allocated_hours: e.target.value })}
                    className={`${inputCls} mt-1`}
                  />
                </div>
                <div>
                  <label className={labelCls}>Deadline</label>
                  <input
                    type="date"
                    value={taskModal.deadline || ''}
                    onChange={(e) => setTaskModal({ ...taskModal, deadline: e.target.value })}
                    className={`${inputCls} mt-1`}
                  />
                </div>
                <div>
                  <label className={labelCls}>Priority</label>
                  <select
                    value={taskModal.priority || 'medium'}
                    onChange={(e) => setTaskModal({ ...taskModal, priority: e.target.value })}
                    className={`${inputCls} mt-1`}
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Status</label>
                  <select
                    value={taskModal.status || 'todo'}
                    onChange={(e) => setTaskModal({ ...taskModal, status: e.target.value })}
                    className={`${inputCls} mt-1`}
                  >
                    <option value="todo">Todo</option>
                    <option value="in_progress">In progress</option>
                    <option value="review">Review</option>
                    <option value="done">Done</option>
                  </select>
                </div>
              </div>
              {formError && <p className="text-[11px] font-semibold text-rose-600">{formError}</p>}
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setTaskModal(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-xl bg-[#F2544B] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#D94137] disabled:opacity-60 cursor-pointer"
                >
                  {busy ? 'Saving...' : 'Save task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
