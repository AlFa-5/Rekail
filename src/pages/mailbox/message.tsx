
import {
    Video,
    VideoOff,
    PhoneOff,
    MessageCircle,
    MessageCircleOff
} from 'lucide-react'

import { useState, useEffect } from 'react'
import { findContact } from '../../data/contacts'
import Chat from './chat'
import type { ChatMessage } from './chat'

// Adresse du backend Rekail

const API_URL = '/api'

// Valeurs de départ du formulaire (utilisées pour répondre)
export type Draft = {
    recipient: string
    subject: string
    content: string
}

type MessageProps = {
    onClose: () => void
    draft?: Draft | null
    onVideoCall: (email: string) => void
}

function Message({ onClose, draft, onVideoCall }: MessageProps) {
    const [recipient, setRecipient] = useState(draft?.recipient ?? '')
    const [onlineStatus, setOnlineStatus] = useState<boolean | null>(null)
    const [checkingStatus, setCheckingStatus] = useState(false)
    const [subject, setSubject] = useState(draft?.subject ?? '')
   const [content, setContent] = useState('')

useEffect(() => {
    if (draft) {
        setRecipient(draft.recipient)
        setSubject(draft.subject)
        setContent('')
    }
}, [draft])


    const [inCall, setInCall] = useState(false)
    const [chatOpen, setChatOpen] = useState(false)
    const [chats, setChats] = useState<Record<string, ChatMessage[]>>({})

    // États de l'envoi d'e-mail
    const [sending, setSending] = useState(false)
    const [sendStatus, setSendStatus] = useState('')

    // Récupérer le statut réel du destinataire depuis le backend
    useEffect(() => {
        const email = recipient.trim()

        setOnlineStatus(null)

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            setCheckingStatus(false)
            return
        }

        let cancelled = false

        setCheckingStatus(true)

        const timer = setTimeout(async () => {
            try {
                const response = await fetch(
                    `${API_URL}/auth/status?email=${encodeURIComponent(email)}`,
                    {
                        method: 'GET',
                        credentials: 'include',
                        cache: 'no-store',
                    }
                )

                if (!response.ok) {
                    if (!cancelled) setOnlineStatus(null)
                    return
                }

                const data = await response.json()

                if (!cancelled) {
                    setOnlineStatus(data.status === 'ONLINE')
                }

            } catch (error) {
                console.error('Erreur de récupération du statut :', error)

                if (!cancelled) setOnlineStatus(null)

            } finally {
                if (!cancelled) setCheckingStatus(false)
            }
        }, 400)

        return () => {
            cancelled = true
            clearTimeout(timer)
        }
    }, [recipient])

    // Conserver le nom des contacts connus
    const knownContact = findContact(recipient)

    const contact = recipient.trim()
        ? {
            name: knownContact?.name ?? recipient.trim().split('@')[0],
            email: recipient.trim(),
            online: onlineStatus === true,
        }
        : undefined

    const canCall = contact?.online === true

    // Le chat n'est possible que si la personne est en ligne
    const showChat = chatOpen && canCall && !!contact

    const chatTitle = !recipient
        ? "Saisissez d'abord un destinataire"
        : !contact
            ? 'Destinataire inconnu : chat impossible'
            : contact.online
                ? `Discuter avec ${contact.name}`
                : `${contact.name} n'est pas en ligne : envoyez-lui un e-mail`

    // Envoyer un message dans le chat local
    
    // Envoyer un véritable message dans le Chat
    const sendChat = async (text: string) => {
        if (!contact || !text.trim()) return

        try {
            const response = await fetch(`${API_URL}/chat/send`, {
                method: 'POST',
                credentials: 'include',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    to: contact.email,
                    content: text.trim(),
                }),
            })

            const data = await response.json()

            if (!response.ok || !data.success) {
                throw new Error(
                    data.message || "Échec de l'envoi du message."
                )
            }

            const msg: ChatMessage = {
                id: data.messageId,
                mine: true,
                text: data.content,
                time: new Date().toLocaleTimeString('fr-FR', {
                    hour: '2-digit',
                    minute: '2-digit'
                }),
            }

            setChats(prev => ({
                ...prev,
                [contact.email]: [
                    ...(prev[contact.email] ?? []),
                    msg
                ]
            }))

        } catch (error) {
            console.error("Erreur d'envoi du Chat :", error)

            alert(
                error instanceof Error
                    ? error.message
                    : "Impossible d'envoyer le message."
            )
        }
    }


    const callTitle = !recipient
        ? "Saisissez d'abord un destinataire"
        : !contact
            ? 'Destinataire inconnu : appel impossible'
            : contact.online
                ? `Appel vidéo avec ${contact.name}`
                : `${contact.name} n'est pas en ligne : appel impossible`

    // Envoi réel de l'e-mail via le backend
    const handleSubmit = async (
        event: React.FormEvent<HTMLFormElement>
    ) => {
        event.preventDefault()

        if (sending) return

        setSending(true)
        setSendStatus('')

        try {
            const response = await fetch(`${API_URL}/mail/send`, {
                method: 'POST',
                credentials: 'include',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    recipient,
                    subject,
                    content,
                }),
            })

            const data = await response.json().catch(() => ({}))

            if (!response.ok) {
                throw new Error(
                    data.error || "Échec de l'envoi du message."
                )
            }

            setSendStatus('Message envoyé avec succès.')

            // Réinitialiser le formulaire après succès
            setRecipient('')
            setSubject('')
            setContent('')

        } catch (error) {
            setSendStatus(
                error instanceof Error
                    ? error.message
                    : 'Une erreur est survenue.'
            )
        } finally {
            setSending(false)
        }
    }

    return (
        <div className="fixed bottom-5 right-6 z-50 flex h-[580px] max-h-[80vh] w-[520px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900 shadow-2xl">

            {/* EN-TÊTE */}
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 px-6 py-4">

                <h2 className="text-base font-semibold text-slate-700 dark:text-slate-100">
                    {showChat
                        ? `Chat avec ${contact?.name}`
                        : 'Nouveau message'}
                </h2>

                <div className="flex items-center gap-1">

                    {/* BOUTON CHAT */}
                    <button
                        type="button"
                        onClick={() => canCall && setChatOpen(open => !open)}
                        disabled={!canCall}
                        title={chatTitle}
                        aria-label={chatTitle}
                        className={`rounded-lg border px-3 py-2 transition ${canCall
                            ? 'text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300'
                            : 'cursor-not-allowed text-slate-300 dark:text-slate-600'
                            }`}
                    >
                        {canCall
                            ? <MessageCircle size={19} />
                            : <MessageCircleOff size={19} />}
                    </button>

                    {/* BOUTON APPEL VIDÉO */}
                    <button
                        type="button"
                        onClick={() => {
                            if (canCall && contact) {
                                onVideoCall(contact.email)
                            }
                        }}
                        disabled={!canCall}
                        title={callTitle}
                        aria-label={callTitle}
                        className={`rounded-lg border px-3 py-2 transition ${canCall
                            ? 'text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300'
                            : 'cursor-not-allowed text-slate-300 dark:text-slate-600'
                            }`}
                    >
                        {canCall
                            ? <Video size={19} />
                            : <VideoOff size={19} />}
                    </button>

                    {/* FERMER */}
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg px-3 py-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                        ✕
                    </button>

                </div>
            </div>

            {/* APPEL EN COURS */}
            {inCall && contact && (
                <div className="flex items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 bg-emerald-50 dark:bg-emerald-500/10 px-6 py-3">

                    <span className="text-sm text-emerald-700 dark:text-emerald-400">
                        Appel vidéo en cours avec {contact.name}…
                    </span>

                    <button
                        type="button"
                        onClick={() => setInCall(false)}
                        className="flex items-center gap-2 rounded-lg bg-red-500 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-600"
                    >
                        <PhoneOff size={14} />
                        Raccrocher
                    </button>

                </div>
            )}

            {/* CHAT */}
            {showChat && contact && (
                <Chat
                contact={contact}
                messages={chats[contact.email] ?? []}
                onSend={sendChat}
                onBackToMail={() => setChatOpen(false)}
                onVideoCall={onVideoCall}
            />
            )}

            {/* FORMULAIRE EMAIL */}
            <form
                onSubmit={handleSubmit}
                className={`flex flex-1 flex-col min-h-0 ${showChat ? 'hidden' : ''
                    }`}
            >

                {/* DESTINATAIRE */}
                <div className="flex items-center gap-4 border-b border-slate-100 dark:border-slate-800 px-6 py-4">

                    <label className="w-12 text-sm text-slate-500 dark:text-slate-400">
                        À
                    </label>

                    <input
                        type="email"
                        required
                        value={recipient}
                        onChange={(e) => {
                            setRecipient(e.target.value)
                            setInCall(false)
                            setChatOpen(false)
                        }}
                        placeholder="Adresse e-mail du destinataire"
                        className="flex-1 bg-transparent text-sm text-slate-700 dark:text-slate-100 outline-none placeholder:text-slate-400"
                    />

                    {contact && (
                        <span className={`flex shrink-0 items-center gap-1.5 text-xs ${checkingStatus
                            ? 'text-blue-500'
                            : onlineStatus === true
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-slate-400 dark:text-slate-500'
                            }`}>
                            <span className={`h-2 w-2 rounded-full ${checkingStatus
                                ? 'bg-blue-500 animate-pulse'
                                : onlineStatus === true
                                    ? 'bg-emerald-500'
                                    : 'bg-slate-400 dark:bg-slate-600'
                                }`} />

                            {checkingStatus
                                ? 'Vérification...'
                                : onlineStatus === true
                                    ? 'En ligne'
                                    : onlineStatus === false
                                        ? 'Hors ligne'
                                        : 'Statut indisponible'}
                        </span>
                    )}
                </div>

                {/* OBJET */}
                <div className="flex items-center gap-4 border-b border-slate-100 dark:border-slate-800 px-6 py-4">

                    <label className="w-12 text-sm text-slate-500 dark:text-slate-400">
                        Objet
                    </label>

                    <input
                        type="text"
                        required
                        value={subject}
                        onChange={(e) => setSubject(e.target.value)}
                        placeholder="Objet du message"
                        className="flex-1 bg-transparent text-sm text-slate-700 dark:text-slate-100 outline-none placeholder:text-slate-400"
                    />

                </div>

                {/* CONTENU */}
                <textarea
                    required
                    autoFocus={Boolean(draft)}
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="Écrivez votre message..."
                    className="flex-1 min-h-[200px] resize-none bg-transparent px-6 py-5 text-sm leading-7 text-slate-700 dark:text-slate-100 outline-none placeholder:text-slate-400"
                />

                {/* PIED DE PAGE */}
                <div className="flex items-center justify-between gap-3 border-t border-slate-100 dark:border-slate-800 px-6 py-4">

                    {/* RÉSULTAT DE L'ENVOI */}
                    {sendStatus && (
                        <p
                            role="status"
                            className={`mr-auto text-xs ${sendStatus === 'Message envoyé avec succès.'
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-red-500'
                                }`}
                        >
                            {sendStatus}
                        </p>
                    )}

                    {/* BOUTON ENVOYER */}
                    <button
                        type="submit"
                        disabled={sending}
                        className="flex items-center gap-2 rounded-lg bg-gradient-to-br from-[#4B34C8] to-[#1F7AE0] px-5 py-2.5 text-sm font-medium text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {sending ? 'Envoi...' : 'Envoyer'}
                        <span>➤</span>
                    </button>

                </div>

            </form>

        </div>
    )
}

export default Message
