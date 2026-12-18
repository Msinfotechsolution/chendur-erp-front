import React from 'react'

/* ---------- Vector illustrations (inline SVG, no external assets) ---------- */

export function HeroVector({ className = '' }) {
  return (
    <svg viewBox="0 0 320 180" className={className} fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <circle cx="262" cy="42" r="52" fill="#ffffff" fillOpacity="0.10" />
      <circle cx="58" cy="150" r="44" fill="#ffffff" fillOpacity="0.08" />
      <rect x="44" y="62" width="140" height="92" rx="12" fill="#ffffff" fillOpacity="0.16" />
      <rect x="56" y="76" width="58" height="10" rx="5" fill="#ffffff" fillOpacity="0.75" />
      <rect x="56" y="94" width="104" height="7" rx="3.5" fill="#ffffff" fillOpacity="0.35" />
      <rect x="56" y="108" width="84" height="7" rx="3.5" fill="#ffffff" fillOpacity="0.35" />
      <rect x="56" y="126" width="34" height="16" rx="5" fill="#ffffff" />
      <rect x="96" y="126" width="34" height="16" rx="5" fill="#ffffff" fillOpacity="0.55" />
      <path d="M196 152V96l18-10 18 10v56h-36z" fill="#ffffff" fillOpacity="0.85" />
      <rect x="207" y="112" width="14" height="14" rx="3" fill="#F2544B" />
      <rect x="207" y="132" width="14" height="20" rx="3" fill="#F2544B" fillOpacity="0.6" />
      <path d="M234 152h46v-42c0-4-3-7-7-7h-32c-4 0-7 3-7 7v42z" fill="#ffffff" fillOpacity="0.28" />
      <circle cx="243" cy="154" r="8" fill="#1E293B" />
      <circle cx="272" cy="154" r="8" fill="#1E293B" />
      <circle cx="243" cy="154" r="3.5" fill="#ffffff" />
      <circle cx="272" cy="154" r="3.5" fill="#ffffff" />
      <path d="M290 62c12-10 24-8 24-8s0 14-10 22c-8 6-16 5-20 4 1-7 2-13 6-18z" fill="#ffffff" fillOpacity="0.55" />
      <path d="M24 48c10-12 26-12 26-12s-2 16-12 23c-7 5-15 5-19 3 0-6 1-10 5-14z" fill="#ffffff" fillOpacity="0.4" />
    </svg>
  )
}

export function FinanceVector({ className = '' }) {
  return (
    <svg viewBox="0 0 120 120" className={className} fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <circle cx="60" cy="60" r="54" fill="#FFF1F0" />
      <rect x="30" y="34" width="60" height="44" rx="8" fill="#F2544B" />
      <rect x="30" y="46" width="60" height="10" fill="#1E293B" fillOpacity="0.85" />
      <rect x="40" y="68" width="22" height="6" rx="3" fill="#ffffff" fillOpacity="0.8" />
      <circle cx="80" cy="80" r="18" fill="#FECDD3" />
      <path d="M81 70v20M77 74h6.5c4 0 4 5 0 5h-5c-4 0-4 5 0 5H85" stroke="#B3261E" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  )
}

export function AttendanceVector({ className = '' }) {
  return (
    <svg viewBox="0 0 120 120" className={className} fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <circle cx="60" cy="60" r="54" fill="#FFF1F0" />
      <rect x="28" y="32" width="64" height="58" rx="10" fill="#ffffff" stroke="#F2544B" strokeWidth="3" />
      <rect x="28" y="32" width="64" height="16" rx="8" fill="#F2544B" />
      <rect x="42" y="24" width="6" height="14" rx="3" fill="#1E293B" />
      <rect x="72" y="24" width="6" height="14" rx="3" fill="#1E293B" />
      <path d="M46 64l10 10 20-20" stroke="#F2544B" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function LabVector({ className = '' }) {
  return (
    <svg viewBox="0 0 120 120" className={className} fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <circle cx="60" cy="60" r="54" fill="#FFF1F0" />
      <path d="M48 26h24M52 26v24L34 84c-4 8 2 16 10 16h32c8 0 14-8 10-16L68 50V26" stroke="#1E293B" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M42 78h36l8 16c1 3-1 6-4 6H38c-3 0-5-3-4-6l8-16z" fill="#F2544B" />
      <circle cx="54" cy="88" r="3" fill="#ffffff" fillOpacity="0.8" />
      <circle cx="66" cy="84" r="2.2" fill="#ffffff" fillOpacity="0.8" />
      <circle cx="62" cy="94" r="2" fill="#ffffff" fillOpacity="0.6" />
    </svg>
  )
}

export function EmptyVector({ className = 'h-24 w-24' }) {
  return (
    <svg viewBox="0 0 120 120" className={className} fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <circle cx="60" cy="60" r="50" fill="#F5F0FF" />
      <rect x="34" y="40" width="52" height="44" rx="8" fill="#ffffff" stroke="#F2544B" strokeWidth="2.5" strokeDasharray="6 5" />
      <path d="M48 62h24M48 72h14" stroke="#FECDD3" strokeWidth="4" strokeLinecap="round" />
    </svg>
  )
}

export function Donut({ segments = [], size = 120, thickness = 16, centerLabel, centerSub }) {
  const total = segments.reduce((sum, s) => sum + (Number(s.value) || 0), 0) || 1
  const radius = (size - thickness) / 2
  const circumference = 2 * Math.PI * radius
  let offset = 0
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#E5D9F5" strokeWidth={thickness} />
        {segments.map((seg, i) => {
          const frac = (Number(seg.value) || 0) / total
          const dash = frac * circumference
          const el = (
            <circle
              key={i}
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={seg.color}
              strokeWidth={thickness}
              strokeDasharray={`${dash} ${circumference - dash}`}
              strokeDashoffset={-offset}
              strokeLinecap="butt"
            />
          )
          offset += dash
          return el
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-lg font-black text-[#1E293B]">{centerLabel}</span>
        {centerSub && <span className="text-[10px] font-semibold text-slate-400">{centerSub}</span>}
      </div>
    </div>
  )
}
