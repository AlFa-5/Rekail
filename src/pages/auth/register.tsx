
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import ThemeToggle from '../../components/ThemeToggle'

const API_URL = 'http://192.168.88.19:8080/rekail_back/api'

function Register() {
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')

    const [isLoading, setIsLoading] = useState(false)
    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()

        setError('')
        setSuccess('')

        if (password.length < 12) {
            setError('Le mot de passe doit contenir au moins 12 caractères.')
            return
        }

        if (password !== confirmPassword) {
            setError('Les deux mots de passe ne correspondent pas.')
            return
        }

        setIsLoading(true)

        try {
            const response = await fetch(`${API_URL}/auth/register`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    email: email.trim(),
                    password,
                }),
            })

            const data = await response.json().catch(() => null)

            if (!response.ok || !data?.success) {
                throw new Error(
                    data?.message || 'Une erreur est survenue pendant l’inscription.'
                )
            }

            setSuccess(data.message)
            setEmail('')
            setPassword('')
            setConfirmPassword('')

        } catch (err) {
            if (err instanceof TypeError) {
                setError(
                    'Impossible de contacter le serveur. Vérifiez la connexion au backend.'
                )
            } else {
                setError(
                    err instanceof Error
                        ? err.message
                        : 'Une erreur inattendue est survenue.'
                )
            }
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <div className="relative min-h-screen flex items-center justify-center p-3 bg-gradient-to-br from-[#E9E5FB] via-slate-50 to-slate-100 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">

            <ThemeToggle className="absolute right-4 top-4" />

            <div className="w-full max-w-[400px] bg-white dark:bg-slate-900 dark:border dark:border-slate-800 rounded-2xl shadow-xl p-5 sm:p-6">

                <header className="text-center mb-4">
                    <div className="flex items-center justify-center">
                        <img
                            src="/logo.png"
                            alt="Logo Rekail"
                            className="w-20 h-20 object-contain"
                        />
                    </div>

                    <h1 className="text-xl font-bold text-slate-800 dark:text-slate-100">
                        Créer un compte
                    </h1>

                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                        Rejoignez votre messagerie Rekail
                    </p>
                </header>

                <form className="space-y-3" onSubmit={handleSubmit}>

                    <div>
                        <label htmlFor="email" className="block mb-1 text-sm font-semibold text-slate-700 dark:text-slate-200">
                            Adresse e-mail
                        </label>

                        <input
                            type="email"
                            id="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="exemple@frederick.mg"
                            autoComplete="email"
                            className="w-full px-3 py-2.5 border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 rounded-xl text-sm outline-none transition focus:border-[#4B34C8] focus:ring-4 focus:ring-[#4B34C8]/15"
                            required
                        />
                    </div>

                    <div>
                        <label htmlFor="password" className="block mb-1 text-sm font-semibold text-slate-700 dark:text-slate-200">
                            Mot de passe
                        </label>

                        <input
                            type="password"
                            id="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Créer un mot de passe"
                            autoComplete="new-password"
                            minLength={12}
                            className="w-full px-3 py-2.5 border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 rounded-xl text-sm outline-none transition focus:border-[#4B34C8] focus:ring-4 focus:ring-[#4B34C8]/15"
                            required
                        />
                    </div>

                    <div>
                        <label htmlFor="confirmPassword" className="block mb-1 text-sm font-semibold text-slate-700 dark:text-slate-200">
                            Confirmer le mot de passe
                        </label>

                        <input
                            type="password"
                            id="confirmPassword"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            placeholder="Répéter le mot de passe"
                            autoComplete="new-password"
                            minLength={12}
                            className="w-full px-3 py-2.5 border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 rounded-xl text-sm outline-none transition focus:border-[#4B34C8] focus:ring-4 focus:ring-[#4B34C8]/15"
                            required
                        />
                    </div>

                    {error && (
                        <div role="alert" className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm dark:bg-red-950/30 dark:border-red-900 dark:text-red-300">
                            {error}
                        </div>
                    )}

                    {success && (
                        <div
                            role="status"
                            className="p-3 rounded-xl bg-green-50 border border-green-200 text-green-700 text-sm dark:bg-green-950/30 dark:border-green-900 dark:text-green-300"
                        >
                            <p>{success}</p>

                            <Link
                                to="/login"
                                className="inline-block mt-2 font-semibold underline"
                            >
                                Se connecter maintenant
                            </Link>
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={isLoading}
                        className="w-full py-2.5 px-4 bg-gradient-to-br from-[#4B34C8] to-[#1F7AE0] hover:brightness-110 disabled:opacity-60 disabled:cursor-not-allowed text-sm text-white font-semibold rounded-xl transition duration-200"
                    >
                        {isLoading ? 'Création en cours...' : 'Créer mon compte'}
                    </button>

                </form>

                <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 text-center">
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        Vous avez déjà un compte ?
                    </p>

                    <Link
                        to="/login"
                        className="inline-block mt-1.5 text-sm font-semibold text-[#4B34C8] dark:text-[#A99BFF] hover:text-[#1F7AE0] hover:underline transition"
                    >
                        Se connecter
                    </Link>
                </div>

            </div>
        </div>
    )
}

export default Register