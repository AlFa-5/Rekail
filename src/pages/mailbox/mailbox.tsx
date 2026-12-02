
import Sent from './sent'
import Chat, { type ChatMessage } from './chat'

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
    MessageCircle
} from 'lucide-react'

import {
    useState,
    useEffect,
    useCallback,
    type ReactNode
} from 'react'

import { useNavigate } from 'react-router-dom'

import Header from '../header/header'
import Message from './message'
import type { Draft } from './message'
import Inbox from './inbox'

import VideoCall from './VideoCall'
import { useVideoCall } from './useVideoCall'

const API_URL = '/api'

// TYPES
type Conversation = {
    conversationId: number
    recipientId: number
    recipientEmail: string
    online: boolean
    lastMessage: string | null
    lastMessageAt: string | null
}

type ChatSocketMessage = {
    id: number
    conversationId: number
    from: string
    content: string
    sentAt: string
}

function Mailbox() {

    const [selected, setSelected] = useState(1)

    const [chatOpen, setChatOpen] = useState(false)
    const [draft, setDraft] = useState<Draft | null>(null)
    const [draftKey, setDraftKey] = useState(0)

    const [dialOpen, setDialOpen] = useState(false)
    const [dialTo, setDialTo] = useState('')

    // ÉTATS DU CHAT PRINCIPAL
    const [conversations, setConversations] = useState<Conversation[]>([])

    const [activeConversation, setActiveConversation] =
        useState<Conversation | null>(null)

    const [chatMessages, setChatMessages] = useState<ChatMessage[]>([])

    const [chatLoading, setChatLoading] = useState(false)
    const [chatSending, setChatSending] = useState(false)
    const [chatError, setChatError] = useState<string | null>(null)

    const navigate = useNavigate()

    // OUVERTURE DE LA FENÊTRE DE RÉDACTION
    const openCompose = (newDraft: Draft | null) => {
        setDraft(newDraft)
        setDraftKey(key => key + 1)
        setChatOpen(true)
    }

    // DÉCONNEXION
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

    // RÉCUPÉRATION DE L'UTILISATEUR CONNECTÉ
    const storedUser = sessionStorage.getItem('rekail_user')

    let myId: string | null = null

    try {
        const connectedUser = storedUser
            ? JSON.parse(storedUser)
            : null

        myId = connectedUser?.email?.trim().toLowerCase() ?? null

    } catch (error) {
        console.error(
            'Informations utilisateur invalides :',
            error
        )
    }

    // GESTION WEBRTC
    const video = useVideoCall(myId)

    const videoSetError = video.setError as (
        error: string | null
    ) => void

    // FORMATAGE DE L'HEURE
    const formatChatTime = (
        value: string | null | undefined
    ) => {
        if (!value) return ''

        const date = new Date(value)

        if (Number.isNaN(date.getTime())) return ''

        return date.toLocaleTimeString('fr-FR', {
            hour: '2-digit',
            minute: '2-digit'
        })
    }

    // CHARGER LES CONVERSATIONS
    const loadConversations = useCallback(async () => {

        const response = await fetch(
            `${API_URL}/chat/conversations`,
            {
                method: 'GET',
                credentials: 'include',
                cache: 'no-store'
            }
        )

        const data = await response.json()

        if (!response.ok || !data.success) {
            throw new Error(
                data.message ||
                'Impossible de charger les conversations.'
            )
        }

        setConversations(data.conversations ?? [])

    }, [])

    // CHARGEMENT INITIAL DES CONVERSATIONS
    useEffect(() => {

        if (!myId) return

        loadConversations().catch(error => {
            console.error(
                'Erreur chargement conversations :',
                error
            )

            setChatError(error.message)
        })

    }, [myId, loadConversations])

    // OUVRIR UNE CONVERSATION
    const openConversation = async (
        conversation: Conversation
    ) => {

        setSelected(6)

        setActiveConversation(conversation)
        setChatMessages([])

        setChatLoading(true)
        setChatError(null)

        try {

            const response = await fetch(
                `${API_URL}/chat/conversation/${encodeURIComponent(
                    conversation.recipientEmail
                )}`,
                {
                    method: 'GET',
                    credentials: 'include',
                    cache: 'no-store'
                }
            )

            const data = await response.json()

            if (!response.ok || !data.success) {
                throw new Error(
                    data.message ||
                    'Impossible de charger cette conversation.'
                )
            }

            const messages: ChatMessage[] = (
                data.messages ?? []
            ).map((
                message: {
                    id: number
                    mine: boolean
                    content: string
                    sentAt: string | null
                }
            ) => ({
                id: message.id,
                mine: message.mine,
                text: message.content,
                time: formatChatTime(message.sentAt)
            }))

            setChatMessages(messages)

            // IDENTIFIANTS CONFIRMÉS PAR LE BACKEND
            setActiveConversation({
                ...conversation,
                conversationId: data.conversationId,
                recipientId: data.recipientId
            })

            await loadConversations()

        } catch (error) {

            console.error(
                'Erreur ouverture conversation :',
                error
            )

            setChatError(
                error instanceof Error
                    ? error.message
                    : 'Erreur lors du chargement.'
            )

        } finally {
            setChatLoading(false)
        }
    }

    // ENVOYER UN MESSAGE
    const sendChatMessage = async (content: string) => {

        if (!activeConversation || chatSending) return

        setChatSending(true)
        setChatError(null)

        try {

            const response = await fetch(
                `${API_URL}/chat/send`,
                {
                    method: 'POST',
                    credentials: 'include',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        to: activeConversation.recipientEmail,
                        content
                    })
                }
            )

            const data = await response.json()

            if (!response.ok || !data.success) {
                throw new Error(
                    data.message ||
                    'Impossible d’envoyer le message.'
                )
            }

            const newMessage: ChatMessage = {
                id: data.messageId,
                mine: true,
                text: data.content,
                time: formatChatTime(
                    new Date().toISOString()
                )
            }

            // ÉVITER LES DOUBLONS
            setChatMessages(previous => {

                if (
                    previous.some(
                        message => message.id === newMessage.id
                    )
                ) {
                    return previous
                }

                return [...previous, newMessage]
            })

            await loadConversations()

        } catch (error) {

            console.error(
                'Erreur envoi message :',
                error
            )

            setChatError(
                error instanceof Error
                    ? error.message
                    : 'Erreur lors de l’envoi.'
            )

        } finally {
            setChatSending(false)
        }
    }

    // RÉCEPTION DES MESSAGES EN TEMPS RÉEL
    useEffect(() => {

        video.setChatMessageHandler(
            (msg: ChatSocketMessage) => {

                const sender = msg.from
                    ?.trim()
                    .toLowerCase()

                // VÉRIFIER LA CONVERSATION OUVERTE
                if (
                    activeConversation &&
                    sender === activeConversation.recipientEmail.toLowerCase() &&
                    msg.conversationId === activeConversation.conversationId
                ) {

                    const incomingMessage: ChatMessage = {
                        id: msg.id,
                        mine: false,
                        text: msg.content,
                        time: formatChatTime(msg.sentAt)
                    }

                    setChatMessages(previous => {

                        if (
                            previous.some(
                                message => message.id === msg.id
                            )
                        ) {
                            return previous
                        }

                        return [...previous, incomingMessage]
                    })
                }

                // ACTUALISER LA LISTE DES CONVERSATIONS
                loadConversations().catch(error => {
                    console.error(
                        'Erreur actualisation conversations :',
                        error
                    )
                })
            }
        )

        return () => {
            video.setChatMessageHandler(null)
        }

    }, [
        video.setChatMessageHandler,
        activeConversation,
        loadConversations
    ])

    // DISPARITION AUTOMATIQUE DES ERREURS VIDÉO
    useEffect(() => {

        if (!video.error) return

        const timer = setTimeout(() => {
            video.setError(null)
        }, 5000)

        return () => clearTimeout(timer)

    }, [video.error])

    // LANCEMENT D'UN APPEL VIDÉO
    const startCall = () => {

        const recipient = dialTo.trim().toLowerCase()

        if (!recipient) return

        if (recipient === myId) {
            videoSetError(
                'Vous ne pouvez pas vous appeler vous-même.'
            )
            return
        }

        video.call(recipient)

        setDialOpen(false)
        setDialTo('')
    }

    // BOUTONS DE NAVIGATION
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

                        <Sent />

                    ) : selected === 3 ? (

                        <div className="flex h-full items-center justify-center text-slate-400">
                            Messages en attente
                        </div>

                    ) : selected === 5 ? (

                        <div className="flex h-full items-center justify-center text-slate-400">
                            Corbeille
                        </div>

                    ) : selected === 6 ? (

                        <div className="flex min-h-0 flex-1">

                            {/* LISTE DES CONVERSATIONS */}
                            <aside className="flex w-[270px] shrink-0 flex-col border-r border-slate-100 dark:border-slate-800">

                                <div className="border-b border-slate-100 dark:border-slate-800 px-5 py-4">

                                    <h2 className="text-base font-semibold">
                                        Discussions
                                    </h2>

                                    <p className="mt-1 text-xs text-slate-400">
                                        {conversations.length} conversation(s)
                                    </p>

                                </div>

                                <div className="flex-1 overflow-y-auto p-2">

                                    {conversations.length === 0 ? (

                                        <p className="px-3 py-8 text-center text-sm text-slate-400">
                                            Aucune conversation pour le moment.
                                        </p>

                                    ) : (

                                        conversations.map(conversation => {

                                            const email = conversation.recipientEmail
                                            const name = email.split('@')[0]

                                            return (

                                                <button
                                                    key={conversation.conversationId}
                                                    type="button"
                                                    onClick={() => openConversation(conversation)}
                                                    className={`mb-1 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition ${
                                                        activeConversation?.conversationId === conversation.conversationId
                                                            ? 'bg-violet-50 dark:bg-violet-500/10'
                                                            : 'hover:bg-slate-50 dark:hover:bg-slate-800'
                                                    }`}
                                                >

                                                    <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E9E5FB] font-semibold text-[#4B34C8] dark:bg-[#4B34C8]/25 dark:text-[#A99BFF]">

                                                        {name.charAt(0).toUpperCase()}

                                                        <span
                                                            className={`absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white dark:border-slate-900 ${
                                                                conversation.online
                                                                    ? 'bg-emerald-500'
                                                                    : 'bg-slate-400'
                                                            }`}
                                                        />

                                                    </div>

                                                    <div className="min-w-0 flex-1">

                                                        <p className="truncate text-sm font-semibold">
                                                            {name}
                                                        </p>

                                                        <p className="truncate text-xs text-slate-400">
                                                            {conversation.lastMessage ?? 'Nouvelle conversation'}
                                                        </p>

                                                    </div>

                                                </button>
                                            )
                                        })
                                    )}

                                </div>

                            </aside>

                            {/* CONTENU DE LA CONVERSATION */}
                            <div className="flex min-w-0 flex-1 flex-col">

                                {chatError && (
                                    <div className="m-3 rounded-lg bg-red-50 px-4 py-2 text-sm text-red-600 dark:bg-red-500/10 dark:text-red-400">
                                        {chatError}
                                    </div>
                                )}

                                {chatLoading ? (

                                    <div className="flex flex-1 items-center justify-center text-sm text-slate-400">
                                        Chargement de la conversation...
                                    </div>

                                ) : activeConversation ? (

                                    <Chat
                                        contact={{
                                            name: activeConversation.recipientEmail.split('@')[0],
                                            email: activeConversation.recipientEmail,
                                            online: activeConversation.online
                                        }}
                                        messages={chatMessages}
                                        onSend={sendChatMessage}
                                        sending={chatSending}
                                        onBackToMail={() => setSelected(1)}
                                        onVideoCall={(email) => {

                                            if (email === myId) {
                                                videoSetError(
                                                    'Vous ne pouvez pas vous appeler vous-même.'
                                                )
                                                return
                                            }

                                            video.call(email)
                                        }}
                                    />

                                ) : (

                                    <div className="flex flex-1 flex-col items-center justify-center gap-2 text-slate-400">

                                        <MessageCircle size={35} strokeWidth={1.4} />

                                        <p className="text-sm">
                                            Sélectionnez une conversation
                                        </p>

                                    </div>
                                )}

                            </div>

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

                    {/* APPEL VIDÉO */}
                    <button
                        type="button"
                        title="Appel vidéo"
                        onClick={() => setDialOpen(true)}
                        className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 dark:text-slate-300 transition hover:bg-white dark:hover:bg-slate-800 hover:text-[#4B34C8] dark:hover:text-[#A99BFF] hover:shadow-sm"
                    >
                        <Video size={21} strokeWidth={1.8} />
                    </button>

                    {/* CHAT */}
                    <button
                        type="button"
                        title="Chat"
                        onClick={() => setSelected(6)}
                        className={`flex h-10 w-10 items-center justify-center rounded-xl transition ${
                            selected === 6
                                ? 'bg-white text-[#4B34C8] shadow-sm dark:bg-slate-800 dark:text-[#A99BFF]'
                                : 'text-slate-500 hover:bg-white hover:text-[#4B34C8] dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-[#A99BFF]'
                        }`}
                    >
                        <MessageCircle size={21} strokeWidth={1.8} />
                    </button>

                    {/* PARAMÈTRES */}
                    <button
                        type="button"
                        title="Paramètres"
                        className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 dark:text-slate-300 transition hover:bg-white dark:hover:bg-slate-800 hover:text-[#4B34C8] dark:hover:text-[#A99BFF] hover:shadow-sm"
                    >
                        <Settings size={21} strokeWidth={1.8} />
                    </button>

                </section>

            </main>

            {/* FENÊTRE DE RÉDACTION */}
            {chatOpen && (
                <Message
                    key={draftKey}
                    draft={draft}
                    onClose={() => setChatOpen(false)}
                    onVideoCall={(email) => {
                        video.call(email)
                        setChatOpen(false)
                    }}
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

            {/* MESSAGE D'ERREUR VIDÉO */}
            {video.error && (
                <div className="fixed right-4 top-4 z-[60] rounded-xl bg-red-600 px-4 py-3 text-white shadow-lg">
                    {video.error}
                </div>
            )}

        </div>
    )
}

export default Mailbox
