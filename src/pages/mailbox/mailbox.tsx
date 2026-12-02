
import {
    ContactRound,
    Settings,
    Clock,
    LogOut,
    Inbox as Inboxicon,
    Send,
    MailOpen,
    Trash2,
    Video,
    UserRound,
    ChevronRight
} from 'lucide-react'

import { useState, useEffect, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'

import Header from '../header/header'
import Message from './message'
import type { Draft } from './message'
import Inbox from './inbox'

import VideoCall from './VideoCall'
import { useVideoCall } from './useVideoCall'

const API_URL = '/api'

function Mailbox() {
    const [selected, setSelected] = useState(1)
    const [chatOpen, setChatOpen] = useState(false)
    const [draft, setDraft] = useState<Draft | null>(null)
    const [draftKey, setDraftKey] = useState(0)

    const [dialOpen, setDialOpen] = useState(false)
    const [dialTo, setDialTo] = useState('')

    // Menu paramètres
    const [settingsOpen, setSettingsOpen] = useState(false)

    const navigate = useNavigate()

    // Ouverture de la fenêtre de rédaction
    const openCompose = (newDraft: Draft | null) => {
        setDraft(newDraft)
        setDraftKey(key => key + 1)
        setChatOpen(true)
    }

    // Déconnexion
    const handleLogout = async () => {
        try {
            await fetch(`${API_URL}/auth/logout`, {
                method: 'POST',
                credentials: 'include'
            })
        } catch (error) {
            console.error(
                'Erreur lors de la déconnexion :',
                error
            )
        } finally {
            sessionStorage.removeItem('rekail_user')
            navigate('/login', { replace: true })
        }
    }

    // Récupération de l'utilisateur connecté
    const storedUser = sessionStorage.getItem('rekail_user')

    let myId: string | null = null

    try {
        const connectedUser = storedUser
            ? JSON.parse(storedUser)
            : null

        myId = connectedUser?.email?.trim().toLowerCase() ?? null
    } catch (error) {
        console.error('Informations utilisateur invalides :', error)
    }

    // Gestion WebRTC
    const video = useVideoCall(myId)

    // Disparition automatique des erreurs
    useEffect(() => {
        if (!video.error) return

        const timer = setTimeout(() => {
            video.setError(null)
        }, 5000)

        return () => clearTimeout(timer)
    }, [video.error])

    // Lancement d'un appel vidéo
    const startCall = () => {
        const recipient = dialTo.trim().toLowerCase()

        if (!recipient) return

        if (recipient === myId) {
            video.setError('Vous ne pouvez pas vous appeler vous-même.')
            return
        }

        video.call(recipient)

        setDialOpen(false)
        setDialTo('')
    }

    // Boutons de navigation
    const folderBtn = (
        id: number,
        icon: ReactNode,
        label: string
    ) => (
        <button
            type="button"
            onClick={() => setSelected(id)}
            className={`flex items-center gap-3 rounded-xl px-4 py-3 text-left transition ${
                selected === id
                    ? 'bg-white text-[#4B34C8] dark:text-[#A99BFF] font-semibold shadow-sm dark:bg-slate-800'
                    : 'text-slate-600 hover:bg-white/60 dark:text-slate-300 dark:hover:bg-slate-800/60'
            }`}
        >
            {icon}
            <span>{label}</span>
        </button>
    )

    return (
        <div className="min-h-screen bg-gradient-to-br from-[#F1EFFA] via-[#F7F8FC] to-[#E9EDF5] text-slate-800 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 dark:text-slate-100">

            <Header />

            <main className="flex h-[calc(100vh-76px)] gap-5 px-6 pt-0 pb-4">

                {/* COLONNE GAUCHE */}
                <section className="w-[230px] shrink-0 flex flex-col gap-6 py-5">

                    <button
                        type="button"
                        onClick={() => openCompose(null)}
                        className="mb-4 flex items-center gap-3 rounded-xl bg-gradient-to-br from-[#4B34C8] to-[#1F7AE0] px-4 py-3 font-semibold text-white shadow-sm transition hover:brightness-110"
                    >
                        <span className="text-xl">+</span>
                        Nouveau message
                    </button>

                    <nav className="flex flex-col gap-2">

                        {folderBtn(
                            1,
                            <Inboxicon size={21} strokeWidth={1.8} />,
                            'Inbox'
                        )}

                        {folderBtn(
                            2,
                            <Send size={21} strokeWidth={1.8} />,
                            'Messages envoyés'
                        )}

                        {folderBtn(
                            3,
                            <Clock size={21} strokeWidth={1.8} />,
                            'Messages en attente'
                        )}

                        {folderBtn(
                            4,
                            <MailOpen size={21} strokeWidth={1.8} />,
                            'Messages reçus'
                        )}

                        {folderBtn(
                            5,
                            <Trash2 size={21} strokeWidth={1.8} />,
                            'Corbeille'
                        )}

                    </nav>

                    {/* DÉCONNEXION */}
                    <button
                        type="button"
                        onClick={handleLogout}
                        className="mt-auto flex items-center gap-3 rounded-xl px-4 py-3 font-medium text-slate-600 dark:text-slate-300 transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10 dark:hover:text-red-400"
                    >
                        <LogOut size={21} strokeWidth={1.8} />
                        Déconnexion
                    </button>

                </section>

                {/* ZONE CENTRALE */}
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

                {/* OUTILS LATÉRAUX */}
                <section className="relative z-10 w-14 shrink-0 flex flex-col items-center gap-4 py-5">

                    <button
                        type="button"
                        title="Contacts"
                        className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 dark:text-slate-300 transition hover:bg-white dark:hover:bg-slate-800 hover:text-[#4B34C8] dark:hover:text-[#A99BFF] hover:shadow-sm"
                    >
                        <ContactRound size={21} strokeWidth={1.8} />
                    </button>

                    {/* BOUTON APPEL VIDÉO */}
                    <button
                        type="button"
                        title="Appel vidéo"
                        onClick={() => setDialOpen(true)}
                        className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 dark:text-slate-300 transition hover:bg-white dark:hover:bg-slate-800 hover:text-[#4B34C8] dark:hover:text-[#A99BFF] hover:shadow-sm"
                    >
                        <Video size={21} strokeWidth={1.8} />
                    </button>

                    {/* PARAMÈTRES */}
                    <div className="relative">

                        <button
                            type="button"
                            title="Paramètres"
                            onClick={() => setSettingsOpen(!settingsOpen)}
                            className={`flex h-10 w-10 items-center justify-center rounded-xl transition ${
                                settingsOpen
                                    ? 'bg-white text-[#4B34C8] shadow-sm dark:bg-slate-800 dark:text-[#A99BFF]'
                                    : 'text-slate-500 hover:bg-white hover:text-[#4B34C8] dark:text-slate-300 dark:hover:bg-slate-800'
                            }`}
                        >
                            <Settings size={21} strokeWidth={1.8} />
                        </button>

                        {/* MENU PARAMÈTRES */}
                        {settingsOpen && (
                            <div className="absolute right-14 top-0 z-50 w-56 rounded-xl border border-slate-200 bg-white p-2 shadow-xl dark:border-slate-700 dark:bg-slate-900">

                                {/* PROFIL */}
                                <button
                                    type="button"
                                    onClick={() => setSettingsOpen(false)}
                                    className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-3 text-sm text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                                >
                                    <span className="flex items-center gap-3">
                                        <UserRound size={19} />
                                        Profil du compte
                                    </span>
                                    <ChevronRight size={17} />
                                </button>

                                {/* SUPPRESSION DU COMPTE */}
                                <button
                                    type="button"
                                    onClick={() => setSettingsOpen(false)}
                                    className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-3 text-sm text-red-600 transition hover:bg-red-50 dark:hover:bg-red-500/10"
                                >
                                    <span className="flex items-center gap-3">
                                        <Trash2 size={19} />
                                        Suppression de compte
                                    </span>
                                    <ChevronRight size={17} />
                                </button>

                            </div>
                        )}

                    </div>

                </section>

            </main>

            {/* FENÊTRE DE RÉDACTION */}
            {chatOpen && (
                <Message
                    key={draftKey}
                    draft={draft}
                    onClose={() => setChatOpen(false)}
                />
            )}

            {/* SAISIE DE L'ADRESSE À APPELER */}
            {dialOpen && (
                <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40">

                    <div className="w-[360px] rounded-2xl bg-white p-6 shadow-xl dark:bg-slate-900">

                        <h3 className="mb-4 text-lg font-semibold">
                            Appel vidéo
                        </h3>

                        <input
                            autoFocus
                            type="email"
                            value={dialTo}
                            onChange={(e) => setDialTo(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') startCall()
                            }}
                            placeholder="adresse@mondomaine.mg"
                            className="mb-4 w-full rounded-xl border border-slate-300 bg-transparent px-4 py-3 outline-none focus:border-[#4B34C8] dark:border-slate-600"
                        />

                        <div className="flex justify-end gap-3">

                            <button
                                type="button"
                                onClick={() => {
                                    setDialOpen(false)
                                    setDialTo('')
                                }}
                                className="rounded-xl px-4 py-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                            >
                                Annuler
                            </button>

                            <button
                                type="button"
                                onClick={startCall}
                                disabled={!dialTo.trim()}
                                className="rounded-xl bg-gradient-to-br from-[#4B34C8] to-[#1F7AE0] px-4 py-2 font-semibold text-white hover:brightness-110 disabled:opacity-50"
                            >
                                Appeler
                            </button>

                        </div>

                    </div>
                </div>
            )}

            {/* FENÊTRE D'APPEL VIDÉO */}
            <VideoCall
                status={video.status}
                peerId={video.peerId}
                localStream={video.localStream}
                remoteStream={video.remoteStream}
                onAccept={video.accept}
                onReject={video.reject}
                onHangup={video.hangup}
            />

            {/* MESSAGE D'ERREUR */}
            {video.error && (
                <div className="fixed right-4 top-4 z-[60] rounded-xl bg-red-600 px-4 py-3 text-white shadow-lg">
                    {video.error}
                </div>
            )}

        </div>
    )
}

export default Mailbox
