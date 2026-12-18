import chendurEmblem from '../assets/chendur-emblem.png'
import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Mail, Lock, Eye, EyeOff, ArrowRight, FlaskConical, X, ShieldCheck } from 'lucide-react'
import { apiErrorMessage } from '../services/api'

const DEMO_ROLES = [
  {
    key: 'super_admin',
    label: 'Super Admin',
    note: 'Full access to all modules and settings',
    name: 'Chendur Administrator',
    email: 'admin@chendurfoods.com',
    password: 'password',
  },
  {
    key: 'operations',
    label: 'Inventory & Settlements',
    note: 'Inventory, settlements, vendors and products',
    name: 'Operations Staff',
    email: 'ops@chendurfoods.com',
    password: 'password',
  },
  {
    key: 'lab',
    label: 'Lab Reports',
    note: 'Lab reports, report types and lab customers',
    name: 'Lab Staff',
    email: 'lab@chendurfoods.com',
    password: 'password',
  },
  {
    key: 'accounts',
    label: 'Accounts',
    note: 'Accounts, ledgers and debit notes',
    name: 'Accounts Staff',
    email: 'accounts@chendurfoods.com',
    password: 'password',
  },
]

export default function Login() {
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [testOpen, setTestOpen] = useState(false)
  const [testLoading, setTestLoading] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await login(email, password)
      navigate('/panel', { replace: true })
    } catch (err) {
      setError(apiErrorMessage(err, 'Invalid email or password.'))
    } finally {
      setLoading(false)
    }
  }

  const quickLogin = async (role) => {
    setError('')
    setTestLoading(role.key)
    try {
      await login(role.email, role.password)
      setTestOpen(false)
      navigate('/panel', { replace: true })
    } catch (err) {
      setError(apiErrorMessage(err, 'Test login failed. Try again.'))
      setTestOpen(false)
    } finally {
      setTestLoading('')
    }
  }

  return (
    <div className="relative flex min-h-screen w-full overflow-hidden bg-[#F7F5F4] font-sans text-slate-800 antialiased">
      {/* Left image panel */}
      <div className="relative hidden w-[46%] overflow-hidden lg:block">
        <img
          src="/images/login-hero.jpg"
          alt="Agro warehouse"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-tr from-[#7A1612]/85 via-[#C22A22]/45 to-transparent" />
        <div className="relative z-10 flex h-full flex-col justify-between p-10 text-white">
          <div className="inline-flex w-fit items-center gap-2 rounded-full bg-white/15 px-3.5 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.18em] backdrop-blur">
            <span className="h-1.5 w-1.5 rounded-full bg-white" />
            Chendur Foods
          </div>

          <div className="max-w-md">
            <h2 className="text-4xl font-black leading-[1.1] tracking-tight">
              Run every branch
              <br />
              from one panel.
            </h2>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-rose-50/85">
              Settlements, stock, accounts, attendance, lab reports and projects — all in one place.
            </p>
            <div className="mt-8 flex flex-wrap gap-2">
              {['Settlements', 'Inventory', 'Accounts', 'Lab Reports', 'Projects'].map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-white/25 bg-white/10 px-3 py-1 text-[11px] font-semibold backdrop-blur"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>

          <p className="text-[11px] font-medium text-rose-50/60">Local workspace · Secure sign in</p>
        </div>
      </div>

      {/* Right form panel */}
      <div className="flex flex-1 items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-[400px]">
          <div className="mb-8">
            <img src={chendurEmblem} alt="Chendur Foods" className="mb-5 h-24 w-24 object-contain drop-shadow-sm" />
            <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#F2544B]">Welcome back</p>
            <h1 className="mt-2 text-3xl font-black tracking-tight text-slate-900">Sign in to Chendur Foods</h1>
            <p className="mt-2 text-xs font-medium text-slate-500">
              Enter your work email and password to continue.
            </p>
          </div>

          {user && (
            <div className="mb-5 flex items-center justify-between gap-2 rounded-2xl border border-rose-200 bg-rose-50/80 p-3 text-xs">
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase tracking-wider text-rose-700">Active session</div>
                <div className="truncate font-semibold text-slate-900">{user.name}</div>
              </div>
              <button
                type="button"
                onClick={() => navigate('/panel')}
                className="flex shrink-0 cursor-pointer items-center gap-1 rounded-xl bg-[#F2544B] px-3 py-1.5 text-xs font-bold text-white transition hover:bg-[#D94137]"
              >
                Open panel <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {error && (
            <div className="mb-5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" autoComplete="off">
            <div>
              <label className="mb-1.5 block text-[11px] font-bold text-slate-600">Email</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  required
                  autoComplete="off"
                  className="w-full rounded-2xl border border-slate-200 bg-white py-3 pl-10 pr-3 text-sm text-slate-800 placeholder-slate-400 shadow-sm shadow-slate-200/50 transition-all hover:border-rose-300 hover:shadow-md hover:shadow-rose-100/60 focus:border-[#F2544B] focus:outline-none focus:ring-4 focus:ring-[#F2544B]/12"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-[11px] font-bold text-slate-600">Password</label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  required
                  autoComplete="new-password"
                  className="w-full rounded-2xl border border-slate-200 bg-white py-3 pl-10 pr-11 text-sm text-slate-800 placeholder-slate-400 shadow-sm shadow-slate-200/50 transition-all hover:border-rose-300 hover:shadow-md hover:shadow-rose-100/60 focus:border-[#F2544B] focus:outline-none focus:ring-4 focus:ring-[#F2544B]/12"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  tabIndex={-1}
                  className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer rounded-lg p-1 text-slate-400 transition hover:text-slate-600"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#F2544B] py-3.5 text-sm font-extrabold text-white shadow-lg shadow-rose-200 transition hover:bg-[#D94137] active:scale-[0.99] disabled:opacity-60"
            >
              {loading ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                  Signing in...
                </>
              ) : (
                <>
                  Sign In
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          {/* Test login */}
          <div className="mt-7">
            <div className="flex items-center gap-3">
              <span className="h-px flex-1 bg-slate-200" />
              <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">or</span>
              <span className="h-px flex-1 bg-slate-200" />
            </div>

            <button
              type="button"
              onClick={() => setTestOpen(true)}
              className="mt-5 flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-rose-300 bg-rose-50/60 py-3 text-xs font-extrabold text-[#F2544B] transition hover:bg-rose-100/70"
            >
              <FlaskConical className="h-4 w-4" />
              Test Login
            </button>
            <p className="mt-2 text-center text-[10px] font-medium text-slate-400">
              Opens role list. Pick one and go straight to the panel.
            </p>
          </div>
        </div>
      </div>

      {/* Test role select modal */}
      {testOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
          onClick={(e) => e.target === e.currentTarget && setTestOpen(false)}
        >
          <div className="w-full max-w-sm rounded-3xl bg-white p-5 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">Select role to enter</h3>
                <p className="mt-0.5 text-[11px] text-slate-500">Demo accounts. No password needed.</p>
              </div>
              <button
                onClick={() => setTestOpen(false)}
                className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-2">
              {DEMO_ROLES.map((role) => (
                <button
                  key={role.key}
                  type="button"
                  disabled={!!testLoading}
                  onClick={() => quickLogin(role)}
                  className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 text-left transition hover:border-[#F2544B] hover:bg-rose-50/50 disabled:opacity-60"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-slate-900">{role.label}</p>
                    <p className="mt-0.5 text-[10px] text-slate-500">{role.note}</p>
                    <p className="mt-1 truncate text-[10px] font-semibold text-slate-400">{role.email}</p>
                  </div>
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-[#F2544B]">
                    {testLoading === role.key ? (
                      <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-[#F2544B]/30 border-t-[#F2544B]" />
                    ) : (
                      <ArrowRight className="h-4 w-4" />
                    )}
                  </span>
                </button>
              ))}
            </div>

            <p className="mt-4 flex items-center justify-center gap-1.5 text-[10px] font-medium text-slate-400">
              <ShieldCheck className="h-3.5 w-3.5" />
              For demo and testing only
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
