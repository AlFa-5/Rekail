import { ContactRound, Settings, Clock, LogOut, Inbox as Inboxicon, Send, MailOpen, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Header from '../header/header'
import Message from './message'
import type { Draft } from './message'
import Inbox from './inbox'

const API_URL = 'http://192.168.88.19:8080/rekail_back/api'


function Mailbox() {
    const [selected, setSelected] = useState(1)
    const [chatOpen, setChatOpen] = useState(false)
    const [draft, setDraft] = useState<Draft | null>(null)
    const [draftKey, setDraftKey] = useState(0)
    const navigate = useNavigate()

    // Ouvre la fenêtre de rédaction (vide ou pré-remplie)
    const openCompose = (newDraft: Draft | null) => {
        setDraft(newDraft)
        setDraftKey(key => key + 1)
        setChatOpen(true)
    }

    const handleLogout = async () => {
        try {
            await fetch(`${API_URL}/auth/logout`, {
                method: 'POST',
                credentials: 'include'
            })
        } catch (error) {
            console.error('Erreur lors de la déconnexion :', error)
        } finally {
            sessionStorage.removeItem('rekail_user')
            navigate('/login', { replace: true })
        }
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-[#F1EFFA] via-[#F7F8FC] to-[#E9EDF5] text-slate-800 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 dark:text-slate-100">

            {/* EN-TÊTE GLOBAL */}
            <Header />
            {/* CONTENU PRINCIPAL */}
            <main className="flex h-[calc(100vh-76px)] gap-5 px-6 pt-0 pb-4">

                {/* COLONNE GAUCHE */}
                <section className="w-[230px] shrink-0 flex flex-col gap-6 py-5">
                    {/*NOUVEAU MESSAGE*/}

                    <button
                        onClick={() => openCompose(null)}
                        className="mb-4 flex items-center gap-3 rounded-xl bg-gradient-to-br from-[#4B34C8] to-[#1F7AE0] px-4 py-3 font-semibold text-white shadow-sm transition hover:brightness-110"
                    >
                        <span className="text-xl">+</span>
                        Nouveau message
                    </button>

                    {/* DOSSIERS */}
                    <nav className="flex flex-col gap-2">

                        <button
                            onClick={() => setSelected(1)}
                            className={`flex items-center gap-3 rounded-xl px-4 py-3 text-left transition ${selected === 1
                                ? 'bg-white text-[#4B34C8] dark:text-[#A99BFF] font-semibold shadow-sm dark:bg-slate-800'
                                : 'text-slate-600 hover:bg-white/60 dark:text-slate-300 dark:hover:bg-slate-800/60'
                                }`}
                        >
                            <Inboxicon size={21} strokeWidth={1.8} />
                            <span>Inbox</span>
                        </button>

                        <button
                            onClick={() => setSelected(2)}
                            className={`flex items-center gap-3 rounded-xl px-4 py-3 text-left transition ${selected === 2
                                ? 'bg-white text-[#4B34C8] dark:text-[#A99BFF] font-semibold shadow-sm dark:bg-slate-800'
                                : 'text-slate-600 hover:bg-white/60 dark:text-slate-300 dark:hover:bg-slate-800/60'
                                }`}
                        >
                            <Send size={21} strokeWidth={1.8} />
                            <span>Messages envoyés</span>
                        </button>

                        <button
                            onClick={() => setSelected(3)}
                            className={`flex items-center gap-3 rounded-xl px-4 py-3 text-left transition ${selected === 3
                                ? 'bg-white text-[#4B34C8] dark:text-[#A99BFF] font-semibold shadow-sm dark:bg-slate-800'
                                : 'text-slate-600 hover:bg-white/60 dark:text-slate-300 dark:hover:bg-slate-800/60'
                                }`}
                        >
                            <Clock size={21} strokeWidth={1.8} />
                            <span>Messages en attente</span>
                        </button>

                        <button
                            onClick={() => setSelected(4)}
                            className={`flex items-center gap-3 rounded-xl px-4 py-3 text-left transition ${selected === 4
                                ? 'bg-white text-[#4B34C8] dark:text-[#A99BFF] font-semibold shadow-sm dark:bg-slate-800'
                                : 'text-slate-600 hover:bg-white/60 dark:text-slate-300 dark:hover:bg-slate-800/60'
                                }`}
                        >
                            <MailOpen size={21} strokeWidth={1.8} />
                            <span>Messages reçu</span>
                        </button>

                        <button
                            onClick={() => setSelected(5)}
                            className={`flex items-center gap-3 rounded-xl px-4 py-3 text-left transition ${selected === 5
                                ? 'bg-white text-[#4B34C8] dark:text-[#A99BFF] font-semibold shadow-sm dark:bg-slate-800'
                                : 'text-slate-600 hover:bg-white/60 dark:text-slate-300 dark:hover:bg-slate-800/60'
                                }`}
                        >
                            <Trash2 size={21} strokeWidth={1.8} />
                            <span>Corbeille</span>
                        </button>

                    </nav>
                    {/* DÉCONNEXION EN BAS */}
                    <button
                        type="button"
                        onClick={handleLogout}
                        className="mt-auto flex items-center gap-3 rounded-xl px-4 py-3 font-medium text-slate-600 dark:text-slate-300 transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10 dark:hover:text-red-400">
                        <LogOut size={21} strokeWidth={1.8} />
                        Déconnexion
                    </button>
                </section>


                {/* ZONE DE DISCUSSION */}
                <section className="flex-1 min-w-0 flex flex-col my-2 mr-2 ml-1 rounded-2xl border border-slate-200/80 bg-white/90 dark:border-slate-700 dark:bg-slate-900/90 shadow-sm overflow-hidden">

                    {selected === 1 || selected === 4 ? (
                        <Inbox onReply={openCompose} />
                    ) : selected === 2 ? (
                        <div className="flex h-full items-center justify-center text-slate-400">
                            Messages envoyés
                        </div>
                    ) : selected === 3 ? (
                        <div className="flex h-full items-center justify-center text-slate-400">
                            Messages en attente
                        </div>
                    ) : (
                        <div className="flex h-full items-center justify-center text-slate-400">
                            Corbeille
                        </div>
                    )}

                </section>

                {/* SECTION 3 : OUTILS LATÉRAUX */}
                <section className="w-[20px] shrink-0 flex flex-col items-center gap-4 py-5">

                    <button
                        title="Contacts"
                        className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 dark:text-slate-300 transition hover:bg-white dark:hover:bg-slate-800 hover:text-[#4B34C8] dark:hover:text-[#A99BFF] hover:shadow-sm"
                    >
                        <ContactRound size={21} strokeWidth={1.8} />
                    </button>

                    <button
                        title="Paramètres"
                        className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 dark:text-slate-300 transition hover:bg-white dark:hover:bg-slate-800 hover:text-[#4B34C8] dark:hover:text-[#A99BFF] hover:shadow-sm"
                    >
                        <Settings size={21} strokeWidth={1.8} />
                    </button>

                </section>

            </main>
            {chatOpen && (
                <Message
                    key={draftKey}
                    draft={draft}
                    onClose={() => setChatOpen(false)}
                />
            )}

        </div>
    )
}

export default Mailbox