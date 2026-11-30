
import { Search, Bell } from 'lucide-react'
import ThemeToggle from '../../components/ThemeToggle'

function Header() {
  return (
    <header className="h-[76px] bg-[#F1EFFA] dark:bg-slate-950 px-6 flex items-center gap-5">

      {/* LOGO */}
      <div className="flex w-[230px] shrink-0 items-center gap-3">
        <img
          src="/logo.png"
          alt="Logo"
          className="h-14 w-14 object-contain"
        />
        <h1 className="text-xl font-bold text-slate-800 dark:text-slate-100">
          Rekail
        </h1>
      </div>
      {/* BARRE DE RECHERCHE */}
      <div className="flex flex-1 justify-start">
        <div className="flex w-full max-w-[480px] items-center gap-3 rounded-xl border border-slate-200/80 bg-white dark:border-slate-700 dark:bg-slate-900 px-4 py-2.5 transition focus-within:border-[#4B34C8] focus-within:ring-2 focus-within:ring-[#4B34C8]/10">
          <Search size={19} className="shrink-0 text-slate-400" />

          <input
            type="text"
            placeholder="Rechercher un message, un contact..."
            className="w-full bg-transparent text-sm text-slate-700 dark:text-slate-100 outline-none placeholder:text-slate-400"
          />
        </div>
      </div>

      {/* UTILISATEUR ET NOTIFICATIONS */}
      <div className="flex items-center gap-5">

        <button
          title="Notifications"
          className="relative flex h-10 w-10 items-center justify-center rounded-full text-slate-500 dark:text-slate-300 transition hover:bg-white dark:hover:bg-slate-800 hover:text-[#4B34C8] dark:hover:text-[#A99BFF]"
        >
          <Bell size={21} strokeWidth={1.8} />
          <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-gradient-to-br from-[#4B34C8] to-[#1F7AE0] ring-2 ring-[#F1EFFA] dark:ring-slate-950" />
        </button>

        <ThemeToggle />

        <div className="h-9 w-px bg-slate-200 dark:bg-slate-700" />

        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#E9E5FB] dark:bg-[#4B34C8]/25 font-semibold text-[#4B34C8] dark:text-[#A99BFF]">
            U
          </div>

          <div>
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              Utilisateur
            </p>
            <p className="text-xs text-emerald-600">
              Connecté
            </p>
          </div>
        </div>

      </div>

    </header>
  )
}

export default Header
