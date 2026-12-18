import React, { useState, useEffect } from 'react';
import api, { openInvoicePdf, downloadInvoicePdf } from '../../services/api';
import { useToast } from '../../components/common/Toast';
import { CustomerAutocomplete } from '../../components/common/CustomerAutocomplete';
import { Plus, Trash2, Save, Calculator, FileText, Download, Pencil, X } from 'lucide-react';

export const CustomInvoice = ({ onSaved, showForm = true, showEntries = true }) => {
  const { addToast } = useToast();
  const [customer, setCustomer] = useState({ id: null, name: '', company_name: '', address: '', phone: '', email: '', gstin: '' });
  const [sampleName, setSampleName] = useState('');
  const [invoiceNo, setInvoiceNo] = useState('');
  const [editInv, setEditInv] = useState(null);
  const [editLoading, setEditLoading] = useState(false);
  const [editItems, setEditItems] = useState([]);
  const [editCustomer, setEditCustomer] = useState({ id:null, name:'', company_name:'', address:'', phone:'', email:'', gstin:'' });
  const [editSampleName, setEditSampleName] = useState('');
  const [editInvoiceNo, setEditInvoiceNo] = useState('');
  const [editGstEnabled, setEditGstEnabled] = useState(true);
  const [editGstPercent, setEditGstPercent] = useState(18);
  const [editStatus, setEditStatus] = useState('unpaid');
  const [editSaving, setEditSaving] = useState(false);
  const [items, setItems] = useState([{ name: '', unit: '', hsn_code: '', rate: '', qty: 1 }]);
  const [gstEnabled, setGstEnabled] = useState(true);
  const [gstPercent, setGstPercent] = useState(18);
  const [status, setStatus] = useState('unpaid');
  const [saving, setSaving] = useState(false);

  const [search, setSearch] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [companyFilter, setCompanyFilter] = useState('');
  const [customerFilter, setCustomerFilter] = useState(null);
  const [data, setData] = useState({ data:[], stats:{} });
  const [loadingList, setLoadingList] = useState(false);

  const fetchNextNo = async () => {
    try {
      const r = await api.get('/invoices/custom/next-no');
      setInvoiceNo(r.data.invoice_no);
    } catch {}
  };

  useEffect(() => { fetchNextNo(); }, []);

  const loadList = async () => {
    setLoadingList(true);
    try {
      const r = await api.get('/invoices', { params: { is_custom: 1, search: search||undefined, company: companyFilter||undefined, customer_id: customerFilter?.id||undefined, from: from||undefined, to: to||undefined, per_page: 50 } });
      setData(r.data);
    } catch {}
    finally { setLoadingList(false); }
  };

  useEffect(() => {
    api.get('/settings').then(r => {
      if (r.data) {
        setGstEnabled(r.data.gst_enabled ?? true);
        setGstPercent(Number(r.data.default_gst_percent ?? 18));
      }
    }).catch(() => {});
  }, []);

  useEffect(() => {
    loadList();
  }, [search, companyFilter, customerFilter, from, to]);

  const setField = (f, v) => setCustomer(prev => ({ ...prev, [f]: v }));
  const handleSelect = (c) => {
    setCustomer({
      id: c.id,
      name: c.name || '',
      company_name: c.company_name || '',
      address: c.address || '',
      phone: c.phone || '',
      email: c.email || '',
      gstin: c.gstin || ''
    });
  };

  const setItem = (idx, f, v) => setItems(arr => arr.map((it, i) => i === idx ? { ...it, [f]: v } : it));
  const addItem = () => setItems(arr => [...arr, { name: '', unit: '', hsn_code: '', rate: '', qty: 1 }]);
  const removeItem = (idx) => setItems(arr => arr.filter((_, i) => i !== idx));

  const subtotal = items.reduce((s, it) => s + (Number(it.rate) || 0) * (Number(it.qty) || 0), 0);
  const gstAmount = gstEnabled ? subtotal * (Number(gstPercent) || 0) / 100 : 0;
  const total = subtotal + gstAmount;

  const save = async () => {
    if (!customer.name.trim() && !customer.company_name.trim()) {
      addToast('Enter client name', 'error');
      return;
    }
    const validItems = items.filter(it => it.name.trim());
    setSaving(true);
    try {
      const payload = {
        party_name: customer.company_name || customer.name,
        customer_name: customer.name,
        customer_id: customer.id,
        customer_address: customer.address,
        customer_phone: customer.phone,
        customer_email: customer.email,
        invoice_no: invoiceNo,
        customer_gstin: customer.gstin,
        sample_name: sampleName,
        gst_enabled: gstEnabled,
        gst_percent: Number(gstPercent) || 0,
        status,
        items: validItems.map(it => ({
          name: it.name,
          unit: it.unit,
          hsn_code: it.hsn_code,
          rate: Number(it.rate) || 0,
          qty: Math.max(0, parseInt(it.qty) || 0)
        }))
      };
      await api.post('/invoices/custom', payload);
      addToast('Custom invoice created');
      setCustomer({ id: null, name: '', company_name: '', address: '', phone: '', email: '', gstin: '' });
      setSampleName('');
      fetchNextNo();
      setItems([{ name: '', unit: '', hsn_code: '', rate: '', qty: 1 }]);
      loadList();
      if (onSaved) onSaved();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to create invoice', 'error');
    } finally {
      setSaving(false);
    }
  };

  const openEdit = async (inv) => {
    setEditInv(null);
    setEditLoading(true);
    try {
      const invRes = await api.get('/reports/' + inv.report_id + '/invoice');
      const repRes = await api.get('/reports/' + inv.report_id);
      const invoice = invRes.data;
      const report = repRes.data;
      setEditInv(invoice);
      setEditInvoiceNo(invoice.invoice_no || '');
      setEditCustomer({ id: invoice.customer_id || null, name: invoice.customer_name || '', company_name: invoice.party_name || '', address: invoice.customer_address || '', phone: invoice.customer_phone || '', email: invoice.customer_email || '', gstin: invoice.customer_gstin || '' });
      setEditSampleName(report.sample_name || '');
      setEditGstEnabled(invoice.gst_enabled ?? true);
      setEditGstPercent(Number(invoice.gst_percent ?? 18));
      setEditStatus(invoice.status || 'unpaid');
      setEditItems((invoice.items || []).map(i => ({ ...i, rate: Number(i.rate), qty: Number(i.qty) })));
    } catch (e) {
      addToast(e.response?.data?.message || 'Failed to load invoice', 'error');
    } finally {
      setEditLoading(false);
    }
  };
  const closeEdit = () => { setEditInv(null); setEditItems([]); };
  const setEditItem = (idx, field, value) => setEditItems(arr => arr.map((it, i) => i === idx ? { ...it, [field]: value } : it));
  const saveEdit = async () => {
    if (!editInv) return;
    setEditSaving(true);
    try {
      const payload = {
        invoice_no: editInvoiceNo,
        party_name: editCustomer.company_name || editCustomer.name,
        customer_name: editCustomer.name,
        customer_id: editCustomer.id,
        customer_address: editCustomer.address,
        customer_phone: editCustomer.phone,
        customer_email: editCustomer.email,
        customer_gstin: editCustomer.gstin,
        sample_name: editSampleName,
        gst_enabled: editGstEnabled,
        gst_percent: Number(editGstPercent) || 0,
        status: editStatus,
        items: editItems.map(it => ({ id: it.id, name: it.name, unit: it.unit, hsn_code: it.hsn_code, rate: Number(it.rate) || 0, qty: Math.max(0, parseInt(it.qty) || 0) }))
      };
      await api.put('/invoices/' + editInv.id, payload);
      addToast('Invoice updated');
      closeEdit();
      loadList();
    } catch (err) {
      addToast(err.response?.data?.message || 'Update failed', 'error');
    } finally {
      setEditSaving(false);
    }
  };
  const deleteInv = async (inv) => {
    if (!window.confirm('Delete this invoice?')) return;
    try {
      await api.delete('/invoices/' + inv.id);
      addToast('Invoice deleted');
      loadList();
    } catch (err) {
      addToast(err.response?.data?.message || 'Delete failed', 'error');
    }
  };

  return (
    <div className="space-y-4">
      {showForm && (
      <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-4">
        <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2"><Calculator className="w-4 h-4 text-[#F2544B]" /> Custom Invoice (Manual)</h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <CustomerAutocomplete
            value={customer.name}
            onChange={(v) => setField('name', v)}
            onSelect={handleSelect}
            placeholder="Client name"
            label="Client Name"
          />
          <div>
            <label className="text-xs font-bold text-gray-700 flex items-center gap-1.5 mb-1">Company Name</label>
            <input value={customer.company_name} onChange={e => setField('company_name', e.target.value)} placeholder="Company name" className="w-full px-3 py-2.5 bg-gray-50/70 border border-gray-200/90 rounded-2xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#F2544B]/20 focus:border-[#F2544B] focus:bg-white transition-all" />
          </div>
          <div>
            <label className="text-xs font-bold text-gray-700 flex items-center gap-1.5 mb-1">Address</label>
            <input value={customer.address} onChange={e => setField('address', e.target.value)} placeholder="Address" className="w-full px-3 py-2.5 bg-gray-50/70 border border-gray-200/90 rounded-2xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#F2544B]/20 focus:border-[#F2544B] focus:bg-white transition-all" />
          </div>
          <div>
            <label className="text-xs font-bold text-gray-700 flex items-center gap-1.5 mb-1">Phone</label>
            <input value={customer.phone} onChange={e => setField('phone', e.target.value)} placeholder="Phone" className="w-full px-3 py-2.5 bg-gray-50/70 border border-gray-200/90 rounded-2xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#F2544B]/20 focus:border-[#F2544B] focus:bg-white transition-all" />
          </div>
          <div>
            <label className="text-xs font-bold text-gray-700 flex items-center gap-1.5 mb-1">Email</label>
            <input value={customer.email} onChange={e => setField('email', e.target.value)} placeholder="Email" className="w-full px-3 py-2.5 bg-gray-50/70 border border-gray-200/90 rounded-2xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#F2544B]/20 focus:border-[#F2544B] focus:bg-white transition-all" />
          </div>
          <div>
            <label className="text-xs font-bold text-gray-700 flex items-center gap-1.5 mb-1">GSTIN</label>
            <input value={customer.gstin} onChange={e => setField('gstin', e.target.value)} placeholder="GSTIN" className="w-full px-3 py-2.5 bg-gray-50/70 border border-gray-200/90 rounded-2xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#F2544B]/20 focus:border-[#F2544B] focus:bg-white transition-all" />
          </div>
          <div>
            <label className="text-xs font-bold text-gray-700 flex items-center gap-1.5 mb-1">Invoice No</label>
            <input value={invoiceNo} onChange={e => setInvoiceNo(e.target.value)} placeholder="Auto-generated" className="w-full px-3 py-2.5 bg-gray-50/70 border border-gray-200/90 rounded-2xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#F2544B]/20 focus:border-[#F2544B] focus:bg-white transition-all" />
          </div>
          <div>
            <label className="text-xs font-bold text-gray-700 flex items-center gap-1.5 mb-1">Sample Name</label>
            <input value={sampleName} onChange={e => setSampleName(e.target.value)} placeholder="Sample name" className="w-full px-3 py-2.5 bg-gray-50/70 border border-gray-200/90 rounded-2xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#F2544B]/20 focus:border-[#F2544B] focus:bg-white transition-all" />
          </div>
        </div>

        <div className="border border-gray-200 rounded-2xl overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-[#FBE9E7] text-[11px] uppercase font-bold text-[#9B1C1C] border-b border-rose-100/60">
                <th className="py-2.5 px-3">Item</th>
                <th className="py-2.5 px-3">Unit</th>
                <th className="py-2.5 px-3">HSN</th>
                <th className="py-2.5 px-3 text-right">Rate</th>
                <th className="py-2.5 px-3 text-right">Qty</th>
                <th className="py-2.5 px-3 text-right">Amount</th>
                <th className="py-2.5 px-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {items.map((it, idx) => (
                <tr key={idx}>
                  <td className="py-2 px-2"><input value={it.name} onChange={e => setItem(idx, 'name', e.target.value)} placeholder="Item name" className="w-full px-2 py-1.5 border border-gray-200 rounded-xl text-xs" /></td>
                  <td className="py-2 px-2"><input value={it.unit} onChange={e => setItem(idx, 'unit', e.target.value)} placeholder="Unit" className="w-16 px-2 py-1.5 border border-gray-200 rounded-xl text-xs" /></td>
                  <td className="py-2 px-2"><input value={it.hsn_code} onChange={e => setItem(idx, 'hsn_code', e.target.value)} placeholder="HSN" className="w-20 px-2 py-1.5 border border-gray-200 rounded-xl text-xs" /></td>
                  <td className="py-2 px-2"><input type="number" min="0" step="0.01" value={it.rate} onChange={e => setItem(idx, 'rate', e.target.value)} className="w-24 px-2 py-1.5 border border-gray-200 rounded-xl text-xs text-right" /></td>
                  <td className="py-2 px-2"><input type="number" min="0" value={it.qty} onChange={e => setItem(idx, 'qty', e.target.value)} className="w-16 px-2 py-1.5 border border-gray-200 rounded-xl text-xs text-right" /></td>
                  <td className="py-2 px-2 text-right font-bold">₹{((Number(it.rate) || 0) * (Number(it.qty) || 0)).toFixed(2)}</td>
                  <td className="py-2 px-2 text-center">
                    <button type="button" onClick={() => removeItem(idx)} className="p-1.5 rounded-lg hover:bg-red-50 text-red-500"><Trash2 className="w-3.5 h-3.5" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="p-3 border-t border-gray-100">
            <button type="button" onClick={addItem} className="px-3 py-1.5 rounded-xl text-xs font-bold bg-[#FEF2F2] text-[#F2544B] hover:bg-[#D1F0E0] flex items-center gap-1.5"><Plus className="w-3.5 h-3.5" /> Add Item</button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 justify-between">
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 text-xs font-bold text-gray-700">
              <input type="checkbox" checked={gstEnabled} onChange={e => setGstEnabled(e.target.checked)} /> GST
            </label>
            <input type="number" min="0" max="100" step="0.01" value={gstPercent} onChange={e => setGstPercent(e.target.value)} disabled={!gstEnabled} className="w-20 px-2 py-1.5 border border-gray-200 rounded-xl text-xs text-right" />
            <select value={status} onChange={e => setStatus(e.target.value)} className="px-3 py-1.5 border border-gray-200 rounded-xl text-xs font-bold">
              <option value="unpaid">Unpaid</option>
              <option value="paid">Paid</option>
              <option value="partial">Partial</option>
            </select>
          </div>
          <div className="text-right text-xs font-bold space-y-1">
            <div>Subtotal: ₹{subtotal.toFixed(2)}</div>
            {gstEnabled && <div>GST ({gstPercent}%): ₹{gstAmount.toFixed(2)}</div>}
            <div className="text-[#F2544B] text-sm">Total: ₹{total.toFixed(2)}</div>
          </div>
        </div>

        <div className="flex justify-end">
          <button type="button" onClick={save} disabled={saving} className="px-5 py-2.5 rounded-xl text-xs font-bold bg-[#F2544B] text-white shadow-[0_4px_12px_rgba(242,84,75,0.3)] hover:bg-[#127A4A] disabled:opacity-60 flex items-center gap-2">
            <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Create Invoice'}
          </button>
        </div>
      </div>
      )}

      {showEntries && (
      <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-3">
        <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2"><FileText className="w-4 h-4 text-[#F2544B]" /> Existing Custom Invoices</h3>
        <div className="flex flex-wrap gap-2 items-center">
          <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search" className="px-3 py-1.5 border border-gray-200 rounded-xl text-xs" />
          <input value={companyFilter} onChange={e=>setCompanyFilter(e.target.value)} placeholder="Company" className="px-3 py-1.5 border border-gray-200 rounded-xl text-xs" />
          <div className="w-48"><CustomerAutocomplete value={customerFilter?.name || ""} onChange={() => {}} onSelect={(c) => setCustomerFilter(c)} placeholder="Customer" /></div>
          <input type="date" value={from} onChange={e=>setFrom(e.target.value)} className="px-3 py-1.5 border border-gray-200 rounded-xl text-xs" />
          <input type="date" value={to} onChange={e=>setTo(e.target.value)} className="px-3 py-1.5 border border-gray-200 rounded-xl text-xs" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="bg-[#FEF2F2] rounded-xl p-3 text-xs font-bold">Total: ₹{Number((data.stats||{}).total_revenue||0).toFixed(2)}</div>
          <div className="bg-rose-50 rounded-xl p-3 text-xs font-bold">Paid: ₹{Number((data.stats||{}).paid_revenue||0).toFixed(2)}</div>
          <div className="bg-amber-50 rounded-xl p-3 text-xs font-bold">Unpaid: ₹{Number((data.stats||{}).unpaid_revenue||0).toFixed(2)}</div>
        </div>

        {loadingList ? (
          <div className="text-xs text-gray-400">Loading...</div>
        ) : (data.data||[]).length === 0 ? (
          <div className="text-xs text-gray-400">No custom invoices yet.</div>
        ) : (
          <div className="border border-gray-200 rounded-2xl overflow-hidden overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-[#FBE9E7] text-[11px] uppercase font-bold text-[#9B1C1C] border-b border-rose-100/60">
                  <th className="py-2.5 px-3">Invoice No</th>
                  <th className="py-2.5 px-3">Client</th>
                  <th className="py-2.5 px-3 text-right">Total</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {(data.data||[]).map(inv => (
                  <tr key={inv.id} className="hover:bg-gray-50">
                    <td className="py-2 px-3 font-bold">{inv.invoice_no}</td>
                    <td className="py-2 px-3">{inv.party_name || inv.customer_name || '—'}</td>
                    <td className="py-2 px-3 text-right font-bold">₹{Number(inv.total_amount || 0).toFixed(2)}</td>
                    <td className="py-2 px-3 uppercase font-bold">{inv.status}</td>
                    <td className="py-2 px-3">
                      <div className="flex gap-1">
                        <button type="button" onClick={() => openEdit(inv)} className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-blue-50 text-blue-600 hover:bg-blue-100 flex items-center gap-1">
                          <Pencil className="w-3 h-3" /> Edit
                        </button>
                        <button type="button" onClick={() => deleteInv(inv)} className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-red-50 text-red-600 hover:bg-red-100 flex items-center gap-1">
                          <Trash2 className="w-3 h-3" /> Delete
                        </button>
                        <button type="button" onClick={() => openInvoicePdf(inv.report_id)} className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[#FEF2F2] text-[#F2544B] hover:bg-[#D1F0E0] flex items-center gap-1">
                          <FileText className="w-3 h-3" /> PDF
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      )}
  {editInv && (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4" onClick={closeEdit}>
      <div onClick={e=>e.stopPropagation()} className="bg-white rounded-3xl border border-white/80 p-6 w-full max-w-3xl max-h-[90vh] overflow-y-auto space-y-4 shadow-[0_25px_60px_rgba(0,0,0,0.2)]">
        <div className="flex items-center justify-between pb-3 border-b border-gray-100">
          <h3 className="text-base font-bold text-gray-900 flex items-center gap-2"><Pencil className="w-4 h-4 text-[#F2544B]"/> Edit Invoice - {editInv.invoice_no}</h3>
          <button onClick={closeEdit} className="p-2 rounded-2xl hover:bg-gray-100 text-gray-500"><X className="w-5 h-5" /></button>
        </div>
        {editLoading ? <div className="p-8 text-center text-xs text-gray-400">Loading...</div> : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-gray-700 mb-1 block">Invoice No</label>
                <input value={editInvoiceNo} onChange={e=>setEditInvoiceNo(e.target.value)} className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs" />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-700 mb-1 block">Client Name</label>
                <input value={editCustomer.name} onChange={e=>setEditCustomer({...editCustomer, name:e.target.value})} className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs" />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-700 mb-1 block">Company Name</label>
                <input value={editCustomer.company_name} onChange={e=>setEditCustomer({...editCustomer, company_name:e.target.value})} className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs" />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-700 mb-1 block">Sample Name</label>
                <input value={editSampleName} onChange={e=>setEditSampleName(e.target.value)} className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs" />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-700 mb-1 block">Address</label>
                <input value={editCustomer.address} onChange={e=>setEditCustomer({...editCustomer, address:e.target.value})} className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs" />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-700 mb-1 block">Phone</label>
                <input value={editCustomer.phone} onChange={e=>setEditCustomer({...editCustomer, phone:e.target.value})} className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs" />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-700 mb-1 block">Email</label>
                <input value={editCustomer.email} onChange={e=>setEditCustomer({...editCustomer, email:e.target.value})} className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs" />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-700 mb-1 block">GSTIN</label>
                <input value={editCustomer.gstin} onChange={e=>setEditCustomer({...editCustomer, gstin:e.target.value})} className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs" />
              </div>
            </div>
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 text-xs font-bold"><input type="checkbox" checked={editGstEnabled} onChange={e=>setEditGstEnabled(e.target.checked)} /> GST</label>
              <input type="number" value={editGstPercent} onChange={e=>setEditGstPercent(e.target.value)} disabled={!editGstEnabled} className="w-20 px-2 py-1.5 border border-gray-200 rounded-xl text-xs text-right" />
              <select value={editStatus} onChange={e=>setEditStatus(e.target.value)} className="px-3 py-1.5 border border-gray-200 rounded-xl text-xs font-bold">
                <option value="unpaid">Unpaid</option>
                <option value="paid">Paid</option>
                <option value="partial">Partial</option>
              </select>
            </div>
            <div className="border border-gray-200 rounded-2xl overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-[#FBE9E7] text-[11px] uppercase font-bold text-[#9B1C1C] border-b border-rose-100/60">
                    <th className="py-2 px-3">Item</th>
                    <th className="py-2 px-3">Unit</th>
                    <th className="py-2 px-3">HSN</th>
                    <th className="py-2 px-3 text-right">Rate</th>
                    <th className="py-2 px-3 text-right">Qty</th>
                    <th className="py-2 px-3"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {editItems.map((it, idx) => (
                    <tr key={idx}>
                      <td className="py-2 px-2"><input value={it.name} onChange={e=>setEditItem(idx,'name',e.target.value)} className="w-full px-2 py-1.5 border border-gray-200 rounded-xl text-xs" /></td>
                      <td className="py-2 px-2"><input value={it.unit||''} onChange={e=>setEditItem(idx,'unit',e.target.value)} className="w-16 px-2 py-1.5 border border-gray-200 rounded-xl text-xs" /></td>
                      <td className="py-2 px-2"><input value={it.hsn_code||''} onChange={e=>setEditItem(idx,'hsn_code',e.target.value)} className="w-20 px-2 py-1.5 border border-gray-200 rounded-xl text-xs" /></td>
                      <td className="py-2 px-2"><input type="number" min="0" step="0.01" value={it.rate} onChange={e=>setEditItem(idx,'rate',e.target.value)} className="w-24 px-2 py-1.5 border border-gray-200 rounded-xl text-xs text-right" /></td>
                      <td className="py-2 px-2"><input type="number" min="0" value={it.qty} onChange={e=>setEditItem(idx,'qty',e.target.value)} className="w-16 px-2 py-1.5 border border-gray-200 rounded-xl text-xs text-right" /></td>
                      <td className="py-2 px-2 text-center">
                        <button type="button" onClick={()=>setEditItems(arr=>arr.filter((_,i)=>i!==idx))} className="p-1.5 rounded-lg hover:bg-red-50 text-red-500"><Trash2 className="w-3.5 h-3.5" /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="p-3 border-t border-gray-100">
                <button type="button" onClick={()=>setEditItems(arr=>[...arr,{name:'',unit:'',hsn_code:'',rate:'',qty:1}])} className="px-3 py-1.5 rounded-xl text-xs font-bold bg-[#FEF2F2] text-[#F2544B] hover:bg-[#D1F0E0] flex items-center gap-1.5"><Plus className="w-3.5 h-3.5" /> Add Item</button>
              </div>
            </div>
            <div className="flex justify-end">
              <button type="button" onClick={saveEdit} disabled={editSaving} className="px-5 py-2.5 rounded-xl text-xs font-bold bg-[#F2544B] text-white shadow-[0_4px_12px_rgba(242,84,75,0.3)] hover:bg-[#127A4A] disabled:opacity-60 flex items-center gap-2">
                <Save className="w-4 h-4" /> {editSaving ? 'Saving...' : 'Update Invoice'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )}
    </div>
  );
};

export default CustomInvoice;
