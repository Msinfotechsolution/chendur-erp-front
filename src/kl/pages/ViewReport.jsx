import React, { useEffect, useState } from 'react';
import api, { openPdf, openWord, downloadWord, openInvoicePdf, downloadInvoicePdf, openInvoiceWord, downloadInvoiceWord, printReport } from '../services/api';
import { Printer, FileText, Pencil, ArrowLeft, FileDown, FileType } from 'lucide-react';
import { useToast } from '../components/common/Toast';
import { useAuth } from '../context/AuthContext';

export const ViewReport = ({ reportId, setActiveTab, setSelectedReportId }) => {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [invoice, setInvoice] = useState(null);
  const [pdfUrl, setPdfUrl] = useState('');
  const [pdfError, setPdfError] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(true);
  const { addToast } = useToast();
  const { isDemo } = useAuth();

  useEffect(() => {
    if (!reportId) return;
    setLoading(true);
    api.get(`/reports/${reportId}`).then(r => setReport(r.data)).catch(() => addToast('Failed to load report', 'error')).finally(() => setLoading(false));
    api.get(`/reports/${reportId}/invoice`).then(r => setInvoice(r.data)).catch(() => setInvoice(null));
  }, [reportId]);

  // Load the real PDF (same file as PDF download) and show it in the page.
  useEffect(() => {
    if (!reportId) return;
    let objectUrl = '';
    setPdfUrl('');
    setPdfError(false);
    setPdfLoading(true);
    api.get(`/reports/${reportId}/pdf`, { responseType: 'blob' })
      .then(res => {
        const blob = new Blob([res.data], { type: 'application/pdf' });
        objectUrl = URL.createObjectURL(blob);
        setPdfUrl(objectUrl);
      })
      .catch(() => setPdfError(true))
      .finally(() => setPdfLoading(false));
    return () => { if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [reportId]);

  if (loading) return <div className="p-8 text-center text-xs text-[#6B7280]">Loading...</div>;
  if (!report) return <div className="p-8 text-center text-xs text-red-600">Report not found</div>;

  const handlePdf = () => { try { openPdf(report.id); } catch { addToast('PDF opening failed', 'error'); } };
  const handlePrint = () => { try { printReport(report.id); } catch { addToast('Print failed', 'error'); } };
  const handleWord = () => { try { openWord(report.id); } catch { addToast('Word open failed', 'error'); } };
  const handleWordDownload = () => { try { downloadWord(report.id, `${report.report_type?.name || 'REPORT'} (${report.report_no}).doc`); addToast('Word downloading'); } catch { addToast('Word download failed', 'error'); } };
  const handleInvoiceWord = () => { try { openInvoiceWord(report.id); addToast('Invoice Word opening'); } catch { addToast('Invoice Word failed', 'error'); } };
  const handleInvoiceWordDownload = () => { try { downloadInvoiceWord(report.id, `${invoice?.invoice_no || 'invoice'}.doc`); addToast('Invoice Word downloading'); } catch { addToast('Invoice Word download failed', 'error'); } };
  const handleInvoicePdf = () => { try { openInvoicePdf(report.id); } catch { addToast('Invoice PDF failed', 'error'); } };
  const handleInvoiceDownload = async () => {
    try { await downloadInvoicePdf(report.id, `${invoice?.invoice_no || 'invoice'}.pdf`); addToast('Invoice downloading'); }
    catch { addToast('Invoice download failed', 'error'); }
  };
  const toggleGst = async () => {
    try {
      const res = await api.put(`/reports/${report.id}/invoice/gst`, { gst_enabled: !invoice.gst_enabled });
      setInvoice(res.data);
      addToast(`GST ${res.data.gst_enabled ? 'enabled' : 'disabled'}`);
    } catch { addToast('GST toggle failed', 'error'); }
  };

  return (
    <div className="space-y-4 w-full">
      <div className="flex flex-wrap items-center gap-2 no-print">
        <button onClick={() => setActiveTab('reports')} className="px-3 py-2 rounded-xl bg-white border border-[#D1D5DB] text-xs font-bold flex items-center gap-1"><ArrowLeft className="w-4 h-4" /> Back to Reports</button>
        <div className="flex flex-wrap gap-1 ml-auto">
          {!isDemo && (
            <button onClick={() => { setSelectedReportId(report.id); setActiveTab('edit-report'); }} className="px-3 py-2 rounded-xl bg-white border border-[#D1D5DB] text-xs font-bold flex items-center gap-1 hover:bg-[#F9FAFB]"><Pencil className="w-4 h-4" /> Edit</button>
          )}
          <button onClick={handlePdf} title="Open PDF in new tab" className="px-3 py-2 rounded-xl bg-[#F2544B] text-white font-bold text-xs flex items-center gap-1 hover:bg-[#E04A40] shadow-sm"><FileText className="w-4 h-4" /> Report PDF</button>
          <button onClick={handleWord} className="px-3 py-2 rounded-xl bg-sky-600 text-white font-bold text-xs flex items-center gap-1 hover:bg-sky-700"><FileType className="w-4 h-4" /> Report Word</button>
          <button onClick={handleWordDownload} className="px-3 py-2 rounded-xl bg-white border border-sky-300 text-sky-700 font-bold text-xs flex items-center gap-1 hover:bg-sky-50"><FileDown className="w-4 h-4" /> Word ↓</button>
          <button onClick={handlePrint} className="px-3 py-2 rounded-xl bg-[#B3261E] text-white font-bold text-xs flex items-center gap-1 hover:bg-[#7F1D1D]"><Printer className="w-4 h-4" /> Print</button>
        </div>
      </div>

      {/* Actual PDF preview */}
      <div className="bg-white border border-[#F1D9D6] rounded-2xl p-3 sm:p-4 shadow-[0_4px_18px_rgba(242,84,75,0.06)]">
        {pdfLoading && (
          <div className="h-[70vh] flex items-center justify-center text-xs font-semibold text-[#6B7280]">Loading PDF...</div>
        )}
        {!pdfLoading && pdfError && (
          <div className="h-[50vh] flex flex-col items-center justify-center gap-3 text-xs text-[#6B7280]">
            <p>PDF preview could not load here.</p>
            <button onClick={handlePdf} className="px-4 py-2 rounded-xl bg-[#F2544B] text-white font-bold text-xs">Open Report PDF</button>
          </div>
        )}
        {!pdfLoading && !pdfError && pdfUrl && (
          <iframe
            title={`Report ${report.report_no || ''}`}
            src={`${pdfUrl}#view=FitH`}
            className="w-full rounded-xl border border-[#F1D9D6] bg-[#F5F5F7]"
            style={{ height: 'calc(100vh - 150px)', minHeight: '640px' }}
          />
        )}
      </div>

      {/* Separate Invoice actions */}
      {invoice && (
        <div className="bg-white border border-[#F1D9D6] rounded-2xl p-4 space-y-3 no-print">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-black text-[#B3261E] flex items-center gap-2">
              <FileText className="w-4 h-4" /> Separate Invoice
              <span className="text-[11px] font-mono bg-[#FEF2F2] border border-[#F6D5D2] px-2 py-0.5 rounded-lg text-[#7F1D1D]">{invoice.invoice_no}</span>
              <span className="font-bold text-gray-800">₹{Number(invoice.total_amount || 0).toFixed(2)}</span>
            </h3>
            <label className="flex items-center gap-2 text-xs font-bold text-gray-700 cursor-pointer">
              <input type="checkbox" checked={!!invoice.gst_enabled} disabled={isDemo} onChange={toggleGst} className="accent-[#F2544B] w-4 h-4 rounded-md" />
              GST {invoice.gst_enabled ? 'ON' : 'OFF'} ({invoice.gst_percent}%)
            </label>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={handleInvoicePdf} className="px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs flex items-center gap-1"><FileText className="w-4 h-4" /> Invoice PDF</button>
            <button onClick={handleInvoiceDownload} className="px-3 py-2 rounded-xl bg-white border border-rose-300 text-[#B3261E] font-bold text-xs flex items-center gap-1 hover:bg-[#FEF2F2]"><FileDown className="w-4 h-4" /> Invoice ↓</button>
            <button onClick={handleInvoiceWord} className="px-3 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs flex items-center gap-1"><FileType className="w-4 h-4" /> Invoice Word</button>
            <button onClick={handleInvoiceWordDownload} className="px-3 py-2 rounded-xl bg-white border border-sky-300 text-sky-700 font-bold text-xs flex items-center gap-1 hover:bg-sky-50"><FileDown className="w-4 h-4" /> Word ↓</button>
          </div>
        </div>
      )}
    </div>
  );
};
