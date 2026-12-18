import axios from 'axios';
import { API_BASE, getToken } from '../../services/api';
import { openPdfPreview } from '../../components/PdfPreview';
const KL_BASE = `${API_BASE}/kl`;

const api = axios.create({
  baseURL: KL_BASE,
  headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const url = String(err.config?.url || '');
    const isLogin = url.includes('/login');
    if (err.response?.status === 401 && !isLogin) {
      localStorage.removeItem('auth_token');
      localStorage.removeItem('auth_user');
      if (window.location.pathname.startsWith('/panel')) {
        window.location.href = '/panel';
      }
    }
    return Promise.reject(err);
  }
);

// Save a blob as a real file download (works inside Electron and browser).
export const saveBlob = (blob, filename) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename || 'download';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
};

const getPdfBlob = async (path, fallbackName) => {
  const res = await api.get(path, { responseType: 'blob' });
  const blob = new Blob([res.data], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  openPdfPreview(url, fallbackName || 'Report', `${(fallbackName || 'document').replace(/[^A-Za-z0-9._-]+/g, '-')}.pdf`);
};

export const openPdf = async (reportId) => {
  await getPdfBlob(`/reports/${reportId}/pdf`, `Report ${reportId}`);
};

export const downloadPdf = async (reportId, filename) => {
  const res = await api.get(`/reports/${reportId}/pdf/download`, { responseType: 'blob' });
  saveBlob(new Blob([res.data], { type: 'application/pdf' }), filename || `report-${reportId}.pdf`);
};

export const openWord = async (reportId) => {
  const token = getToken();
  const base = KL_BASE;
  const url = `${base}/reports/${reportId}/word${token ? `?token=${token}` : ''}`;
  window.open(url, '_blank');
};

export const downloadWord = async (reportId, filename) => {
  const res = await api.get(`/reports/${reportId}/word/download`, { responseType: 'blob' });
  saveBlob(res.data, filename || `report-${reportId}.doc`);
};

export const openInvoicePdf = async (reportId) => {
  await getPdfBlob(`/reports/${reportId}/invoice/pdf`, `Invoice ${reportId}`);
};

export const downloadInvoicePdf = async (reportId, filename) => {
  const res = await api.get(`/reports/${reportId}/invoice/pdf/download`, { responseType: 'blob' });
  saveBlob(new Blob([res.data], { type: 'application/pdf' }), filename || `invoice-${reportId}.pdf`);
};

export const openInvoiceWord = async (reportId) => {
  const token = getToken();
  const base = KL_BASE;
  const url = `${base}/reports/${reportId}/invoice/word${token ? `?token=${token}` : ''}`;
  const win = window.open(url, '_blank');
  if (!win) window.location.href = url;
};

export const downloadInvoiceWord = async (reportId, filename) => {
  const res = await api.get(`/reports/${reportId}/invoice/word/download`, { responseType: 'blob' });
  saveBlob(res.data, filename || `invoice-${reportId}.doc`);
};

export const printReport = (reportId) => {
  const token = getToken();
  const base = KL_BASE;
  const url = `${base}/reports/${reportId}/pdf${token ? `?token=${token}` : ''}`;
  const win = window.open(url, '_blank');
  if (win) {
    win.onload = () => { try { win.print(); } catch(e) {} };
  }
};

export const openReportByNo = async (reportNo) => {
  await getPdfBlob(`/reports/by-no/${encodeURIComponent(String(reportNo || '').trim())}/pdf`, reportNo || 'Report');
};

export const downloadReportByNo = async (reportNo) => {
  const res = await api.get(`/reports/by-no/${encodeURIComponent(String(reportNo || '').trim())}/pdf/download`, { responseType: 'blob' });
  saveBlob(new Blob([res.data], { type: 'application/pdf' }), `${reportNo}.pdf`);
};

export default api;
