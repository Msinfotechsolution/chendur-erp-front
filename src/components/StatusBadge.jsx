const styles = {
  draft: 'bg-slate-100 text-slate-700 border-slate-200 font-bold',
  submitted: 'bg-rose-50 text-rose-800 border-rose-200 font-bold',
  pending: 'bg-rose-50 text-rose-900 border-rose-300 font-bold',
  approved: 'bg-emerald-50 text-emerald-800 border-emerald-300 font-bold',
  posted: 'bg-[#D94137] text-[#FFFFFF] border-[#D94137] font-extrabold shadow-2xs',
  active: 'bg-emerald-50 text-emerald-800 border-emerald-300/80 font-bold',
  cancelled: 'bg-rose-50 text-rose-800 border-rose-200 font-bold',
  debit: 'bg-rose-50 text-rose-900 border-rose-300 font-bold',
  credit: 'bg-emerald-50 text-emerald-800 border-emerald-300 font-bold',
  inactive: 'bg-slate-100 text-slate-600 border-slate-200 font-semibold',
  archived: 'bg-slate-100 text-slate-600 border-slate-200 font-semibold',
  'out of stock': 'bg-rose-50/90 text-rose-700 border-rose-200/90 font-black shadow-2xs',
  'low stock': 'bg-rose-50/90 text-rose-800 border-rose-300/90 font-black shadow-2xs',
  'in stock': 'bg-emerald-50/90 text-emerald-800 border-emerald-300/90 font-black shadow-2xs',
  available: 'bg-emerald-50/90 text-emerald-800 border-emerald-300/90 font-black shadow-2xs',
}

export default function StatusBadge({ status }) {
  if (!status) return <span className="text-xs text-slate-400">—</span>
  const raw = String(status)
  const key = raw.toLowerCase()
  const cls = styles[key] || 'bg-slate-100 text-slate-700 border-slate-200 font-bold'
  return (
    <span className={`inline-flex items-center rounded-lg border px-2.5 py-0.5 text-[10px] uppercase tracking-wider ${cls}`}>
      {raw}
    </span>
  )
}
