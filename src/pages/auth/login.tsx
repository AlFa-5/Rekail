
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import ThemeToggle from '../../components/ThemeToggle'

const API_URL = 'http://192.168.88.19:8080/rekail_back/api'

function Login() {
    const navigate = useNavigate()

    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)

    async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault()
        setError('')
        setLoading(true)

        try {
            const response = await fetch(`${API_URL}/auth/login`, {
                method: 'POST',
                credentials: 'include',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    email,
                    password
                })
            })

            const data = await response.json()

            if (!response.ok) {
                throw new Error(data.message || 'Échec de la connexion.')
            }

            if (!data.success || !data.user) {
                throw new Error('Réponse invalide du serveur.')
            }

            // Conserver uniquement les informations publiques de l'utilisateur.
            sessionStorage.setItem(
                'rekail_user',
                JSON.stringify(data.user)
            )

            navigate('/mailbox')

        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Impossible de contacter le serveur.'
            )
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="relative min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-[#E9E5FB] via-slate-50 to-slate-100 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">

            <ThemeToggle className="absolute right-4 top-4" />

            <div className="w-full max-w-[380px] bg-white dark:bg-slate-900 dark:border dark:border-slate-800 rounded-2xl shadow-xl p-5 sm:p-6">

                <header className="text-center mb-4">

                    <div className="flex items-center justify-center">
                        <img
                            src="/logo.png"
                            alt="Logo"
                            className="w-20 h-20 object-contain"
                        />
                    </div>

                    <h1 className="text-xl font-bold text-slate-800 dark:text-slate-100">
                        Rekail
                    </h1>

                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                        Connectez-vous à votre messagerie
                    </p>

                </header>

                <form className="space-y-4" onSubmit={handleLogin}>

                    <div>
                        <label
                            htmlFor="email"
                            className="block mb-1.5 text-sm font-semibold text-slate-700 dark:text-slate-200"
                        >
                            Adresse e-mail
                        </label>

                        <input
                            type="email"
                            id="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="exemple@frederick.mg"
                            autoComplete="email"
                            className="w-full px-3.5 py-2.5 border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 rounded-xl text-sm outline-none transition focus:border-[#4B34C8] focus:ring-4 focus:ring-[#4B34C8]/15"
                            required
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="password"
                            className="block mb-1.5 text-sm font-semibold text-slate-700 dark:text-slate-200"
                        >
                            Mot de passe
                        </label>

                        <input
                            type="password"
                            id="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Votre mot de passe"
                            autoComplete="current-password"
                            className="w-full px-3.5 py-2.5 border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 rounded-xl text-sm outline-none transition focus:border-[#4B34C8] focus:ring-4 focus:ring-[#4B34C8]/15"
                            required
                        />
                    </div>

                    {error && (
                        <div
                            role="alert"
                            className="p-3 rounded-xl bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300 text-sm"
                        >
                            {error}
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full py-2.5 px-4 bg-gradient-to-br from-[#4B34C8] to-[#1F7AE0] hover:brightness-110 disabled:opacity-60 disabled:cursor-not-allowed text-sm text-white font-semibold rounded-xl transition duration-200"
                    >
                        {loading ? 'Connexion en cours...' : 'Se connecter'}
                    </button>

                </form>

                <div className="text-center mt-4">
                    <a
                        href="#"
                        className="text-sm text-[#4B34C8] dark:text-[#A99BFF] hover:text-[#1F7AE0] hover:underline"
                    >
                        Mot de passe oublié ?
                    </a>
                </div>

                <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 text-center">
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        Vous n'avez pas encore de compte ?
                    </p>

                    <Link
                        to="/inscription"
                        className="inline-block mt-1.5 text-sm font-semibold text-[#4B34C8] dark:text-[#A99BFF] hover:text-[#1F7AE0] hover:underline transition"
                    >
                        S'inscrire
                    </Link>
                </div>

            </div>
        </div>
    )
}

export default Login
