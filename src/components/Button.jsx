const variants = {
  primary: 'bg-[#F2544B] hover:bg-[#D94137] text-white border-[#F2544B] shadow-sm shadow-rose-200/60',
  gold: 'bg-[#F2544B] hover:bg-[#D94137] text-white border-[#F2544B] shadow-sm shadow-rose-200/60',
  secondary: 'bg-white hover:border-rose-200 hover:bg-rose-50/50 text-slate-700 border-slate-200 shadow-sm shadow-slate-200/40',
  danger: 'bg-rose-600 hover:bg-rose-700 text-white border-rose-600 shadow-sm shadow-rose-200/60',
  warning: 'bg-[#F2544B] hover:bg-[#D94137] text-white border-[#F2544B] shadow-sm shadow-rose-200/60',
  ghost: 'bg-transparent hover:bg-slate-100 text-slate-600 border-transparent',
}

const sizes = {
  sm: 'px-2.5 py-1.5 text-xs',
  md: 'px-3.5 py-2 text-sm',
  lg: 'px-4 py-2.5 text-sm',
}

export default function Button({
  children,
  type = 'button',
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  className = '',
  ...rest
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded-xl border font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant] || variants.primary} ${sizes[size] || sizes.md} ${className}`}
      {...rest}
    >
      {loading && (
        <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
      )}
      {children}
    </button>
  )
}
