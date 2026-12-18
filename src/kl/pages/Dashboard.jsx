import React, { useEffect, useState } from 'react';
import api, { openPdf } from '../services/api';
import { NewReport } from './NewReport';
import {
  FilePlus,
  Eye,
  Pencil,
  FileText,
  Calendar,
  ChevronRight,
  TrendingUp,
  Globe,
  CalendarClock,
  ArrowUpRight,
  X,
  Search,
  FlaskConical,
  Sparkles,
} from 'lucide-react';

const toLocalISO = (d) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const todayISO = () => toLocalISO(new Date());

const firstDayISO = () => {
  const d = new Date();
  d.setDate(1);
  return toLocalISO(d);
};

export const Dashboard = ({ setActiveTab, setSelectedReportId }) => {
  const [metrics, setMetrics] = useState({ total_reports: 0, today_reports: 0, month_reports: 0 });
  const [traffic, setTraffic] = useState({ total_visits: 0, today_visits: 0, unique_ips: 0 });
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);

  // New Report popup -> type pick -> full screen form
  const [pickerOpen, setPickerOpen] = useState(false);
  const [types, setTypes] = useState([]);
  const [typesLoading, setTypesLoading] = useState(false);
  const [typeSearch, setTypeSearch] = useState('');
  const [fullFormOpen, setFullFormOpen] = useState(false);
  const [selectedTypeId, setSelectedTypeId] = useState(null);

  const openPicker = async () => {
    setTypeSearch('');
    setPickerOpen(true);
    if (!types.length) {
      setTypesLoading(true);
      try {
        const r = await api.get('/report-types?active=1');
        setTypes((r.data || []).filter(t => t.active !== false));
      } catch {} finally {
        setTypesLoading(false);
      }
    }
  };

  const chooseType = (typeId) => {
    setSelectedTypeId(typeId);
    setPickerOpen(false);
    setFullFormOpen(true);
  };

  const handleSaved = (report, status) => {
    setFullFormOpen(false);
    setSelectedTypeId(null);
    loadDashboard();
    if (status === 'draft') {
      setActiveTab('reports');
    } else if (setSelectedReportId) {
      setSelectedReportId(report.id);
      setActiveTab('view-report');
    }
  };

  const typeQuery = typeSearch.trim().toLowerCase();
  const filteredTypes = types.filter(t => !typeQuery
    || (t.name || '').toLowerCase().includes(typeQuery)
    || (t.default_nature_of_sample || '').toLowerCase().includes(typeQuery));
  const selectedTypeName = types.find(t => String(t.id) === String(selectedTypeId))?.name || '';

  // Date range filter
  const [fromDate, setFromDate] = useState(firstDayISO);
  const [toDate, setToDate] = useState(todayISO);

  const loadDashboard = async (from = fromDate, to = toDate) => {
    setLoading(true);
    try {
      const [res, trafRes] = await Promise.all([
        api.get('/dashboard', { params: { from, to } }),
        api.get('/traffic/stats').catch(() => ({ data: { total_visits: 0, today_visits: 0 } })),
      ]);
      setMetrics(res.data.metrics || {});
      setRecent(res.data.recent_reports || []);
      setTraffic(trafRes.data || { total_visits: 0, today_visits: 0, unique_ips: 0 });
    } catch {} finally {
      setLoading(false);
    }
  };

  const applyFilter = () => {
    let from = fromDate;
    let to = toDate;
    if (from && to && from > to) {
      [from, to] = [to, from];
      setFromDate(from);
      setToDate(to);
    }
    loadDashboard(from, to);
  };

  useEffect(() => {
    loadDashboard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="space-y-6">
      {/* Top Header: Title & Subtitle + Date Filter + New Report Button */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-gray-900 tracking-tight">Dashboard</h1>
          <p className="text-xs text-gray-400 font-medium mt-0.5">
            Laboratory Report Management System
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          {/* Date Filter Bar */}
          <div className="bg-white rounded-2xl px-3 py-1.5 shadow-[0_2px_8px_rgba(0,0,0,0.02)] border border-white/90 flex items-center gap-2 text-xs text-gray-700">
            <div className="flex items-center gap-1.5 text-gray-500 font-semibold px-1">
              <Calendar className="w-3.5 h-3.5 text-gray-400" />
              <input
                type="date"
                value={fromDate}
                max={toDate || undefined}
                onChange={(e) => setFromDate(e.target.value)}
                className="bg-transparent text-xs font-semibold text-gray-700 outline-none focus:text-[#F2544B] cursor-pointer"
              />
            </div>
            <span className="text-gray-400 text-[11px] font-medium">to</span>
            <div className="flex items-center gap-1.5 text-gray-500 font-semibold px-1">
              <Calendar className="w-3.5 h-3.5 text-gray-400" />
              <input
                type="date"
                value={toDate}
                min={fromDate || undefined}
                onChange={(e) => setToDate(e.target.value)}
                className="bg-transparent text-xs font-semibold text-gray-700 outline-none focus:text-[#F2544B] cursor-pointer"
              />
            </div>
            <button
              onClick={applyFilter}
              className="bg-[#0E2030] hover:bg-black text-white px-3 py-1 rounded-xl text-xs font-bold transition-all shadow-xs"
            >
              Apply
            </button>
          </div>

          {/* New Report Action Button */}
          <button
            onClick={openPicker}
            className="bg-[#F2544B] hover:bg-[#D94137] text-white px-5 py-2.5 rounded-2xl font-bold text-xs inline-flex items-center gap-2 shadow-sm transition-all hover:scale-[1.01] active:scale-[0.99]"
          >
            <FilePlus className="w-4 h-4" /> + New Report
          </button>
        </div>
      </div>

      {/* STAT CARDS CONTAINER (CORRECT DATA TEXT FROM ATTACHED SCREENSHOT) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        
        {/* Card 1: TOTAL REPORTS */}
        <div className="bg-white rounded-3xl p-6 border border-rose-100/70 shadow-[0_4px_25px_rgba(242,84,75,0.03)] flex flex-col justify-between hover:shadow-md transition-all min-h-[168px]">
          <div className="flex items-start justify-between">
            <span className="text-[#F2544B] text-xs font-black tracking-wider flex items-center gap-1.5 uppercase">
              TOTAL REPORTS <ArrowUpRight className="w-3.5 h-3.5 text-[#F2544B]/60" />
            </span>
            <div className="w-10 h-10 rounded-2xl bg-[#FEF2F2] flex items-center justify-center text-[#F2544B] shrink-0">
              <FileText className="w-5 h-5 stroke-[2.2]" />
            </div>
          </div>
          <p className="text-4xl font-black text-gray-900 tracking-tight leading-none my-3">
            {metrics.total_reports || 0}
          </p>
          <div className="flex items-center justify-between pt-1 border-t border-gray-50">
            <span className="text-xs font-medium text-gray-400">
              All time created
            </span>
            <button
              onClick={() => setActiveTab('reports')}
              className="text-xs font-bold text-gray-400 hover:text-gray-700 flex items-center gap-1 transition-colors"
            >
              View all <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Card 2: TODAY'S REPORTS */}
        <div className="bg-white rounded-3xl p-6 border border-sky-100/70 shadow-[0_4px_25px_rgba(14,165,233,0.03)] flex flex-col justify-between hover:shadow-md transition-all min-h-[168px]">
          <div className="flex items-start justify-between">
            <span className="text-[#0284C7] text-xs font-black tracking-wider flex items-center gap-1.5 uppercase">
              TODAY&apos;S REPORTS <ArrowUpRight className="w-3.5 h-3.5 text-[#0284C7]/60" />
            </span>
            <div className="w-10 h-10 rounded-2xl bg-[#E0F2FE] flex items-center justify-center text-[#0284C7] shrink-0">
              <CalendarClock className="w-5 h-5 stroke-[2.2]" />
            </div>
          </div>
          <p className="text-4xl font-black text-gray-900 tracking-tight leading-none my-3">
            {metrics.today_reports || 0}
          </p>
          <div className="flex items-center justify-between pt-1 border-t border-gray-50">
            <span className="text-xs font-medium text-gray-400">
              Created now
            </span>
            <button
              onClick={() => setActiveTab('reports')}
              className="text-xs font-bold text-gray-400 hover:text-gray-700 flex items-center gap-1 transition-colors"
            >
              View today <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Card 3: THIS MONTH */}
        <div className="bg-white rounded-3xl p-6 border border-amber-100/70 shadow-[0_4px_25px_rgba(245,158,11,0.03)] flex flex-col justify-between hover:shadow-md transition-all min-h-[168px]">
          <div className="flex items-start justify-between">
            <span className="text-[#D97706] text-xs font-black tracking-wider flex items-center gap-1.5 uppercase">
              THIS MONTH <ArrowUpRight className="w-3.5 h-3.5 text-[#D97706]/60" />
            </span>
            <div className="w-10 h-10 rounded-2xl bg-[#FEF3C7] flex items-center justify-center text-[#D97706] shrink-0">
              <TrendingUp className="w-5 h-5 stroke-[2.2]" />
            </div>
          </div>
          <p className="text-4xl font-black text-gray-900 tracking-tight leading-none my-3">
            {metrics.month_reports || 0}
          </p>
          <div className="flex items-center justify-between pt-1 border-t border-gray-50">
            <span className="text-xs font-medium text-gray-400">
              Current billing month
            </span>
            <button
              onClick={() => setActiveTab('reports')}
              className="text-xs font-bold text-gray-400 hover:text-gray-700 flex items-center gap-1 transition-colors"
            >
              View month <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Card 4: WEB TRAFFIC */}
        <div className="bg-white rounded-3xl p-6 border border-rose-100/70 shadow-[0_4px_25px_rgba(217,65,55,0.03)] flex flex-col justify-between hover:shadow-md transition-all min-h-[168px]">
          <div className="flex items-start justify-between">
            <span className="text-[#D94137] text-xs font-black tracking-wider flex items-center gap-1.5 uppercase">
              WEB TRAFFIC <ArrowUpRight className="w-3.5 h-3.5 text-[#D94137]/60" />
            </span>
            <div className="w-10 h-10 rounded-2xl bg-[#FEF2F2] flex items-center justify-center text-[#D94137] shrink-0">
              <Globe className="w-5 h-5 stroke-[2.2]" />
            </div>
          </div>
          <p className="text-4xl font-black text-gray-900 tracking-tight leading-none my-3">
            {traffic.total_visits?.toLocaleString() || 0}
          </p>
          <div className="flex items-center justify-between pt-1 border-t border-gray-50">
            <span className="text-xs font-medium text-gray-400">
              {traffic.today_visits || 0} visits today
            </span>
            <button
              onClick={() => setActiveTab('enquiries')}
              className="text-xs font-bold text-gray-400 hover:text-gray-700 flex items-center gap-1 transition-colors"
            >
              View traffic <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

      </div>

      {/* TABLE CONTAINER: RECENT REPORTS */}
      <div className="bg-white rounded-3xl p-6 shadow-sm border border-neutral-100/80 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-black text-gray-900 tracking-tight">Recent Reports</h2>
            <p className="text-xs text-gray-400 font-medium mt-0.5">
              Laboratory Report Management System • Live Feed
            </p>
          </div>
          <button
            onClick={() => setActiveTab('reports')}
            className="text-xs font-bold text-gray-500 hover:text-gray-900 flex items-center gap-1 transition-colors"
          >
            View all <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {loading ? (
          <div className="py-12 text-center text-xs text-gray-400 font-medium">Loading reports...</div>
        ) : recent.length === 0 ? (
          <div className="py-12 text-center text-xs text-gray-400 font-medium">
            No reports yet. Click &quot;+ New Report&quot; to create one.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-separate border-spacing-y-1">
              {/* Lavender Header Strip matching reference UI */}
              <thead>
                <tr className="bg-[#FBE9E7] text-[#9B1C1C] text-[11px] font-black uppercase tracking-wider">
                  <th className="py-3 px-4 rounded-l-2xl">REPORT NO</th>
                  <th className="py-3 px-4">DATE</th>
                  <th className="py-3 px-4">CUSTOMER</th>
                  <th className="py-3 px-4">TYPE</th>
                  <th className="py-3 px-4">SAMPLE</th>
                  <th className="py-3 px-4">BY</th>
                  <th className="py-3 px-4 text-right rounded-r-2xl">ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((r) => (
                  <tr key={r.id} className="hover:bg-rose-50/70 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-[#D94137]">
                      {r.report_no}
                    </td>
                    <td className="py-3 px-4 text-gray-500 font-medium">
                      {r.sample_date ? r.sample_date.split('T')[0] : r.created_at?.split('T')[0]}
                    </td>
                    <td className="py-3 px-4 font-bold text-gray-900">
                      {r.party_name || r.customer_name || '-'}
                    </td>
                    <td className="py-3 px-4 text-gray-600 font-medium">
                      {r.report_type?.name || '-'}
                    </td>
                    <td className="py-3 px-4 text-gray-600 font-medium">
                      {r.sample_name || r.nature_of_sample || '-'}
                    </td>
                    <td className="py-3 px-4 text-gray-500 font-medium">
                      {r.creator?.name || '-'}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => {
                            setSelectedReportId(r.id);
                            setActiveTab('view-report');
                          }}
                          className="p-1.5 rounded-xl hover:bg-[#FEF2F2] text-[#F2544B] transition-colors"
                          title="View"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            setSelectedReportId(r.id);
                            setActiveTab('edit-report');
                          }}
                          className="p-1.5 rounded-xl hover:bg-gray-100 text-gray-700 transition-colors"
                          title="Edit"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => openPdf(r.id)}
                          className="p-1.5 rounded-xl hover:bg-rose-50 text-rose-700 transition-colors"
                          title="PDF"
                        >
                          <FileText className="w-3.5 h-3.5" />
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

      {/* Report type picker popup */}
      {pickerOpen && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/55 backdrop-blur-sm" onClick={() => setPickerOpen(false)} />
          <div className="relative flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-white shadow-[0_30px_80px_rgba(15,23,42,0.35)] ring-1 ring-rose-100">
            <div className="relative overflow-hidden bg-gradient-to-r from-[#B3261E] via-[#D94137] to-[#F2544B] px-5 py-5 sm:px-6">
              <div className="pointer-events-none absolute -right-10 -top-16 h-40 w-40 rounded-full bg-white/10" />
              <div className="pointer-events-none absolute -bottom-20 right-24 h-36 w-36 rounded-full bg-[#C99A2E]/25" />
              <div className="relative flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-white ring-1 ring-white/25 backdrop-blur-sm">
                    <Sparkles className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-amber-100/90">Chendur Foods · Laboratory</p>
                    <h2 className="text-xl font-black tracking-tight text-white">New Report</h2>
                    <p className="text-[11px] font-medium text-rose-50/90">Select a report type to open the full screen form</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setPickerOpen(false)}
                  className="rounded-xl bg-white/10 p-2 text-white transition hover:bg-white/25"
                  title="Close"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="border-b border-rose-100/80 px-5 py-3 sm:px-6">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-rose-300" />
                <input
                  autoFocus
                  value={typeSearch}
                  onChange={e => setTypeSearch(e.target.value)}
                  placeholder="Search report type..."
                  className="w-full rounded-2xl border border-rose-100 bg-rose-50/40 py-2.5 pl-10 pr-3.5 text-xs font-semibold text-slate-800 outline-none transition focus:border-[#F2544B] focus:bg-white focus:ring-4 focus:ring-rose-100"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4 sm:px-6">
              {typesLoading ? (
                <div className="py-10 text-center text-xs font-semibold text-slate-400">Loading report types...</div>
              ) : filteredTypes.length === 0 ? (
                <div className="py-10 text-center text-xs font-semibold text-slate-400">No report type found.</div>
              ) : (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {filteredTypes.map(t => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => chooseType(t.id)}
                      className="group flex items-center gap-3 rounded-2xl border border-rose-100 bg-white p-3.5 text-left shadow-2xs transition-all hover:-translate-y-0.5 hover:border-[#F2544B]/40 hover:shadow-[0_10px_24px_rgba(242,84,75,0.16)]"
                    >
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FEF2F2] to-rose-100 text-[#D94137] ring-1 ring-rose-100 transition group-hover:from-[#F2544B] group-hover:to-[#D94137] group-hover:text-white">
                        <FlaskConical className="h-5 w-5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-black text-slate-900">{t.name}</span>
                        <span className="block truncate text-[11px] font-semibold text-slate-400">{t.default_nature_of_sample || 'Sample analysis'}</span>
                      </span>
                      <ChevronRight className="h-4 w-4 shrink-0 text-slate-300 transition group-hover:text-[#F2544B]" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="border-t border-rose-100/80 bg-rose-50/40 px-5 py-3 text-center text-[11px] font-semibold text-slate-500 sm:px-6">
              You can save the report as a draft and finish it later.
            </div>
          </div>
        </div>
      )}

      {/* Full screen report form */}
      {fullFormOpen && (
        <div className="fixed inset-0 z-[100] flex flex-col bg-gradient-to-br from-rose-50 via-white to-amber-50">
          <div className="flex items-center justify-between gap-3 border-b border-rose-100 bg-white/95 px-4 py-3 shadow-sm backdrop-blur sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#F2544B] to-[#D94137] text-white shadow-md shadow-rose-200">
                <FlaskConical className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-rose-400">Chendur Foods · Laboratory</p>
                <p className="truncate text-sm font-black text-slate-900">
                  New Report{selectedTypeName ? ` · ${selectedTypeName}` : ''}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => { setFullFormOpen(false); setSelectedTypeId(null); }}
              className="inline-flex items-center gap-1.5 rounded-2xl border border-rose-100 bg-white px-3.5 py-2 text-xs font-bold text-[#B3261E] shadow-2xs transition hover:bg-rose-50"
              title="Close form"
            >
              <X className="h-4 w-4" /> Close
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-3 py-5 sm:px-6 sm:py-6">
            <div className="mx-auto w-full max-w-5xl">
              <NewReport
                setActiveTab={setActiveTab}
                setSelectedReportId={setSelectedReportId}
                initialTypeId={selectedTypeId}
                onSaved={handleSaved}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
export default Dashboard;
