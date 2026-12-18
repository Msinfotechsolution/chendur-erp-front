import { useCallback, useEffect, useMemo, useState } from 'react'
import api, { apiErrorMessage } from '../../services/api'
import { useToast } from '../../context/ToastContext'
import { Upload, Image as ImageIcon, X, MoreVertical, Pencil, Trash2, Layers, RefreshCw } from 'lucide-react'
import {
  Button,
  ConfirmDialog,
  DataTable,
  FormField,
  Input,
  Modal,
  PageHeader,
  Pagination,
  Select,
  StatusBadge,
  Textarea,
  ReplaceablePicture,
} from '../../components'

/**
 * Generic CRUD list page for master data.
 * columns: [{ key, label, render?, align? }]
 * fields: [{ name, label, type: text|number|date|email|select|textarea|checkbox, options?, required?, placeholder? }]
 * transforms: { toApi(formData), fromApi(row) }
 */
export default function CrudPage({
  title,
  subtitle,
  endpoint,
  columns,
  fields,
  searchPlaceholder = 'Search…',
  createLabel,
  canCreate = true,
  canEdit = true,
  canDelete = false,
  deleteButtonLabel,
  deleteConfirmTitle,
  deleteConfirmMessage,
  deleteConfirmButton,
  deleteSuccessMessage,
  transformOut = (v) => v,
  transformIn = (v) => v,
  emptyTitle,
  extraActions,
}) {
  const toast = useToast()
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [meta, setMeta] = useState(null)
  const [page, setPage] = useState(1)
  const [perPage, setPerPage] = useState(15)

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({})
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(null)
  const [deleteLoading, setDeleteLoading] = useState(false)
  const [rowMenu, setRowMenu] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.get(endpoint, { params: { search, page, per_page: perPage } })
      const d = res.data
      if (Array.isArray(d)) {
        setRows(d)
        setMeta(null)
      } else {
        setRows(d.data || [])
        setMeta(d)
      }
    } catch (err) {
      toast.error(apiErrorMessage(err, `Failed to load ${title}`))
      setRows([])
      setMeta(null)
    } finally {
      setLoading(false)
    }
  }, [endpoint, search, page, perPage, title, toast])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    setPage(1)
  }, [search])

  function openCreate() {
    setEditing(null)
    const init = {}
    fields.forEach((f) => {
      if (f.default !== undefined) init[f.name] = f.default
      else if (f.type === 'checkbox') init[f.name] = false
      else init[f.name] = ''
    })
    setForm(init)
    setModalOpen(true)
  }

  function openEdit(row) {
    setEditing(row)
    const init = {}
    fields.forEach((f) => {
      const v = row[f.name]
      if (f.type === 'checkbox') init[f.name] = v === true || v === 1 || v === '1'
      else init[f.name] = v ?? (f.default ?? '')
    })
    setForm(transformIn(init, row) || init)
    setModalOpen(true)
  }

  function setField(name, value) {
    setForm((f) => ({ ...f, [name]: value }))
  }

  async function save(e) {
    e.preventDefault()
    const missing = fields.filter((f) => f.required && (form[f.name] === '' || form[f.name] == null))
    if (missing.length > 0) {
      toast.error(`Please fill: ${missing.map((f) => f.label).join(', ')}`)
      return
    }
    setSaving(true)
    try {
      let payload = { ...form }
      fields.forEach((f) => {
        if (f.type === 'number' && payload[f.name] !== '' && payload[f.name] != null) {
          payload[f.name] = Number(payload[f.name])
        }
        if (f.type === 'checkbox') payload[f.name] = payload[f.name] ? 1 : 0
      })
      payload = transformOut(payload, editing) || payload
      // drop empty strings for optional fields? keep as-is; backend nullable
      if (editing) {
        await api.put(`${endpoint}/${editing.id}`, payload)
        toast.success(`${title} updated`)
      } else {
        await api.post(endpoint, payload)
        toast.success(`${title} created`)
      }
      setModalOpen(false)
      load()
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Save failed'))
    } finally {
      setSaving(false)
    }
  }

  async function confirmDelete() {
    if (!deleting) return
    setDeleteLoading(true)
    try {
      const res = await api.delete(`${endpoint}/${deleting.id}`)
      toast.success(res?.data?.message || deleteSuccessMessage || `${title} deleted successfully`)
      setDeleting(null)
      load()
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Delete failed'))
    } finally {
      setDeleteLoading(false)
    }
  }

  const cols = useMemo(
    () =>
      columns.map((c) => ({
        ...c,
        render: c.render
          ? c.render
          : (row) => {
              const v = row[c.key]
              if (c.status) return <StatusBadge status={v} />
              return v ?? '—'
            },
      })),
    [columns],
  )

  const openRowMenu = (e, row) => {
    e.stopPropagation()
    if (rowMenu?.row?.id === row.id) {
      setRowMenu(null)
      return
    }
    const b = e.currentTarget.getBoundingClientRect()
    setRowMenu({ row, top: b.bottom + 6, right: Math.max(8, window.innerWidth - b.right) })
  }

  const actions = {
    alignClass: 'text-right',
    render: (row) => (
      <>
        {extraActions && !canEdit && !canDelete ? extraActions(row) : null}
        {(canEdit || canDelete) && (
          <button
            type="button"
            onClick={(e) => openRowMenu(e, row)}
            title="More actions"
            className="rounded-xl border border-rose-100 bg-white p-2 text-slate-500 transition-colors hover:bg-[#FEF2F2] hover:text-[#B3261E]"
          >
            <MoreVertical className="h-4 w-4" />
          </button>
        )}
      </>
    ),
  }

  return (
    <div className="space-y-4">
      {/* Hero header card */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#B3261E] via-[#D94137] to-[#F2544B] px-5 py-5 sm:px-7 sm:py-6 shadow-[0_12px_35px_rgba(179,38,30,0.25)]">
        <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-white/10" />
        <div className="pointer-events-none absolute -bottom-24 right-24 h-48 w-48 rounded-full bg-[#C99A2E]/25" />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-white ring-1 ring-white/25 backdrop-blur-sm">
              <Layers className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-extrabold uppercase tracking-[0.22em] text-amber-100/90">Chendur Foods · Master Data</p>
              <h1 className="text-2xl font-black tracking-tight text-white">{title}</h1>
              {subtitle && <p className="text-xs font-medium text-rose-50/90">{subtitle}</p>}
            </div>
          </div>
          {canCreate && (
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-1.5 rounded-2xl bg-white px-4 py-2.5 text-xs font-extrabold text-[#B3261E] shadow-lg shadow-black/10 transition hover:-translate-y-0.5 hover:bg-amber-50"
            >
              {createLabel || `New ${title.replace(/s$/, '')}`}
            </button>
          )}
        </div>
      </div>

      {/* Search container card */}
      <div className="flex flex-wrap items-center gap-2 rounded-3xl border border-rose-100/80 bg-white p-4 shadow-[0_4px_25px_rgba(0,0,0,0.03)]">
        <Input
          placeholder={searchPlaceholder}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-xs"
        />
        <button
          type="button"
          onClick={load}
          className="inline-flex items-center gap-1.5 rounded-xl border border-rose-100 bg-white px-3.5 py-2 text-xs font-bold text-slate-600 transition-colors hover:bg-[#FEF2F2] hover:text-[#B3261E]"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Refresh
        </button>
      </div>

      {/* Table container card */}
      <div className="overflow-hidden rounded-3xl border border-rose-100/80 bg-white shadow-[0_4px_25px_rgba(0,0,0,0.03)]">
        <DataTable
          columns={cols}
          rows={rows}
          loading={loading}
          emptyTitle={emptyTitle || `No ${title.toLowerCase()} found`}
          emptyMessage="Try adjusting your search or create a new record."
          actions={actions}
        />
      </div>

      {meta && (
        <div className="rounded-3xl border border-rose-100/80 bg-white px-4 py-2 shadow-[0_4px_25px_rgba(0,0,0,0.03)]">
          <Pagination meta={meta} onPage={setPage} onPerPage={(n) => { setPerPage(n); setPage(1) }} />
        </div>
      )}

      {/* 3-dot row action menu */}
      {rowMenu && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setRowMenu(null)} />
          <div
            className="fixed z-50 w-44 rounded-2xl border border-rose-100 bg-white py-1.5 text-xs shadow-[0_12px_36px_rgba(0,0,0,0.18)]"
            style={{ top: rowMenu.top, right: rowMenu.right }}
          >
            {canEdit && (
              <button
                type="button"
                onClick={() => { const row = rowMenu.row; setRowMenu(null); openEdit(row) }}
                className="flex w-full items-center gap-2 px-3.5 py-2 text-left font-bold text-slate-700 hover:bg-[#FEF2F2]"
              >
                <Pencil className="h-3.5 w-3.5 text-[#F2544B]" /> Edit
              </button>
            )}
            {canDelete && (
              <button
                type="button"
                onClick={() => { const row = rowMenu.row; setRowMenu(null); setDeleting(row) }}
                className="flex w-full items-center gap-2 px-3.5 py-2 text-left font-bold text-red-600 hover:bg-red-50"
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete
              </button>
            )}
            {extraActions?.(rowMenu.row)}
          </div>
        </>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit ${title}` : `New ${title}`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={save} loading={saving} form="crud-form">
              Save
            </Button>
          </>
        }
      >
        <form id="crud-form" onSubmit={save} className="grid gap-3 sm:grid-cols-2">
          {fields.map((f) => {
            const common = {
              id: `f-${f.name}`,
              value: form[f.name] ?? '',
              onChange: (e) =>
                setField(f.name, f.type === 'checkbox' ? e.target.checked : e.target.value),
              disabled: f.disabled || (f.disabledOnEdit && editing),
            }
            if (f.type === 'select') {
              return (
                <FormField key={f.name} label={f.label} required={f.required} className={f.full ? 'sm:col-span-2' : ''}>
                  <Select {...common}>
                    <option value="">{f.placeholder || 'Select…'}</option>
                    {(f.options || []).map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </Select>
                </FormField>
              )
            }
            if (f.type === 'textarea') {
              return (
                <FormField key={f.name} label={f.label} required={f.required} className="sm:col-span-2">
                  <Textarea {...common} rows={f.rows || 3} placeholder={f.placeholder} />
                </FormField>
              )
            }
            if (f.type === 'checkbox') {
              return (
                <label key={f.name} className="mt-6 inline-flex items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={Boolean(form[f.name])}
                    onChange={(e) => setField(f.name, e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300"
                    disabled={f.disabled}
                  />
                  {f.label}
                </label>
              )
            }
            if (f.type === 'image') {
              return (
                <div key={f.name} className={f.full ? 'sm:col-span-2' : ''}>
                  <ReplaceablePicture
                    label={f.label}
                    sublabel={f.sublabel}
                    value={form[f.name] || ''}
                    onChange={(val) => setField(f.name, val)}
                    presets={f.presets}
                    darkBg={f.name.includes('transparent') || f.name.includes('signature')}
                    aspectRatio={f.aspectRatio || (f.name.includes('signature') ? 'signature' : f.name.includes('banner') ? 'banner' : 'logo')}
                    required={f.required}
                  />
                </div>
              )
            }
            return (
              <FormField key={f.name} label={f.label} required={f.required} className={f.full ? 'sm:col-span-2' : ''}>
                <Input
                  {...common}
                  type={f.type || 'text'}
                  placeholder={f.placeholder}
                  step={f.step}
                />
              </FormField>
            )
          })}
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        title={deleteConfirmTitle || `Delete ${title}`}
        message={
          typeof deleteConfirmMessage === 'function'
            ? deleteConfirmMessage(deleting)
            : deleteConfirmMessage ||
              `Are you sure you want to delete this ${title.toLowerCase()}? This action cannot be undone.`
        }
        confirmText={deleteConfirmButton || 'Delete'}
        danger
        loading={deleteLoading}
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  )
}
