import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { apiErrorMessage } from '../../services/api'
import {
  Plus,
  Search,
  Users2,
  Edit2,
  Trash2,
  BookOpen,
  Phone,
  Mail,
  Building,
  CreditCard,
  Loader2,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react'
import { Modal, PageSpinner, StatusBadge, ConfirmDialog, Button } from '../../components'
import { extractList } from '../../utils/helpers'

export default function Vendors() {
  const [vendors, setVendors] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('active')
  const [statusNotification, setStatusNotification] = useState(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingVendor, setEditingVendor] = useState(null)
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
  const [vendorToDelete, setVendorToDelete] = useState(null)
  const [deactivatingId, setDeactivatingId] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState(null)
  const [formErrors, setFormErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [lookingUpGst, setLookingUpGst] = useState(false)
  const [gstFeedback, setGstFeedback] = useState('')

  const [formData, setFormData] = useState({
    vendor_name: '',
    business_name: '',
    address: '',
    city: '',
    district: '',
    state: 'Tamil Nadu',
    pincode: '',
    gstin: '',
    pan: '',
    phone: '',
    email: '',
    contact_person: '',
    bank_name: '',
    account_number: '',
    ifsc: '',
    opening_balance: 0,
    party_type: 'both',
    status: 'active',
  })

  const fetchVendors = async () => {
    setLoading(true)
    try {
      const res = await api.get('/vendors', {
        params: {
          search: search || undefined,
          status: statusFilter || undefined,
        },
      })
      setVendors(extractList(res))
    } catch (err) {
      console.error(err)
      setVendors([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchVendors()
  }, [search, statusFilter])

  const openCreateModal = () => {
    setEditingVendor(null)
    setFormData({
      vendor_name: '',
      business_name: '',
      address: '',
      city: '',
      district: '',
      state: 'Tamil Nadu',
      pincode: '',
      gstin: '',
      pan: '',
      phone: '',
      email: '',
      contact_person: '',
      bank_name: '',
      account_number: '',
      ifsc: '',
      opening_balance: 0,
      party_type: 'both',
      status: 'active',
    })
    setFormErrors({})
    setGstFeedback('')
    setModalOpen(true)
  }

  const openEditModal = (vendor) => {
    setEditingVendor(vendor)
    setFormData({
      vendor_name: vendor.vendor_name || '',
      business_name: vendor.business_name || '',
      address: vendor.address || '',
      city: vendor.city || '',
      district: vendor.district || '',
      state: vendor.state || 'Tamil Nadu',
      pincode: vendor.pincode || '',
      gstin: vendor.gstin || '',
      pan: vendor.pan || '',
      phone: vendor.phone || '',
      email: vendor.email || '',
      contact_person: vendor.contact_person || '',
      bank_name: vendor.bank_name || '',
      account_number: vendor.account_number || '',
      ifsc: vendor.ifsc || '',
      opening_balance: vendor.opening_balance || 0,
      party_type: vendor.party_type || 'both',
      status: vendor.status || 'active',
    })
    setFormErrors({})
    setGstFeedback('')
    setModalOpen(true)
  }

  const handleGstinLookup = async () => {
    const gstin = formData.gstin.trim()
    if (!gstin || gstin.length < 15) {
      setGstFeedback('Please enter a full 15-character GSTIN.')
      return
    }

    setLookingUpGst(true)
    setGstFeedback('')

    try {
      const res = await api.post('/vendors/lookup-gstin', { gstin })
      const data = res.data.data
      if (data) {
        setFormData((prev) => ({
          ...prev,
          vendor_name: data.legal_name || prev.vendor_name,
          business_name: data.trade_name || prev.business_name,
          pan: data.pan || prev.pan,
          state: data.state || prev.state,
          city: data.city || prev.city,
          address: data.address ? data.address.trim() : prev.address,
          pincode: data.pincode || prev.pincode,
        }))
        setGstFeedback(
          data.legal_name
            ? `GSTIN verified! Loaded legal details from ${data.api_source}.`
            : `Parsed PAN: ${data.pan} & State: ${data.state}`,
        )
      }
    } catch (err) {
      setGstFeedback('Could not verify online. You may enter vendor details manually.')
    } finally {
      setLookingUpGst(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setFormErrors({})

    try {
      if (editingVendor) {
        await api.put(`/vendors/${editingVendor.id}`, formData)
      } else {
        await api.post('/vendors', formData)
      }
      setModalOpen(false)
      fetchVendors()
    } catch (err) {
      if (err.response?.data?.errors) {
        setFormErrors(err.response.data.errors)
      } else {
        alert(apiErrorMessage(err, 'Failed to save vendor'))
      }
    } finally {
      setSaving(false)
    }
  }

  const handleToggleStatus = async (vendor, newStatus = null) => {
    if (!vendor) return
    const targetStatus = newStatus || (vendor.status === 'active' ? 'inactive' : 'active')
    const actionLabel = targetStatus === 'inactive' ? 'deactivate' : 'activate'

    const confirmMsg =
      targetStatus === 'inactive'
        ? `Are you sure you want to deactivate "${vendor.vendor_name}"?\n\nWhen inactive, this vendor and all related transactions (Settlements, Inwards, Outwards, Debit Notes, and Reports) will be hidden from active views.`
        : `Are you sure you want to activate "${vendor.vendor_name}"?\n\nThis vendor and their records will become visible again across all screens.`

    if (!window.confirm(confirmMsg)) {
      return
    }

    setDeactivatingId(vendor.id)
    try {
      await api.patch(`/vendors/${vendor.id}/status`, { status: targetStatus })
      await fetchVendors()
      setStatusNotification({
        type: 'success',
        message:
          targetStatus === 'inactive'
            ? `Vendor "${vendor.vendor_name}" is now Inactive and hidden. To view, switch to "Inactive Vendors (Hidden)".`
            : `Vendor "${vendor.vendor_name}" has been Re-activated and is visible.`,
      })
    } catch (err) {
      alert(apiErrorMessage(err, `Failed to ${actionLabel} vendor`))
    } finally {
      setDeactivatingId(null)
    }
  }

  const handleDirectDeactivate = async (vendor) => {
    if (!vendor) return
    setDeactivatingId(vendor.id)
    try {
      await api.patch(`/vendors/${vendor.id}/status`, { status: 'inactive' })
      setDeleteConfirmOpen(false)
      setVendorToDelete(null)
      setDeleteError(null)
      await fetchVendors()
      setStatusNotification({
        type: 'success',
        message: `Vendor "${vendor.vendor_name}" (${vendor.vendor_code}) has been set to Inactive. All linked records are hidden.`,
      })
    } catch (err) {
      alert(apiErrorMessage(err, 'Failed to set vendor inactive'))
    } finally {
      setDeactivatingId(null)
    }
  }

  const handleDelete = async () => {
    if (!vendorToDelete) return
    setDeleting(true)
    setDeleteError(null)
    try {
      await api.delete(`/vendors/${vendorToDelete.id}`)
      setDeleteConfirmOpen(false)
      setVendorToDelete(null)
      fetchVendors()
    } catch (err) {
      const msg = apiErrorMessage(err, 'Failed to delete vendor')
      setDeleteError(msg)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Vendor Master</h1>
          <p className="text-xs text-slate-500">Manage rice mills, bran suppliers, brokers, and trade accounts</p>
        </div>
        <button
          onClick={openCreateModal}
          className="flex items-center gap-2 rounded-xl bg-[#F2544B] px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-[#D94137] border border-[#F2544B]/30 transition-colors"
        >
          <Plus className="w-4 h-4 text-[#d69e2e]" />
          Add New Vendor
        </button>
      </div>

      {/* Search & Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-white p-3 shadow-xs">
        <div className="relative flex-1 min-w-[260px]">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search vendor name, code, GSTIN, PAN, phone..."
            className="w-full rounded-lg border border-slate-200 bg-[#fdfbf7] pl-9 pr-3 py-1.5 text-xs text-slate-700 focus:border-[#F2544B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F2544B]/20"
          />
        </div>

        <div className="flex items-center gap-2">
          <label className="text-xs text-slate-500 font-bold whitespace-nowrap">Status:</label>
          <div className="inline-flex rounded-lg border border-slate-200 bg-[#fdfbf7] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setStatusFilter('active')}
              className={`rounded-md px-3 py-1 font-semibold transition-colors ${
                statusFilter === 'active'
                  ? 'bg-[#F2544B] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Active Vendors
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('inactive')}
              className={`rounded-md px-3 py-1 font-semibold transition-colors ${
                statusFilter === 'inactive'
                  ? 'bg-rose-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Inactive Vendors (Hidden)
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className={`rounded-md px-3 py-1 font-semibold transition-colors ${
                statusFilter === 'all'
                  ? 'bg-slate-700 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All
            </button>
          </div>
        </div>
      </div>

      {/* Status Notification Banner */}
      {statusNotification && (
        <div className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-900 shadow-xs">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            <span>{statusNotification.message}</span>
            {statusFilter === 'active' && (
              <button
                type="button"
                onClick={() => setStatusFilter('inactive')}
                className="ml-2 font-bold text-rose-800 underline hover:text-rose-950"
              >
                View Inactive Vendors &rarr;
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => setStatusNotification(null)}
            className="text-rose-600 hover:text-rose-800 font-bold ml-2 text-base leading-none"
          >
            &times;
          </button>
        </div>
      )}

      {/* Table List */}
      <div className="rounded-2xl border border-slate-200/80 bg-white shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center">
            <PageSpinner label="Loading vendors..." />
          </div>
        ) : vendors.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-xs">
            No vendors found matching your criteria.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#0e4470] bg-[#F2544B] text-[11px] font-semibold uppercase tracking-wider text-white">
                  <th className="py-3.5 px-4">Vendor & Trade Name</th>
                  <th className="py-3.5 px-4">Location</th>
                  <th className="py-3.5 px-4">Tax IDs (GST / PAN)</th>
                  <th className="py-3.5 px-4">Contact</th>
                  <th className="py-3.5 px-4 text-center">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(Array.isArray(vendors) ? vendors : []).map((v) => {
                  return (
                    <tr key={v.id} className="hover:bg-[#FFF1F0]/60 transition-colors">
                      <td className="py-3 px-4">
                        <span className="font-bold text-slate-900 block">{v.vendor_name}</span>
                        {v.business_name && (
                          <span className="text-[11px] text-slate-500 italic block">{v.business_name}</span>
                        )}
                        {v.contact_person && (
                          <span className="text-[10.5px] text-slate-400 block">Attn: {v.contact_person}</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        {v.city ? `${v.city}, ` : ''}{v.state}
                        {v.pincode ? ` - ${v.pincode}` : ''}
                      </td>
                      <td className="py-3 px-4 font-mono">
                        <div className="text-slate-800 font-medium">{v.gstin || '-'}</div>
                        {v.pan && <div className="text-[10.5px] text-slate-500">PAN: {v.pan}</div>}
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        {v.phone && <div className="flex items-center gap-1 font-medium">{v.phone}</div>}
                        {v.email && <div className="text-[10.5px] text-slate-400 truncate max-w-[140px]">{v.email}</div>}
                      </td>
                      <td className="py-3 px-4 text-center">
                        {v.status === 'inactive' ? (
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(v, 'active')}
                            disabled={deactivatingId === v.id}
                            className="cursor-pointer group inline-flex items-center gap-1"
                            title="Click to re-activate vendor"
                          >
                            <StatusBadge status={v.status} />
                            <span className="text-[10px] text-emerald-600 font-semibold group-hover:underline">
                              Activate
                            </span>
                          </button>
                        ) : (
                          <StatusBadge status={v.status} />
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link
                            to={`/vendor-ledger?vendor_id=${v.id}`}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-emerald-50 hover:text-emerald-700 transition-colors"
                            title="View statement / ledger"
                          >
                            <BookOpen className="w-3.5 h-3.5" />
                          </Link>
                          <button
                            onClick={() => openEditModal(v)}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-emerald-700 transition-colors"
                            title="Edit vendor"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => {
                              setVendorToDelete(v)
                              setDeleteError(null)
                              setDeleteConfirmOpen(true)
                            }}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600 transition-colors"
                            title="Delete or Set Inactive"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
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

      {/* Create / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingVendor ? 'Edit Vendor Master' : 'Create Vendor Master'}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Status Banner when Editing */}
          {editingVendor && (
            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
              <div>
                <span className="text-xs font-bold text-slate-700 uppercase">Vendor Active Status</span>
                <p className="text-[11px] text-slate-500">
                  {formData.status === 'active'
                    ? 'Active: Visible in all dropdowns, bills, settlements, and reports.'
                    : 'Inactive: Hidden across all active dropdowns, settlements, and reports.'}
                </p>
              </div>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                className={`rounded-lg border px-3 py-1.5 text-xs font-bold uppercase transition-colors ${
                  formData.status === 'active'
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                    : 'border-rose-300 bg-rose-50 text-rose-800'
                }`}
              >
                <option value="active">Active (Visible)</option>
                <option value="inactive">Inactive (Hidden)</option>
              </select>
            </div>
          )}

          {/* GSTIN Lookup Section */}
          <div className="rounded-xl border border-[#F2544B]/30 bg-[#fdfbf7] p-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <label className="text-xs font-bold text-[#F2544B] uppercase tracking-wide flex items-center gap-1.5">
                <Search className="w-4 h-4 text-[#F2544B]" />
                GSTIN Quick Lookup & Auto-fill
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={formData.gstin}
                  onChange={(e) => setFormData({ ...formData, gstin: e.target.value.toUpperCase() })}
                  placeholder="Enter 15-digit GSTIN"
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-mono uppercase focus:border-[#F2544B] focus:outline-none"
                  maxLength={15}
                />
                <button
                  type="button"
                  onClick={handleGstinLookup}
                  disabled={lookingUpGst}
                  className="rounded-lg bg-[#F2544B] px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-[#D94137] border border-[#F2544B]/40 disabled:opacity-50 flex items-center gap-1"
                >
                  {lookingUpGst ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Fetch Details'}
                </button>
              </div>
            </div>
            {gstFeedback && <p className="text-[11px] text-[#F2544B] mt-2 font-medium">{gstFeedback}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
              Vendor / Company Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={formData.vendor_name}
              onChange={(e) => setFormData({ ...formData, vendor_name: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none font-semibold"
              placeholder="e.g. S.K. Sathana Traders"
            />
            {formErrors.vendor_name && <p className="text-[11px] text-red-500 mt-1">{formErrors.vendor_name[0]}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Trade / Business Name</label>
              <input
                type="text"
                value={formData.business_name}
                onChange={(e) => setFormData({ ...formData, business_name: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
                placeholder="e.g. Sathana Agro Mills"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Contact Person</label>
              <input
                type="text"
                value={formData.contact_person}
                onChange={(e) => setFormData({ ...formData, contact_person: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
                placeholder="e.g. K. Sathasivam"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Party Type</label>
              <select
                value={formData.party_type}
                onChange={(e) => setFormData({ ...formData, party_type: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
              >
                <option value="both">Supplier &amp; Customer</option>
                <option value="supplier">Supplier</option>
                <option value="customer">Customer</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Street Address</label>
            <textarea
              rows={2}
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
              placeholder="Door No, Street Name, Landmark"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">City</label>
              <input
                type="text"
                value={formData.city}
                onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">District</label>
              <input
                type="text"
                value={formData.district}
                onChange={(e) => setFormData({ ...formData, district: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">State</label>
              <input
                type="text"
                value={formData.state}
                onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Pincode</label>
              <input
                type="text"
                value={formData.pincode}
                onChange={(e) => setFormData({ ...formData, pincode: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">PAN Number</label>
              <input
                type="text"
                value={formData.pan}
                onChange={(e) => setFormData({ ...formData, pan: e.target.value.toUpperCase() })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono uppercase focus:border-emerald-500 focus:outline-none"
                placeholder="10-digit PAN"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Phone / Mobile</label>
              <input
                type="text"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Email</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Bank Details & Accounting */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 space-y-3">
            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wide flex items-center gap-1.5">
              <CreditCard className="w-4 h-4 text-slate-500" />
              Bank & Financial Details
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 uppercase mb-1">Bank Name</label>
                <input
                  type="text"
                  value={formData.bank_name}
                  onChange={(e) => setFormData({ ...formData, bank_name: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs focus:border-emerald-500 focus:outline-none"
                  placeholder="e.g. Canara Bank"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 uppercase mb-1">Account Number</label>
                <input
                  type="text"
                  value={formData.account_number}
                  onChange={(e) => setFormData({ ...formData, account_number: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-mono focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 uppercase mb-1">IFSC Code</label>
                <input
                  type="text"
                  value={formData.ifsc}
                  onChange={(e) => setFormData({ ...formData, ifsc: e.target.value.toUpperCase() })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-mono uppercase focus:border-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 uppercase mb-1">Opening Balance (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  value={formData.opening_balance}
                  onChange={(e) => setFormData({ ...formData, opening_balance: parseFloat(e.target.value) || 0 })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 uppercase mb-1">Status</label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs focus:border-emerald-500 focus:outline-none font-medium"
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#F2544B] px-5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#D94137] border border-[#F2544B]/30 disabled:opacity-50"
            >
              {saving ? 'Saving...' : editingVendor ? 'Update Vendor' : 'Create Vendor'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete / Deactivate Modal */}
      <Modal
        open={deleteConfirmOpen}
        onClose={() => {
          if (!deleting && !deactivatingId) {
            setDeleteConfirmOpen(false)
            setVendorToDelete(null)
            setDeleteError(null)
          }
        }}
        title="Delete or Deactivate Vendor"
        size="md"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-rose-50 text-rose-600 border border-rose-200 shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-800">
                {vendorToDelete?.vendor_name} ({vendorToDelete?.vendor_code})
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Current Status: <span className="font-semibold uppercase text-slate-700">{vendorToDelete?.status}</span>
              </p>
            </div>
          </div>

          {deleteError ? (
            <div className="rounded-xl border border-red-200 bg-red-50/80 p-3 text-xs text-red-700 space-y-1">
              <p className="font-bold flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-red-600" />
                Permanent deletion blocked
              </p>
              <p className="text-[11.5px] leading-relaxed">{deleteError}</p>
              <p className="text-[11px] text-red-800 font-semibold pt-1 border-t border-red-200/60">
                Click <strong>"Set Inactive (Hide Vendor)"</strong> below to safely hide this vendor and all their transactions across all screens.
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600 space-y-1.5">
              <p className="leading-relaxed">
                Vendors linked to financial records (Inwards, Outwards, Settlements, Invoices, Debit Notes) cannot be permanently deleted to preserve ledger integrity.
              </p>
              <p className="text-[11px] text-slate-500">
                <strong>Setting inactive</strong> is the recommended action: it hides the vendor and all their transactions from all active dropdowns, bill lists, and reports.
              </p>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
            <Button
              variant="secondary"
              onClick={() => {
                setDeleteConfirmOpen(false)
                setVendorToDelete(null)
                setDeleteError(null)
              }}
              disabled={deleting || Boolean(deactivatingId)}
            >
              Cancel
            </Button>
            <div className="flex items-center gap-2">
              {vendorToDelete?.status === 'inactive' ? (
                <button
                  type="button"
                  onClick={() => {
                    handleToggleStatus(vendorToDelete, 'active')
                    setDeleteConfirmOpen(false)
                    setVendorToDelete(null)
                  }}
                  disabled={deleting || Boolean(deactivatingId)}
                  className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-emerald-700 disabled:opacity-50 transition-colors"
                >
                  {deactivatingId === vendorToDelete?.id ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  )}
                  Re-activate Vendor
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleDirectDeactivate(vendorToDelete)}
                  disabled={deleting || Boolean(deactivatingId)}
                  className="flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-rose-700 disabled:opacity-50 transition-colors"
                >
                  {deactivatingId === vendorToDelete?.id && (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  )}
                  Set Inactive (Hide Records)
                </button>
              )}
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting || Boolean(deactivatingId)}
                className="flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-rose-700 disabled:opacity-50 transition-colors"
              >
                {deleting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Trash2 className="w-3.5 h-3.5" />
                )}
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  )
}
