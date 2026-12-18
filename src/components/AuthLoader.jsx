/**
 * Full-screen branded session loader shown while AuthContext bootstraps
 * (token refresh / company resolution). Lavender + lime theme with dual
 * spinning rings, pulsing logo chip, shimmer bar and bouncing dots.
 */
import chendurEmblem from '../assets/chendur-emblem.png'

export default function AuthLoader({ label = 'Authenticating session…' }) {
  return (
    <div className="fixed inset-0 z-[100] flex min-h-screen items-center justify-center bg-gradient-to-br from-[#EADFFF] via-[#F7F2FF] to-[#E3D6FF]">
      {/* soft glow blobs */}
      <div className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full bg-rose-300/30 blur-3xl animate-pulse" />
      <div className="pointer-events-none absolute -bottom-28 -right-20 h-80 w-80 rounded-full bg-rose-400/30 blur-3xl animate-pulse [animation-delay:600ms]" />

      <div className="relative flex flex-col items-center gap-6">
        {/* dual spinning rings + logo core */}
        <div className="relative h-28 w-28">
          <div className="absolute inset-0 rounded-full border-[3px] border-rose-200 border-t-rose-500 animate-spin [animation-duration:1.1s]" />
          <div className="absolute inset-2.5 rounded-full border-[3px] border-rose-200 border-b-rose-400 animate-spin [animation-duration:0.9s] [animation-direction:reverse]" />
          <div className="absolute inset-3 flex items-center justify-center overflow-hidden rounded-full bg-white shadow-lg shadow-rose-300/40 animate-auth-logo">
            <img src={chendurEmblem} alt="Chendur Foods" className="h-full w-full object-contain" />
          </div>
        </div>

        {/* brand */}
        <div className="text-center">
          <h1 className="text-lg font-black tracking-tight text-slate-900 flex items-center justify-center gap-2">
            CHENDUR FOODS
            <span className="rounded-md bg-[#F2544B] px-1.5 py-0.5 text-[9px] font-black text-white uppercase">Panel</span>
          </h1>
          <p className="mt-1.5 text-xs font-semibold text-slate-500">{label}</p>
        </div>

        {/* shimmer progress bar */}
        <div className="h-1.5 w-52 overflow-hidden rounded-full bg-white/70 shadow-inner">
          <div className="h-full w-1/2 rounded-full bg-gradient-to-r from-rose-400 via-[#F2544B] to-rose-400 animate-auth-shimmer" />
        </div>

        {/* bouncing dots */}
        <div className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-slate-900/70 animate-bounce [animation-delay:0ms]" />
          <span className="h-2 w-2 rounded-full bg-rose-400 animate-bounce [animation-delay:150ms]" />
          <span className="h-2 w-2 rounded-full bg-rose-400 animate-bounce [animation-delay:300ms]" />
        </div>
      </div>
    </div>
  )
}
