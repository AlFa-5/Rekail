
import { Link } from 'react-router-dom'
import ThemeToggle from '../../components/ThemeToggle'

function Register() {
    return (
        <div className="relative min-h-screen flex items-center justify-center p-3 bg-gradient-to-br from-[#E9E5FB] via-slate-50 to-slate-100 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">

            <ThemeToggle className="absolute right-4 top-4" />

            <div className="w-full max-w-[400px] bg-white dark:bg-slate-900 dark:border dark:border-slate-800 rounded-2xl shadow-xl p-5 sm:p-6">

                {/* EN-TÊTE */}
                <header className="text-center mb-4">

                    <div className="flex items-center justify-center">
                        <img
                            src="/logo.png"
                            alt="Logo"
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

                {/* FORMULAIRE */}
                <form className="space-y-3">

                    {/* NOM ET PRÉNOM */}
                    <div className="grid grid-cols-2 gap-3">

                        <div>
                            <label htmlFor="nom" className="block mb-1 text-sm font-semibold text-slate-700 dark:text-slate-200">
                                Nom
                            </label>

                            <input
                                type="text"
                                id="nom"
                                placeholder="Votre nom"
                                className="w-full px-3 py-2.5 border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 rounded-xl text-sm outline-none transition focus:border-[#4B34C8] focus:ring-4 focus:ring-[#4B34C8]/15"
                                required
                            />
                        </div>

                        <div>
                            <label htmlFor="prenom" className="block mb-1 text-sm font-semibold text-slate-700 dark:text-slate-200">
                                Prénom
                            </label>

                            <input
                                type="text"
                                id="prenom"
                                placeholder="Votre prénom"
                                className="w-full px-3 py-2.5 border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 rounded-xl text-sm outline-none transition focus:border-[#4B34C8] focus:ring-4 focus:ring-[#4B34C8]/15"
                                required
                            />
                        </div>

                    </div>

                    {/* EMAIL */}
                    <div>
                        <label htmlFor="email" className="block mb-1 text-sm font-semibold text-slate-700 dark:text-slate-200">
                            Adresse e-mail
                        </label>

                        <input
                            type="email"
                            id="email"
                            placeholder="exemple@frederick.mg"
                            className="w-full px-3 py-2.5 border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 rounded-xl text-sm outline-none transition focus:border-[#4B34C8] focus:ring-4 focus:ring-[#4B34C8]/15"
                            required
                        />
                    </div>

                    {/* MOT DE PASSE */}
                    <div>
                        <label htmlFor="password" className="block mb-1 text-sm font-semibold text-slate-700 dark:text-slate-200">
                            Mot de passe
                        </label>

                        <input
                            type="password"
                            id="password"
                            placeholder="Créer un mot de passe"
                            className="w-full px-3 py-2.5 border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 rounded-xl text-sm outline-none transition focus:border-[#4B34C8] focus:ring-4 focus:ring-[#4B34C8]/15"
                            required
                        />
                    </div>

                    {/* CONFIRMATION */}
                    <div>
                        <label htmlFor="confirmPassword" className="block mb-1 text-sm font-semibold text-slate-700 dark:text-slate-200">
                            Confirmer le mot de passe
                        </label>

                        <input
                            type="password"
                            id="confirmPassword"
                            placeholder="Répéter le mot de passe"
                            className="w-full px-3 py-2.5 border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 rounded-xl text-sm outline-none transition focus:border-[#4B34C8] focus:ring-4 focus:ring-[#4B34C8]/15"
                            required
                        />
                    </div>

                    {/* BOUTON */}
                    <button
                        type="submit"
                        className="w-full py-2.5 px-4 bg-gradient-to-br from-[#4B34C8] to-[#1F7AE0] hover:brightness-110 text-sm text-white font-semibold rounded-xl transition duration-200"
                    >
                        Créer mon compte
                    </button>

                </form>

                {/* LIEN CONNEXION */}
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
