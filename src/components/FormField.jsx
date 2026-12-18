export function FormField({ label, required, children, hint, className = '', show = true }) {
  if (show === false) return null
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-[11px] font-bold text-slate-600">
        {label}
        {required && <span className="ml-0.5 text-red-500">*</span>}
      </span>
      {children}
      {hint && <span className="mt-1 block text-xs text-slate-400">{hint}</span>}
    </label>
  )
}

export function FormRow({ children, className = '' }) {
  return <div className={`grid gap-4 sm:grid-cols-2 ${className}`}>{children}</div>
}

export const inputCls =
  'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-800 placeholder:font-normal placeholder:text-slate-400 shadow-sm shadow-slate-200/40 transition-all duration-200 hover:border-rose-300 hover:shadow-md hover:shadow-rose-100/50 focus:border-[#F2544B] focus:bg-white focus:shadow-[0_0_0_4px_rgba(242,84,75,0.12)] focus:outline-none disabled:bg-slate-50 disabled:text-slate-400'

export function Input({ className = '', ...props }) {
  return <input className={`${inputCls} ${className}`} {...props} />
}

export function Select({ className = '', children, ...props }) {
  return (
    <select className={`${inputCls} ${className}`} {...props}>
      {children}
    </select>
  )
}

export function Textarea({ className = '', rows = 3, ...props }) {
  return <textarea rows={rows} className={`${inputCls} ${className}`} {...props} />
}

export function Checkbox({ label, className = '', ...props }) {
  return (
    <label className={`inline-flex items-center gap-2 text-sm text-slate-700 ${className}`}>
      <input type="checkbox" className="h-4 w-4 rounded border-slate-300 text-[#F2544B] focus:ring-[#F2544B]" {...props} />
      {label && <span>{label}</span>}
    </label>
  )
}

export function Radio({ label, ...props }) {
  return (
    <label className="inline-flex items-center gap-2 text-sm text-slate-700">
      <input type="radio" className="h-4 w-4 border-slate-300 text-[#F2544B] focus:ring-[#F2544B]" {...props} />
      {label && <span>{label}</span>}
    </label>
  )
}

export default FormField
