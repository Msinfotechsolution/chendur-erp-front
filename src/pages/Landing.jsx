import React from 'react'
import chendurEmblem from '../assets/chendur-emblem.png'
import {
  Scale,
  Package,
  Wallet,
  CalendarCheck,
  FlaskConical,
  FolderKanban,
  ShieldCheck,
} from 'lucide-react'

const features = [
  { icon: Scale, title: 'Settlements', text: 'Agro consignment bills, debit notes and vendor ledger.' },
  { icon: Package, title: 'Inventory', text: 'Godowns, lots, inward, outward, production and stock transfer.' },
  { icon: Wallet, title: 'Accounts', text: 'Cash, bank, receipts, payments and net balance.' },
  { icon: CalendarCheck, title: 'Attendance', text: 'Employees, daily marks and monthly summary.' },
  { icon: FlaskConical, title: 'Lab Reports', text: 'Report types, sample tests and printable lab reports.' },
  { icon: FolderKanban, title: 'Projects & Timesheets', text: 'Projects, tasks and team hours.' },
]

export default function Landing() {
  return (
    <div className="min-h-screen bg-[#F5F5F7] font-sans text-slate-800">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <div className="flex items-center gap-3">
          <img src={chendurEmblem} alt="Chendur Foods" className="h-16 w-16 object-contain" />
          <div>
            <p className="text-sm font-black tracking-tight text-slate-900">Chendur Foods</p>
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#F2544B]">Business Software</p>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 pb-16 pt-6">
        <div className="rounded-3xl bg-gradient-to-br from-[#F2544B] via-[#EC4A42] to-[#B3261E] p-8 text-white shadow-xl shadow-rose-200/60 sm:p-12">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-rose-100">Complete ERP</p>
          <h1 className="mt-3 max-w-2xl text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">
            One panel for settlements, stock, accounts, staff and lab.
          </h1>
          <p className="mt-3 max-w-xl text-sm text-rose-50/90">
            Manage your daily operations in one place. Use it in the browser or as a desktop app.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-rose-50/90">
              <ShieldCheck className="h-4 w-4" />
              Demo uses local backend only
            </span>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => {
            const Icon = f.icon
            return (
              <div
                key={f.title}
                className="rounded-3xl border border-slate-200/70 bg-white p-5 shadow-sm shadow-slate-200/40"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-rose-50 text-[#F2544B]">
                  <Icon className="h-5 w-5" />
                </span>
                <h2 className="mt-3 text-sm font-extrabold text-slate-900">{f.title}</h2>
                <p className="mt-1 text-xs text-slate-500">{f.text}</p>
              </div>
            )
          })}
        </div>
      </main>
    </div>
  )
}
