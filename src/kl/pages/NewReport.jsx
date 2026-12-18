import React, { useEffect, useState } from 'react';
import api, { openPdf } from '../services/api';
import { useToast } from '../components/common/Toast';
import { useAuth } from '../context/AuthContext';
import { CustomerAutocomplete } from '../components/common/CustomerAutocomplete';
import { getDefaultTableColumns } from './admin/ReportTypes';
import {
  Calendar, Building2, FlaskConical, Truck, Package, Layers, Hash,
  FileText, UserCheck, Store, ClipboardList, MessageSquare, User, Tag
} from 'lucide-react';

export const NewReport = ({ setActiveTab, setSelectedReportId, initialTypeId = null, onSaved = null }) => {
  const { addToast } = useToast();
  const { isDemo } = useAuth();
  const [types, setTypes] = useState([]);
  const [params, setParams] = useState([]);
  const [loadingParams, setLoadingParams] = useState(false);
  const [saving, setSaving] = useState(false);
  const [enableRemarks, setEnableRemarks] = useState(false);
  const [enableNotes, setEnableNotes] = useState(false);
  const [form, setForm] = useState({
    report_type_id: '',
    sample_date: new Date().toISOString().split('T')[0],
    company_name: '',
    party_name: '',
    customer_name: '',
    address: '',
    sample_name: '',
    vehicle_no: '',
    report_no: '',
    bill_no: '',
    bags_tons: '',
    buyer: '',
    seller: '',
    depositor_name: '',
    cid_no: '',
    si_no: '',
    lot_no: '',
    nature_of_sample: '',
    remarks: '',
    notes: '',
  });
  const [results, setResults] = useState([]);
  const [suggestions, setSuggestions] = useState({});

  useEffect(()=>{
    api.get('/report-types?active=1')
      .then(r => setTypes((r.data || []).filter(t => t.active !== false)))
      .catch(()=>{});
    api.get('/reports/field-suggestions')
      .then(r => setSuggestions(r.data || {}))
      .catch(()=>{});
  }, []);

  // Auto-pick the report type chosen in the dashboard popup.
  useEffect(() => {
    if (!initialTypeId || !types.length) return;
    if (String(form.report_type_id) === String(initialTypeId)) return;
    onTypeChange({ target: { value: String(initialTypeId) } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialTypeId, types]);

  const loadParams = async (typeId) => {
    if (!typeId) { setParams([]); setResults([]); return; }
    setLoadingParams(true);
    try {
      const res = await api.get(`/report-types/${typeId}/parameters`);
      setParams(res.data);
      setResults(res.data.map(p => ({
        parameter_id: p.id,
        result: '',
        specification: p.specification || '',
        name: p.name,
        unit: p.unit,
        custom_values: {},
        enabled: true,
      })));
    } catch {
      setParams([]);
      setResults([]);
    } finally {
      setLoadingParams(false);
    }
  };

  const onTypeChange = (e) => {
    const v = e.target.value;
    const sel = types.find(t => String(t.id) === String(v));
    const visFields = Array.isArray(sel?.visible_fields) ? sel.visible_fields : [];
    const isRemarksVis = visFields.includes('remarks');
    const isNotesVis = visFields.includes('notes');
    const defRem = sel?.default_remarks || 'The difference between the RM Test and the RM Double Wash Test results should be within 2. If the difference is within this specified limit, the sample will be considered as Pass. If it exceeds this limit, the sample will be considered as Fail.';
    const defNotes = sel?.default_notes || '';
    const defNature = (sel?.default_nature_of_sample && sel.default_nature_of_sample.trim() !== '')
      ? sel.default_nature_of_sample
      : (sel?.name || '');
    setEnableRemarks(isRemarksVis);
    setEnableNotes(isNotesVis);
    setForm(f => ({
      ...f,
      report_type_id: v,
      nature_of_sample: defNature,
      remarks: isRemarksVis ? (f.remarks && f.remarks.trim() !== '' ? f.remarks : defRem) : '',
      notes: isNotesVis ? (f.notes && f.notes.trim() !== '' ? f.notes : defNotes) : ''
    }));
    loadParams(v);
  };

  const updateResult = (idx, val) => {
    setResults(r => {
      const copy = [...r];
      copy[idx] = { ...copy[idx], result: val };
      return copy;
    });
  };

  const updateSpec = (idx, val) => {
    setResults(r => {
      const copy = [...r];
      copy[idx] = { ...copy[idx], specification: val };
      return copy;
    });
  };

  const updateCustomValue = (idx, col, val) => {
    setResults(r => {
      const copy = [...r];
      copy[idx] = {
        ...copy[idx],
        custom_values: { ...(copy[idx].custom_values || {}), [col]: val }
      };
      return copy;
    });
  };

  const toggleEnabled = (idx) => {
    setResults(r => {
      const copy = [...r];
      copy[idx] = { ...copy[idx], enabled: !(copy[idx].enabled !== false) };
      return copy;
    });
  };

  const toggleRowAffix = (idx, colKey) => {
    setResults(r => {
      const copy = [...r];
      const currentToggles = copy[idx].affix_toggles || {};
      const currentVal = currentToggles[colKey] !== false;
      copy[idx] = {
        ...copy[idx],
        affix_toggles: {
          ...currentToggles,
          [colKey]: !currentVal
        }
      };
      return copy;
    });
  };

  const formatCellWithAffix = (val, col, isEnabled = true) => {
    if (!val || val === '-' || !isEnabled) return val;
    const affixType = col.affix_type;
    const affixVal = (col.affix_value || '').trim();
    if (!affixType || affixType === 'none' || !affixVal) return val;

    const strVal = String(val).trim();
    if (affixType === 'suffix') {
      const esc = affixVal.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if (new RegExp(esc + '$').test(strVal)) {
        return strVal.replace(new RegExp('\\s*' + esc + '$'), ` ${affixVal}`);
      }
      return `${strVal} ${affixVal}`;
    }
    if (affixType === 'prefix') {
      const esc = affixVal.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if (new RegExp('^' + esc).test(strVal)) {
        return `${affixVal} ` + strVal.replace(new RegExp('^' + esc + '\\s*'), '');
      }
      return `${affixVal} ${strVal}`;
    }
    return val;
  };

  const validate = () => {
    if (!form.report_type_id) { addToast('Report Type required', 'error'); return false; }
    if (!form.sample_date) { addToast('Date required', 'error'); return false; }
    if (!form.company_name && !form.party_name && !form.customer_name && !form.sample_name) {
      addToast('Customer Name or Sample Name required', 'error');
      return false;
    }
    return true;
  };

  const save = async (andPdf = false, asDraft = false) => {
    if (isDemo) {
      addToast('Demo Mode: Creating reports is disabled in read-only mode', 'error');
      return;
    }
    if (asDraft) {
      if (!form.report_type_id) { addToast('Select a report type first', 'error'); return; }
    } else if (!validate()) return;
    setSaving(true);
    try {
      const selectedType = types.find(t => String(t.id) === String(form.report_type_id));
      const tableCols = Array.isArray(selectedType?.table_columns) && selectedType.table_columns.length > 0
        ? selectedType.table_columns
        : [];
      const resCol = tableCols.find(c => c.key === 'result') || { affix_type: 'none', affix_value: '' };

      const party = form.company_name || form.party_name || form.customer_name;
      const payload = {
        ...form,
        party_name: party,
        customer_name: party,
        coa_date: form.sample_date,
        status: asDraft ? 'draft' : 'completed',
        remarks: enableRemarks ? (form.remarks || '') : '',
        notes: enableNotes ? (form.notes || '') : '',
        results: results.map(r => {
          const isResAffixOn = r.affix_toggles?.['result'] !== false;
          const formattedRes = formatCellWithAffix(r.result, resCol, isResAffixOn);
          
          const formattedCustom = {};
          Object.entries(r.custom_values || {}).forEach(([cName, cVal]) => {
            const customCol = tableCols.find(c => c.label === cName || c.key === cName) || { affix_type: 'none', affix_value: '' };
            const isCustomAffixOn = r.affix_toggles?.[customCol.key || cName] !== false;
            formattedCustom[cName] = formatCellWithAffix(cVal, customCol, isCustomAffixOn);
          });

          return {
            parameter_id: r.parameter_id,
            result: formattedRes || '-',
            specification: r.specification,
            custom_values: formattedCustom,
            enabled: r.enabled !== false,
          };
        }),
      };
      delete payload.company_name;
      if (!payload.report_no) delete payload.report_no;
      if (!payload.bill_no) delete payload.bill_no;

      const res = await api.post('/reports', payload);
      addToast(asDraft ? `Draft ${res.data.report_no} saved` : `Report ${res.data.report_no} saved successfully`);
      if (andPdf) {
        await openPdf(res.data.id);
      }
      if (onSaved) {
        onSaved(res.data, asDraft ? 'draft' : 'completed');
        return;
      }
      setSelectedReportId(res.data.id);
      setActiveTab(asDraft ? 'reports' : 'view-report');
    } catch (e) {
      addToast(e.response?.data?.message || 'Save failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  const selectedType = types.find(t => String(t.id) === String(form.report_type_id));
  const showSpec = selectedType ? (selectedType.show_specification ?? true) : true;
  
  const defaultFields = ['report_no', 'sample_date', 'party_name', 'sample_name', 'vehicle_no', 'bill_no', 'bags_tons'];
  const visibleFields = selectedType?.visible_fields && selectedType.visible_fields.length > 0
    ? selectedType.visible_fields
    : defaultFields;

  const isFieldVisible = (key) => key === 'report_no' || visibleFields.includes(key);

  return (
    <div className="space-y-5 max-w-4xl">
      {isDemo && (
        <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-4 text-xs text-amber-800 font-semibold flex items-center justify-between">
          <span>🔒 Demo Mode: You are in read-only access. Creating new reports is disabled.</span>
        </div>
      )}
      <div>
        <h1 className="text-xl font-bold text-[#1F2937]">New Report</h1>
        <p className="text-xs text-[#6B7280]">Fill in details matching the official Certificate of Analysis format</p>
      </div>

      <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-[0_4px_25px_rgba(0,0,0,0.03)] border border-white/80 space-y-6">
        <div>
          <label className="text-xs font-bold text-gray-700 flex items-center gap-1.5 mb-1.5">
            <Layers className="w-4 h-4 text-[#F2544B]" /> Report Type *
          </label>
          <div className="relative">
            <Layers className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              value={form.report_type_id}
              onChange={onTypeChange}
              className="w-full pl-10 pr-4 py-2.5 bg-gray-50/70 border border-gray-200/90 rounded-2xl text-xs font-medium text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#F2544B]/20 focus:border-[#F2544B] focus:bg-white transition-all shadow-2xs cursor-pointer"
            >
              <option value="">-- Select Report Type --</option>
              {types.map(t => (
                <option key={t.id} value={t.id}>{t.name} — {t.title}</option>
              ))}
            </select>
          </div>
        </div>

        {selectedType && (
          <>
            <div className="pt-4 border-t border-gray-100">
              <h3 className="text-xs font-black text-[#D94137] uppercase tracking-wider flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#F2544B]" /> Report Information (PDF Meta)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
                {/* Report No */}
                {isFieldVisible('report_no') && (
                  <div>
                    <label className="text-xs font-bold text-gray-700 flex items-center gap-1.5 mb-1.5">
                      <Hash className="w-3.5 h-3.5 text-[#F2544B]" /> Report No <span className="text-[10px] text-gray-400 font-normal">(optional / auto-generated if blank)</span>
                    </label>
                    <div className="relative">
                      <Hash className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        value={form.report_no || ''}
                        onChange={e => setForm({ ...form, report_no: e.target.value })}
                        placeholder="e.g. KAL-4412 (leave blank to auto-generate)"
                        className="w-full pl-10 pr-3.5 py-2.5 bg-gray-50/70 border border-gray-200/90 rounded-2xl text-xs font-mono font-medium text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#F2544B]/20 focus:border-[#F2544B] focus:bg-white transition-all shadow-2xs"
                      />
                    </div>
                  </div>
                )}

                {/* Date */}
                {isFieldVisible('sample_date') && (
                  <div>
                    <label className="text-xs font-bold text-gray-700 flex items-center gap-1.5 mb-1.5">
                      <Calendar className="w-3.5 h-3.5 text-[#F2544B]" /> Date *
                    </label>
                    <div className="relative">
                      <Calendar className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="date"
                        value={form.sample_date}
                        onChange={e => setForm({ ...form, sample_date: e.target.value })}
                        className="w-full pl-10 pr-3.5 py-2.5 bg-gray-50/70 border border-gray-200/90 rounded-2xl text-xs font-medium text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#F2544B]/20 focus:border-[#F2544B] focus:bg-white transition-all shadow-2xs cursor-pointer"
                      />
                    </div>
                  </div>
                )}

                {/* Customer Name */}
                {isFieldVisible('party_name') && (
                  <div>
                    <CustomerAutocomplete
                      label="Customer Name"
                      placeholder="Search or enter customer name..."
                      value={form.company_name || form.party_name || form.customer_name}
                      onChange={v => setForm(f => ({ ...f, company_name: v, party_name: v, customer_name: v }))}
                      onSelect={c => setForm(f => ({ ...f, company_name: c.name, party_name: c.name, customer_name: c.name, address: c.address || f.address || '' }))}
                    />
                  </div>
                )}

                {/* Address */}
                {isFieldVisible('party_name') && (
                  <div>
                    <label className="text-xs font-bold text-gray-700 flex items-center gap-1.5 mb-1.5">
                      <Building2 className="w-3.5 h-3.5 text-[#F2544B]" /> Address <span className="text-[10px] text-gray-400 font-normal">(optional / auto-fetched)</span>
                    </label>
                    <div className="relative">
                      <Building2 className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        value={form.address || ''}
                        onChange={e => setForm({ ...form, address: e.target.value })}
                        placeholder="e.g. 182-B, Main Road, Kangeyam (auto-fetched from party if available)"
                        className="w-full pl-10 pr-3.5 py-2.5 bg-gray-50/70 border border-gray-200/90 rounded-2xl text-xs font-medium text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#F2544B]/20 focus:border-[#F2544B] focus:bg-white transition-all shadow-2xs"
                      />
                    </div>
                  </div>
                )}

                {/* Sample Name */}
                {isFieldVisible('sample_name') && (
                  <div>
                    <label className="text-xs font-bold text-gray-700 flex items-center gap-1.5 mb-1.5">
                      <FlaskConical className="w-3.5 h-3.5 text-[#F2544B]" /> Sample Name
                    </label>
                    <div className="relative">
                      <FlaskConical className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        list="list-sample_name"
                        value={form.sample_name}
                        onChange={e => setForm({ ...form, sample_name: e.target.value })}
                        placeholder="e.g. CATTLE FEED, GHEE, WATER"
                        className="w-full pl-10 pr-3.5 py-2.5 bg-gray-50/70 border border-gray-200/90 rounded-2xl text-xs font-medium text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#F2544B]/20 focus:border-[#F2544B] focus:bg-white transition-all shadow-2xs"
                      />
                      <datalist id="list-sample_name">
                        {(suggestions.sample_name || []).map((item, idx) => (
                          <option key={idx} value={item} />
                        ))}
                      </datalist>
                    </div>
                  </div>
                )}

                {/* Vehicle No */}
                {isFieldVisible('vehicle_no') && (
                  <div>
                    <label className="text-xs font-bold text-gray-700 flex items-center gap-1.5 mb-1.5">
                      <Truck className="w-3.5 h-3.5 text-[#F2544B]" /> Vehicle No
                    </label>
                    <div className="relative">
                      <Truck className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        list="list-vehicle_no"
                        value={form.vehicle_no}
                        onChange={e => setForm({ ...form, vehicle_no: e.target.value })}
                        placeholder="e.g. TN 27 YY 3314"
                        className="w-full pl-10 pr-3.5 py-2.5 bg-gray-50/70 border border-gray-200/90 rounded-2xl text-xs font-medium text-gray-900 placeholder-gray-400 uppercase focus:outline-none focus:ring-2 focus:ring-[#F2544B]/20 focus:border-[#F2544B] focus:bg-white transition-all shadow-2xs"
                      />
                      <datalist id="list-vehicle_no">
                        {(suggestions.vehicle_no || []).map((item, idx) => (
                          <option key={idx} value={item} />
                        ))}
                      </datalist>
                    </div>
                  </div>
                )}

                {/* Bill No */}
                {isFieldVisible('bill_no') && (
                  <div>
                    <label className="text-xs font-bold text-gray-700 flex items-center gap-1.5 mb-1.5">
                      <Hash className="w-3.5 h-3.5 text-[#F2544B]" /> Bill No <span className="text-[10px] text-gray-400 font-normal">(optional)</span>
                    </label>
                    <input
                      list="list-bill_no"
                      value={form.bill_no}
                      onChange={e => setForm({ ...form, bill_no: e.target.value })}
                      placeholder="e.g. BL-1002"
                      className="w-full px-3.5 py-2.5 bg-gray-50/70 border border-gray-200/90 rounded-2xl text-xs font-medium text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#F2544B]/20 focus:border-[#F2544B] focus:bg-white transition-all shadow-2xs"
                    />
                    <datalist id="list-bill_no">
                      {(suggestions.bill_no || []).map((item, idx) => (
                        <option key={idx} value={item} />
                      ))}
                    </datalist>
                  </div>
                )}

                {/* Quantity / Tons / Bags */}
                {isFieldVisible('bags_tons') && (
                  <div>
                    <label className="text-xs font-bold text-gray-700 flex items-center gap-1.5 mb-1.5">
                      <Package className="w-3.5 h-3.5 text-[#F2544B]" /> {selectedType?.quantity_label || 'Tons / Bags'}
                    </label>
                    <div className="relative">
                      <Package className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        list="list-bags_tons"
                        value={form.bags_tons}
                        onChange={e => setForm({ ...form, bags_tons: e.target.value })}
                        placeholder={
                          selectedType?.quantity_label === 'Unit'
                            ? 'e.g. 50 Units'
                            : (selectedType?.quantity_label === 'Tons'
                                ? 'e.g. 20 Tons'
                                : 'e.g. 40 Bags / 20 Tons')
                        }
                        className="w-full pl-10 pr-3.5 py-2.5 bg-gray-50/70 border border-gray-200/90 rounded-2xl text-xs font-medium text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#F2544B]/20 focus:border-[#F2544B] focus:bg-white transition-all shadow-2xs"
                      />
                      <datalist id="list-bags_tons">
                        {(suggestions.bags_tons || []).map((item, idx) => (
                          <option key={idx} value={item} />
                        ))}
                      </datalist>
                    </div>
                  </div>
                )}

                {/* Buyer */}
                {isFieldVisible('buyer') && (
                  <div>
                    <label className="text-xs font-bold text-gray-700 flex items-center gap-1.5 mb-1.5">
                      <UserCheck className="w-3.5 h-3.5 text-[#F2544B]" /> Buyer
                    </label>
                    <div className="relative">
                      <UserCheck className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        list="list-buyer"
                        value={form.buyer}
                        onChange={e => setForm({ ...form, buyer: e.target.value })}
                        placeholder="e.g. ABC Foods Pvt Ltd"
                        className="w-full pl-10 pr-3.5 py-2.5 bg-gray-50/70 border border-gray-200/90 rounded-2xl text-xs font-medium text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#F2544B]/20 focus:border-[#F2544B] focus:bg-white transition-all shadow-2xs"
                      />
                      <datalist id="list-buyer">
                        {(suggestions.buyer || []).map((item, idx) => (
                          <option key={idx} value={item} />
                        ))}
                      </datalist>
                    </div>
                  </div>
                )}

                {/* Seller */}
                {isFieldVisible('seller') && (
                  <div>
                    <label className="text-xs font-bold text-gray-700 flex items-center gap-1.5 mb-1.5">
                      <Store className="w-3.5 h-3.5 text-[#F2544B]" /> Seller
                    </label>
                    <div className="relative">
                      <Store className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        list="list-seller"
                        value={form.seller}
                        onChange={e => setForm({ ...form, seller: e.target.value })}
                        placeholder="e.g. XYZ Agro Traders"
                        className="w-full pl-10 pr-3.5 py-2.5 bg-gray-50/70 border border-gray-200/90 rounded-2xl text-xs font-medium text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#F2544B]/20 focus:border-[#F2544B] focus:bg-white transition-all shadow-2xs"
                      />
                      <datalist id="list-seller">
                        {(suggestions.seller || []).map((item, idx) => (
                          <option key={idx} value={item} />
                        ))}
                      </datalist>
                    </div>
                  </div>
                )}

                {/* Depositer Name */}
                {isFieldVisible('depositor_name') && (
                  <div>
                    <label className="text-xs font-bold text-gray-700 flex items-center gap-1.5 mb-1.5">
                      <User className="w-3.5 h-3.5 text-[#F2544B]" /> Depositer Name
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        list="list-depositor_name"
                        value={form.depositor_name || ''}
                        onChange={e => setForm({ ...form, depositor_name: e.target.value })}
                        placeholder="e.g. Ramesh Kumar"
                        className="w-full pl-10 pr-3.5 py-2.5 bg-gray-50/70 border border-gray-200/90 rounded-2xl text-xs font-medium text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#F2544B]/20 focus:border-[#F2544B] focus:bg-white transition-all shadow-2xs"
                      />
                      <datalist id="list-depositor_name">
                        {(suggestions.depositor_name || []).map((item, idx) => (
                          <option key={idx} value={item} />
                        ))}
                      </datalist>
                    </div>
                  </div>
                )}

                {/* CID No */}
                {isFieldVisible('cid_no') && (
                  <div>
                    <label className="text-xs font-bold text-gray-700 flex items-center gap-1.5 mb-1.5">
                      <Hash className="w-3.5 h-3.5 text-[#F2544B]" /> CID No
                    </label>
                    <div className="relative">
                      <Hash className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        list="list-cid_no"
                        value={form.cid_no || ''}
                        onChange={e => setForm({ ...form, cid_no: e.target.value })}
                        placeholder="e.g. CID-8849"
                        className="w-full pl-10 pr-3.5 py-2.5 bg-gray-50/70 border border-gray-200/90 rounded-2xl text-xs font-medium text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#F2544B]/20 focus:border-[#F2544B] focus:bg-white transition-all shadow-2xs"
                      />
                      <datalist id="list-cid_no">
                        {(suggestions.cid_no || []).map((item, idx) => (
                          <option key={idx} value={item} />
                        ))}
                      </datalist>
                    </div>
                  </div>
                )}

                {/* SI No */}
                {isFieldVisible('si_no') && (
                  <div>
                    <label className="text-xs font-bold text-gray-700 flex items-center gap-1.5 mb-1.5">
                      <Hash className="w-3.5 h-3.5 text-[#F2544B]" /> SI No
                    </label>
                    <div className="relative">
                      <Hash className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        list="list-si_no"
                        value={form.si_no || ''}
                        onChange={e => setForm({ ...form, si_no: e.target.value })}
                        placeholder="e.g. SI-102"
                        className="w-full pl-10 pr-3.5 py-2.5 bg-gray-50/70 border border-gray-200/90 rounded-2xl text-xs font-medium text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#F2544B]/20 focus:border-[#F2544B] focus:bg-white transition-all shadow-2xs"
                      />
                      <datalist id="list-si_no">
                        {(suggestions.si_no || []).map((item, idx) => (
                          <option key={idx} value={item} />
                        ))}
                      </datalist>
                    </div>
                  </div>
                )}

                {/* Lot No */}
                {isFieldVisible('lot_no') && (
                  <div>
                    <label className="text-xs font-bold text-gray-700 flex items-center gap-1.5 mb-1.5">
                      <Tag className="w-3.5 h-3.5 text-[#F2544B]" /> Lot No
                    </label>
                    <div className="relative">
                      <Tag className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        list="list-lot_no"
                        value={form.lot_no || ''}
                        onChange={e => setForm({ ...form, lot_no: e.target.value })}
                        placeholder="e.g. LOT-2026/04"
                        className="w-full pl-10 pr-3.5 py-2.5 bg-gray-50/70 border border-gray-200/90 rounded-2xl text-xs font-medium text-gray-900 placeholder-gray-400 uppercase focus:outline-none focus:ring-2 focus:ring-[#F2544B]/20 focus:border-[#F2544B] focus:bg-white transition-all shadow-2xs"
                      />
                      <datalist id="list-lot_no">
                        {(suggestions.lot_no || []).map((item, idx) => (
                          <option key={idx} value={item} />
                        ))}
                      </datalist>
                    </div>
                  </div>
                )}

                {/* Nature of Sample */}
                {isFieldVisible('nature_of_sample') && (
                  <div>
                    <label className="text-xs font-bold text-gray-700 flex items-center gap-1.5 mb-1.5">
                      <ClipboardList className="w-3.5 h-3.5 text-[#F2544B]" /> Nature of Sample
                    </label>
                    <div className="relative">
                      <ClipboardList className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        list="list-nature_of_sample"
                        value={form.nature_of_sample}
                        onChange={e => setForm({ ...form, nature_of_sample: e.target.value })}
                        placeholder="e.g. Solid Pellet / Liquid / Powder"
                        className="w-full pl-10 pr-3.5 py-2.5 bg-gray-50/70 border border-gray-200/90 rounded-2xl text-xs font-medium text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#F2544B]/20 focus:border-[#F2544B] focus:bg-white transition-all shadow-2xs"
                      />
                      <datalist id="list-nature_of_sample">
                        {(suggestions.nature_of_sample || []).map((item, idx) => (
                          <option key={idx} value={item} />
                        ))}
                      </datalist>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Test Results */}
            <div className="pt-4 border-t border-gray-100">
              <h3 className="text-xs font-black text-[#D94137] uppercase tracking-wider">
                Test Results {showSpec ? '' : '(Specification hidden)'}
              </h3>
              {loadingParams ? (
                <p className="text-xs text-gray-500 py-4">Loading parameters...</p>
              ) : (
                (() => {
                  const activeTableCols = getDefaultTableColumns(selectedType || {}).filter(c => c.visible !== false);
                  return (
                    <div className="mt-3 overflow-hidden border border-gray-200/80 rounded-2xl shadow-sm bg-white">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="bg-[#FBE9E7] text-[11px] uppercase font-bold text-[#9B1C1C] border-b border-rose-100/60">
                            {activeTableCols.map(col => {
                              const cAlign = col.align || (col.key === 'parameter' ? 'left' : 'center');
                              return (
                                <th
                                  key={col.key}
                                  style={{ textAlign: cAlign }}
                                  className={`py-3 px-3.5 ${col.key === 's_no' ? 'w-12' : (col.key === 'result' ? 'w-36' : '')}`}
                                >
                                  {col.label}
                                </th>
                              );
                            })}
                            <th className="py-3 px-3.5 w-16 text-center">Include</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 bg-white">
                          {results.map((r, i) => {
                            const on = r.enabled !== false;
                            const sno = results.slice(0, i).filter(x => x.enabled !== false).length + (on ? 1 : 0);
                            return (
                              <tr key={r.parameter_id} className={on ? 'hover:bg-rose-50/30 transition-colors' : 'bg-gray-50/60 opacity-60'}>
                                {activeTableCols.map(col => {
                                  const cAlign = col.align || (col.key === 'parameter' ? 'left' : 'center');
                                  if (col.key === 's_no') {
                                    return (
                                      <td key={col.key} style={{ textAlign: cAlign }} className="py-2.5 px-3.5 font-bold text-gray-500">
                                        {on ? `${sno}.` : '—'}
                                      </td>
                                    );
                                  }
                                  if (col.key === 'parameter') {
                                    return (
                                      <td key={col.key} style={{ textAlign: cAlign }} className="py-2.5 px-3.5 font-bold text-gray-900">
                                        {r.name}
                                      </td>
                                    );
                                  }
                                  if (col.key === 'specification') {
                                    return (
                                      <td key={col.key} className="py-2.5 px-3.5">
                                        <input
                                          value={r.specification}
                                          disabled={!on}
                                          onChange={e => updateSpec(i, e.target.value)}
                                          style={{ textAlign: cAlign }}
                                          className="w-full px-3 py-1.5 bg-gray-50/70 border border-gray-200/90 rounded-xl text-xs font-medium text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#F2544B]/20 focus:border-[#F2544B] focus:bg-white transition-all disabled:bg-gray-100 disabled:text-gray-400"
                                        />
                                      </td>
                                    );
                                  }
                                  if (col.key === 'result') {
                                    const hasAffix = col.affix_type && col.affix_type !== 'none' && col.affix_value;
                                    const isAffixOn = r.affix_toggles?.['result'] !== false;
                                    const displayAffix = col.affix_value || r.unit || '';
                                    return (
                                      <td key={col.key} className="py-2.5 px-3.5">
                                        <div className="flex items-center gap-1.5">
                                          <input
                                            value={r.result}
                                            disabled={!on}
                                            onChange={e => updateResult(i, e.target.value)}
                                            placeholder="-"
                                            style={{ textAlign: cAlign }}
                                            className="w-full px-3 py-1.5 bg-gray-50/70 border border-gray-200/90 rounded-xl text-xs font-bold text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#F2544B]/20 focus:border-[#F2544B] focus:bg-white transition-all disabled:bg-gray-100 disabled:text-gray-400"
                                          />
                                          {hasAffix && (
                                            <button
                                              type="button"
                                              onClick={() => toggleRowAffix(i, 'result')}
                                              disabled={!on}
                                              title={isAffixOn ? `Affix "${col.affix_value}" ON for this row (Click to turn OFF)` : `Affix "${col.affix_value}" OFF for this row (Click to turn ON)`}
                                              className={`px-2 py-1 rounded-lg text-[11px] font-bold border transition-all shrink-0 select-none shadow-2xs ${
                                                isAffixOn
                                                  ? 'bg-rose-50 text-[#D94137] border-rose-300'
                                                  : 'bg-gray-100 text-gray-400 border-gray-300 line-through'
                                              }`}
                                            >
                                              {col.affix_value}
                                            </button>
                                          )}
                                          {!hasAffix && displayAffix && (
                                            <span className="text-[11px] font-bold text-[#F2544B] shrink-0 px-1">{displayAffix}</span>
                                          )}
                                        </div>
                                      </td>
                                    );
                                  }
                                  // Custom column
                                  const customVal = r.custom_values?.[col.label] ?? (r.custom_values?.[col.key] ?? '');
                                  const hasAffix = col.affix_type && col.affix_type !== 'none' && col.affix_value;
                                  const isAffixOn = r.affix_toggles?.[col.key || col.label] !== false;
                                  return (
                                    <td key={col.key} className="py-2.5 px-3.5">
                                      <div className="flex items-center gap-1.5">
                                        <input
                                          value={customVal}
                                          disabled={!on}
                                          onChange={e => updateCustomValue(i, col.label, e.target.value)}
                                          placeholder="-"
                                          style={{ textAlign: cAlign }}
                                          className="w-full px-3 py-1.5 bg-gray-50/70 border border-gray-200/90 rounded-xl text-xs font-medium text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#F2544B]/20 focus:border-[#F2544B] focus:bg-white transition-all disabled:bg-gray-100 disabled:text-gray-400"
                                        />
                                        {hasAffix && (
                                          <button
                                            type="button"
                                            onClick={() => toggleRowAffix(i, col.key || col.label)}
                                            disabled={!on}
                                            title={isAffixOn ? `Affix "${col.affix_value}" ON for this row (Click to turn OFF)` : `Affix "${col.affix_value}" OFF for this row (Click to turn ON)`}
                                            className={`px-2 py-1 rounded-lg text-[11px] font-bold border transition-all shrink-0 select-none shadow-2xs ${
                                              isAffixOn
                                                ? 'bg-rose-50 text-[#D94137] border-rose-300'
                                                : 'bg-gray-100 text-gray-400 border-gray-300 line-through'
                                            }`}
                                          >
                                            {col.affix_value}
                                          </button>
                                        )}
                                      </div>
                                    </td>
                                  );
                                })}
                                <td className="py-2.5 px-3.5 text-center">
                                  <input
                                    type="checkbox"
                                    checked={on}
                                    onChange={() => toggleEnabled(i)}
                                    title={on ? 'Included in report & PDF' : 'Excluded from report & PDF'}
                                    className="w-4 h-4 rounded text-[#F2544B] focus:ring-[#F2544B] accent-[#F2544B] cursor-pointer"
                                  />
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  );
                })()
              )}
            </div>

            {/* Remarks (Separately at the bottom with ON/OFF Checkbox) */}
            <div className="pt-4 border-t border-gray-100">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <label className="text-xs font-bold text-gray-800 flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={enableRemarks}
                    onChange={e => {
                      const on = e.target.checked;
                      setEnableRemarks(on);
                      if (on && (!form.remarks || form.remarks.trim() === '')) {
                        const sel = types.find(t => String(t.id) === String(form.report_type_id));
                        setForm(f => ({ ...f, remarks: sel?.default_remarks || 'The difference between the RM Test and the RM Double Wash Test results should be within 2. If the difference is within this specified limit, the sample will be considered as Pass. If it exceeds this limit, the sample will be considered as Fail.' }));
                      }
                    }}
                    className="w-4 h-4 rounded text-[#F2544B] focus:ring-[#F2544B] accent-[#F2544B]"
                  />
                  <MessageSquare className="w-4 h-4 text-[#F2544B]" />
                  <span>Remarks {enableRemarks ? <span className="text-[10px] text-[#D94137] font-bold">(ON - Included in PDF)</span> : <span className="text-[10px] text-gray-400 font-normal">(OFF - Excluded from PDF)</span>}</span>
                </label>
                {enableRemarks && (
                  <button
                    type="button"
                    onClick={() => setForm(f => ({ ...f, remarks: 'The difference between the RM Test and the RM Double Wash Test results should be within 2. If the difference is within this specified limit, the sample will be considered as Pass. If it exceeds this limit, the sample will be considered as Fail.' }))}
                    className="text-[11px] font-bold text-[#D94137] bg-rose-50 hover:bg-rose-100 border border-rose-200 px-3 py-1 rounded-xl transition-all shadow-2xs"
                    title="Insert standard RM Test comparison note"
                  >
                    + RM Test Note
                  </button>
                )}
              </div>
              {enableRemarks && (
                <div className="relative mt-2">
                  <MessageSquare className="w-4 h-4 text-gray-400 absolute left-3.5 top-3 pointer-events-none" />
                  <textarea
                    rows={2}
                    value={form.remarks || ''}
                    onChange={e => setForm({ ...form, remarks: e.target.value })}
                    placeholder="e.g. The difference between the RM Test and the RM Double Wash Test results should be within 2..."
                    className="w-full pl-10 pr-3.5 py-2.5 bg-gray-50/70 border border-gray-200/90 rounded-2xl text-xs font-medium text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#F2544B]/20 focus:border-[#F2544B] focus:bg-white transition-all shadow-2xs resize-y"
                  />
                </div>
              )}
            </div>

            {/* Notes (Separately at the bottom with ON/OFF Checkbox) */}
            <div className="pt-4 border-t border-gray-100">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <label className="text-xs font-bold text-gray-800 flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={enableNotes}
                    onChange={e => {
                      const on = e.target.checked;
                      setEnableNotes(on);
                      if (on && (!form.notes || form.notes.trim() === '')) {
                        const sel = types.find(t => String(t.id) === String(form.report_type_id));
                        setForm(f => ({ ...f, notes: sel?.default_notes || '' }));
                      }
                    }}
                    className="w-4 h-4 rounded text-[#F2544B] focus:ring-[#F2544B] accent-[#F2544B]"
                  />
                  <MessageSquare className="w-4 h-4 text-[#F2544B]" />
                  <span>Notes {enableNotes ? <span className="text-[10px] text-[#D94137] font-bold">(ON - Included in PDF)</span> : <span className="text-[10px] text-gray-400 font-normal">(OFF - Excluded from PDF)</span>}</span>
                </label>
              </div>
              {enableNotes && (
                <div className="relative mt-2">
                  <MessageSquare className="w-4 h-4 text-gray-400 absolute left-3.5 top-3 pointer-events-none" />
                  <textarea
                    rows={2}
                    value={form.notes || ''}
                    onChange={e => setForm({ ...form, notes: e.target.value })}
                    placeholder="e.g. Terms & conditions or specific notes for this report..."
                    className="w-full pl-10 pr-3.5 py-2.5 bg-gray-50/70 border border-gray-200/90 rounded-2xl text-xs font-medium text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#F2544B]/20 focus:border-[#F2544B] focus:bg-white transition-all shadow-2xs resize-y"
                  />
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="flex flex-wrap gap-3 pt-4 border-t border-gray-100">
              <button
                disabled={saving || isDemo}
                onClick={() => save(false)}
                className="px-6 py-2.5 rounded-2xl bg-gradient-to-r from-[#F2544B] to-[#D94137] hover:from-[#D94137] hover:to-[#F2544B] text-white font-bold text-xs shadow-[0_4px_14px_rgba(242,84,75,0.25)] hover:scale-[1.01] active:scale-[0.99] transition-all disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Report'}
              </button>
              <button
                disabled={saving || isDemo}
                onClick={() => save(false, true)}
                className="px-6 py-2.5 rounded-2xl bg-white border border-rose-200 text-[#B3261E] font-bold text-xs hover:bg-rose-50 hover:scale-[1.01] active:scale-[0.99] transition-all disabled:opacity-50 shadow-2xs"
              >
                Save as Draft
              </button>
              <button
                disabled={saving || isDemo}
                onClick={() => save(true)}
                className="px-6 py-2.5 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-500 text-white font-bold text-xs shadow-[0_4px_14px_rgba(245,158,11,0.25)] hover:scale-[1.01] active:scale-[0.99] transition-all disabled:opacity-50"
              >
                Save &amp; Generate PDF
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
