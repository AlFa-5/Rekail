import { Moon, Sun } from 'lucide-react'
import { useState } from 'react'

type Props = {
    className?: string
}

function ThemeToggle({ className = '' }: Props) {
    const [dark, setDark] = useState(() =>
        document.documentElement.classList.contains('dark')
    )

    const toggle = () => {
        const next = !dark
        document.documentElement.classList.toggle('dark', next)
        try {
            localStorage.setItem('theme', next ? 'dark' : 'light')
        } catch {
            /* stockage indisponible : on ignore */
        }
        setDark(next)
    }

    return (
        <button
            type="button"
            onClick={toggle}
            title={dark ? 'Mode clair' : 'Mode sombre'}
            aria-label={dark ? 'Activer le mode clair' : 'Activer le mode sombre'}
            className={`flex h-10 w-10 items-center justify-center rounded-full text-slate-500 transition hover:bg-white hover:text-[#4B34C8] dark:hover:text-[#A99BFF] dark:text-slate-300 dark:hover:bg-slate-800 ${className}`}
        >
            {dark ? <Sun size={21} strokeWidth={1.8} /> : <Moon size={21} strokeWidth={1.8} />}
        </button>
    )
}

export default ThemeToggle
