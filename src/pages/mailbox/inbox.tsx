
import {
    RefreshCw,
    ArrowLeft,
    MailOpen,
    Search,
    Reply,
    Trash2
} from 'lucide-react'

import { useEffect, useState } from 'react'
import type { Draft } from './message'

const API_URL = 'http://192.168.88.19:8080/rekail_back/api'

type Mail = {
    uid: number
    sender: string
    senderEmail: string
    subject: string
    preview: string
    date: string
    unread: boolean
}

type MailDetail = {
    uid: number
    sender: string
    senderEmail: string
    subject: string
    date: string
    body: string
    unread: boolean
}

function formatDate(date: string) {
    if (!date) return ''

    const parsedDate = new Date(date)

    if (Number.isNaN(parsedDate.getTime())) return date

    return new Intl.DateTimeFormat('fr-FR', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit'
    }).format(parsedDate)
}

type InboxProps = {
    onReply: (draft: Draft) => void
}

function Inbox({ onReply }: InboxProps) {
    const [mails, setMails] = useState<Mail[]>([])
    const [senderStatuses, setSenderStatuses] = useState<Record<string, boolean | null>>({})
    const [search, setSearch] = useState('')
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [selectedMail, setSelectedMail] = useState<MailDetail | null>(null)
    const [loadingDetail, setLoadingDetail] = useState(false)

    // Sélection des messages
    const [selectedUids, setSelectedUids] = useState<number[]>([])
    const [deleting, setDeleting] = useState(false)
    const [actionMessage, setActionMessage] = useState('')
    const [showDeleteModal, setShowDeleteModal] = useState(false)

    // ==========================================
    // CHARGER LA BOÎTE DE RÉCEPTION
    // ==========================================

    const loadInbox = async () => {
        setLoading(true)
        setError('')

        try {
            const response = await fetch(`${API_URL}/mail/inbox`, {
                method: 'GET',
                credentials: 'include',
                cache: 'no-store'
            })

            if (response.status === 401) {
                throw new Error('Session expirée. Veuillez vous reconnecter.')
            }

            if (!response.ok) {
                throw new Error('Impossible de récupérer les messages.')
            }

            const data: Mail[] = await response.json()
            setMails(data)

        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Une erreur est survenue.'
            )
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        loadInbox()
    }, [])
    // Récupérer le statut en ligne des expéditeurs
    useEffect(() => {
        let cancelled = false

        const emails = [...new Set(
            mails
                .map(mail => mail.senderEmail?.trim().toLowerCase())
                .filter((email): email is string => Boolean(email))
        )]

        const loadSenderStatuses = async () => {
            const statuses: Record<string, boolean | null> = {}

            await Promise.all(
                emails.map(async email => {
                    try {
                        const response = await fetch(
                            `${API_URL}/auth/status?email=${encodeURIComponent(email)}`,
                            {
                                method: 'GET',
                                credentials: 'include',
                                cache: 'no-store'
                            }
                        )

                        if (!response.ok) {
                            statuses[email] = null
                            return
                        }

                        const data = await response.json()

                        statuses[email] = data.status === 'ONLINE'

                    } catch {
                        statuses[email] = null
                    }
                })
            )

            if (!cancelled) {
                setSenderStatuses(statuses)
            }
        }

        if (emails.length > 0) {
            loadSenderStatuses()
        } else {
            setSenderStatuses({})
        }

        return () => {
            cancelled = true
        }
    }, [mails])

    // ==========================================
    // OUVRIR UN MESSAGE
    // ==========================================

    const openMessage = async (uid: number) => {
        setLoadingDetail(true)
        setError('')

        try {
            const response = await fetch(
                `${API_URL}/mail/inbox/${uid}`,
                {
                    method: 'GET',
                    credentials: 'include',
                    cache: 'no-store'
                }
            )

            if (response.status === 401) {
                throw new Error('Session expirée. Veuillez vous reconnecter.')
            }

            if (response.status === 404) {
                throw new Error('Ce message est introuvable.')
            }

            if (!response.ok) {
                throw new Error('Impossible de lire ce message.')
            }

            const data: MailDetail = await response.json()
            setSelectedMail(data)

        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Impossible de lire ce message.'
            )
        } finally {
            setLoadingDetail(false)
        }
    }

    // ==========================================
    // SÉLECTION D'UN MESSAGE
    // ==========================================

    const toggleSelection = (uid: number) => {
        setSelectedUids(previous =>
            previous.includes(uid)
                ? previous.filter(id => id !== uid)
                : [...previous, uid]
        )

        setActionMessage('')
    }

    // ==========================================
    // SÉLECTIONNER / DÉSÉLECTIONNER TOUT
    // ==========================================

    const filteredMails = mails.filter(mail =>
        `${mail.sender} ${mail.senderEmail} ${mail.subject} ${mail.preview}`
            .toLowerCase()
            .includes(search.toLowerCase())
    )

    // Prépare la réponse au message ouvert
    const handleReply = (mail: MailDetail) => {
        const subject = /^re\s*:/i.test(mail.subject ?? '')
            ? mail.subject
            : `Re: ${mail.subject ?? ''}`

        const quoted = (mail.body ?? '')
            .split('\n')
            .map(line => `> ${line}`)
            .join('\n')

        onReply({
            recipient: mail.senderEmail,
            subject,
            content: `\n\nLe ${formatDate(mail.date)}, ${mail.sender} a écrit :\n${quoted}`
        })
    }
    const allSelected =
        filteredMails.length > 0 &&
        filteredMails.every(mail => selectedUids.includes(mail.uid))

    const toggleSelectAll = () => {
        if (allSelected) {
            const visibleUids = filteredMails.map(mail => mail.uid)

            setSelectedUids(previous =>
                previous.filter(uid => !visibleUids.includes(uid))
            )
        } else {
            setSelectedUids(previous => [
                ...new Set([
                    ...previous,
                    ...filteredMails.map(mail => mail.uid)
                ])
            ])
        }

        setActionMessage('')
    }
    const confirmDelete = () => {
        if (selectedUids.length === 0 || deleting) return

        setShowDeleteModal(true)
    }
    // ==========================================
    // SUPPRIMER LES MESSAGES VIA IMAP
    // ==========================================

    const deleteSelectedMessages = async () => {
        if (selectedUids.length === 0 || deleting) return

        setDeleting(true)
        setShowDeleteModal(false)
        setActionMessage('')

        try {
            const response = await fetch(`${API_URL}/mail/delete`, {
                method: 'POST',
                credentials: 'include',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    uids: selectedUids
                })
            })

            const data = await response.json()

            if (response.status === 401) {
                throw new Error('Session expirée. Veuillez vous reconnecter.')
            }

            if (!response.ok) {
                throw new Error(
                    data.error || 'Impossible de supprimer les messages.'
                )
            }

            const deletedCount = data.deletedCount ?? 0

            setSelectedUids([])
            setActionMessage(
                `${deletedCount} message(s) supprimé(s) avec succès.`
            )

            await loadInbox()

        } catch (err) {
            setActionMessage(
                err instanceof Error
                    ? err.message
                    : 'Une erreur est survenue pendant la suppression.'
            )
        } finally {
            setDeleting(false)
        }
    }

    // ==========================================
    // AFFICHAGE DU MESSAGE
    // =========================================
    if (selectedMail) {
        return (
            <div className="flex h-full min-h-0 flex-col bg-white dark:bg-slate-900">

                <div className="flex items-center gap-4 border-b border-slate-100 dark:border-slate-800 px-6 py-5">

                    <button
                        onClick={() => setSelectedMail(null)}
                        className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                        title="Retour à la boîte de réception"
                    >
                        <ArrowLeft size={19} />
                    </button>

                    <div className="min-w-0 flex-1">
                        <h2 className="truncate text-lg font-semibold text-slate-800 dark:text-slate-100">
                            {selectedMail.subject}
                        </h2>

                        <p className="mt-1 text-sm text-slate-400">
                            {formatDate(selectedMail.date)}
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={() => handleReply(selectedMail)}
                        className="flex shrink-0 items-center gap-2 rounded-lg bg-gradient-to-br from-[#4B34C8] to-[#1F7AE0] px-4 py-2 text-sm font-medium text-white transition hover:brightness-110"
                    >
                        <Reply size={17} />
                        Répondre
                    </button>

                </div>

                <div className="border-b border-slate-100 dark:border-slate-800 px-6 py-5">

                    <div className="flex items-center gap-3">

                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F0EDFF] text-[#4B34C8]">
                            <MailOpen size={19} />
                        </div>

                        <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
                                {selectedMail.sender}
                            </p>

                            <p className="text-xs text-slate-400">
                                Expéditeur
                            </p>
                        </div>

                    </div>

                </div>

                <div className="flex-1 overflow-y-auto px-6 py-6">

                    <div className="whitespace-pre-wrap break-words text-sm leading-7 text-slate-700 dark:text-slate-300">
                        {selectedMail.body || 'Ce message ne contient pas de texte.'}
                    </div>

                </div>

            </div>
        )
    }

    // ==========================================
    // AFFICHAGE DE LA BOÎTE DE RÉCEPTION
    // ==========================================

    return (
        <div className="flex h-full min-h-0 flex-col bg-white dark:bg-slate-900">

            {/* EN-TÊTE */}

            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 px-6 py-5">

                <div>
                    <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100">
                        Boîte de réception
                    </h2>

                    <p className="mt-1 text-sm text-slate-400 dark:text-slate-500">
                        {mails.length} messages
                        {' · '}
                        {mails.filter(mail => mail.unread).length} non lus
                    </p>
                </div>

                <div className="flex items-center gap-2">

                    {/* SUPPRESSION */}

                    <button
                        onClick={confirmDelete}
                        disabled={selectedUids.length === 0 || deleting}
                        title="Supprimer les messages sélectionnés"
                        className="flex h-10 items-center gap-2 rounded-lg px-3 text-sm text-red-500 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40 dark:hover:bg-red-500/10"
                    >
                        <Trash2 size={17} />

                        <span>
                            {deleting
                                ? 'Suppression...'
                                : `Supprimer${selectedUids.length > 0
                                    ? ` (${selectedUids.length})`
                                    : ''}`}
                        </span>
                    </button>

                    {/* ACTUALISER */}

                    <button
                        onClick={loadInbox}
                        disabled={loading || deleting}
                        title="Actualiser"
                        aria-label="Actualiser"
                        className="flex h-10 items-center gap-2 rounded-lg px-3 text-sm text-slate-500 transition hover:text-[#4B34C8] disabled:opacity-50"
                    >
                        <RefreshCw
                            size={17}
                            className={loading ? 'animate-spin' : ''}
                        />
                    </button>

                </div>

            </div>

            {/* RECHERCHE */}

            <div className="border-b border-slate-100 dark:border-slate-800 px-6 py-3">

                <div className="flex items-center gap-3 rounded-lg bg-slate-50 px-4 py-2.5 dark:bg-slate-800">

                    <Search size={17} className="text-slate-400" />

                    <input
                        type="text"
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        placeholder="Rechercher un message..."
                        className="w-full bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400 dark:text-slate-200"
                    />

                </div>

            </div>

            {/* MESSAGE DE RÉSULTAT */}

            {actionMessage && (
                <div className="border-b border-slate-100 px-6 py-3 text-sm text-slate-600 dark:border-slate-800 dark:text-slate-300">
                    {actionMessage}
                </div>
            )}

            {/* LISTE DES MESSAGES */}

            <div className="flex-1 overflow-y-auto">

                {loading && mails.length === 0 ? (

                    <div className="flex h-full items-center justify-center text-sm text-slate-400">
                        Chargement des messages...
                    </div>

                ) : error ? (

                    <div className="flex h-full flex-col items-center justify-center gap-4 px-6 text-center">

                        <p className="text-sm text-red-500">
                            {error}
                        </p>

                        <button
                            onClick={loadInbox}
                            className="rounded-lg bg-[#4B34C8] px-4 py-2 text-sm text-white hover:bg-[#3C28A8]"
                        >
                            Réessayer
                        </button>

                    </div>

                ) : filteredMails.length === 0 ? (

                    <div className="flex h-full items-center justify-center text-sm text-slate-400">
                        {search
                            ? 'Aucun message trouvé.'
                            : 'Votre boîte de réception est vide.'}
                    </div>

                ) : (

                    <>

                        {/* SÉLECTIONNER TOUT */}

                        <div className="flex items-center gap-3 border-b border-slate-100 px-6 py-3 dark:border-slate-800">

                            <input
                                type="checkbox"
                                checked={allSelected}
                                onChange={toggleSelectAll}
                                aria-label="Sélectionner tous les messages"
                                className="h-4 w-4 cursor-pointer accent-[#4B34C8]"
                            />

                            <span className="text-xs text-slate-500 dark:text-slate-400">
                                {allSelected
                                    ? 'Tout désélectionner'
                                    : 'Tout sélectionner'}
                            </span>

                        </div>

                        {/* MESSAGES */}

                        {filteredMails.map(mail => (

                            <div
                                key={mail.uid}
                                className={`flex items-center gap-4 border-b border-slate-100 px-6 py-4 transition dark:border-slate-800 ${selectedUids.includes(mail.uid)
                                        ? 'bg-[#F0EDFF] dark:bg-[#4B34C8]/20'
                                        : mail.unread
                                            ? 'bg-[#F7F5FF] dark:bg-[#4B34C8]/10'
                                            : 'bg-white dark:bg-slate-900'
                                    }`}
                            >

                                {/* CASE À COCHER */}

                                <input
                                    type="checkbox"
                                    checked={selectedUids.includes(mail.uid)}
                                    onChange={() => toggleSelection(mail.uid)}
                                    aria-label={`Sélectionner ${mail.subject}`}
                                    className="h-4 w-4 shrink-0 cursor-pointer accent-[#4B34C8]"
                                />

                                {/* CONTENU DU MESSAGE */}

                                <button
                                    type="button"
                                    onClick={() => openMessage(mail.uid)}
                                    className="min-w-0 flex-1 text-left"
                                >

                                    <div className="flex items-center justify-between gap-4">

                                        <div className="flex min-w-0 items-center gap-2">
                                            <p className={`truncate text-sm ${mail.unread
                                                    ? 'font-bold text-slate-800 dark:text-slate-100'
                                                    : 'font-medium text-slate-600 dark:text-slate-300'
                                                }`}>
                                                {mail.sender || mail.senderEmail}
                                            </p>

                                            {mail.senderEmail && (
                                                <span className="flex shrink-0 items-center gap-1 text-[11px]">
                                                    <span className={`h-2 w-2 rounded-full ${senderStatuses[mail.senderEmail.trim().toLowerCase()] === true
                                                            ? 'bg-emerald-500'
                                                            : senderStatuses[mail.senderEmail.trim().toLowerCase()] === false
                                                                ? 'bg-slate-400'
                                                                : 'bg-slate-300 animate-pulse'
                                                        }`} />

                                                    <span className={
                                                        senderStatuses[mail.senderEmail.trim().toLowerCase()] === true
                                                            ? 'text-emerald-600 dark:text-emerald-400'
                                                            : 'text-slate-400 dark:text-slate-500'
                                                    }>
                                                        {senderStatuses[mail.senderEmail.trim().toLowerCase()] === true
                                                            ? 'En ligne'
                                                            : senderStatuses[mail.senderEmail.trim().toLowerCase()] === false
                                                                ? 'Hors ligne'
                                                                : 'Vérification...'}
                                                    </span>
                                                </span>
                                            )}
                                        </div>

                                        <span className="shrink-0 text-xs text-slate-400 dark:text-slate-500">
                                            {formatDate(mail.date)}
                                        </span>

                                    </div>

                                    <p className={`mt-1 truncate text-sm ${mail.unread
                                            ? 'font-semibold text-slate-700 dark:text-slate-200'
                                            : 'text-slate-600 dark:text-slate-300'
                                        }`}>
                                        {mail.subject}
                                    </p>

                                    <p className="mt-1 truncate text-sm text-slate-400 dark:text-slate-500">
                                        {mail.preview}
                                    </p>

                                </button>

                                {/* INDICATEUR NON LU */}

                                {mail.unread && (
                                    <span className="h-2 w-2 shrink-0 rounded-full bg-gradient-to-br from-[#4B34C8] to-[#1F7AE0]" />
                                )}

                            </div>

                        ))}

                    </>

                )}

            </div>

            {/* CHARGEMENT DU DÉTAIL */}

            {loadingDetail && (
                <div className="border-t border-slate-100 px-6 py-3 text-center text-sm text-slate-400">
                    Ouverture du message...
                </div>
            )}
            {/* FENÊTRE DE CONFIRMATION */}

            {showDeleteModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 px-4 backdrop-blur-sm">

                    <div className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">

                        {/* CONTENU */}

                        <div className="px-7 pb-6 pt-8 text-center">

                            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 text-red-500 dark:bg-red-500/10">
                                <Trash2 size={28} />
                            </div>

                            <h3 className="mt-5 text-xl font-bold text-slate-800 dark:text-white">
                                Supprimer les messages ?
                            </h3>

                            <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-slate-500 dark:text-slate-400">
                                Vous êtes sur le point de supprimer{' '}
                                <span className="font-semibold text-slate-800 dark:text-slate-200">
                                    {selectedUids.length} message(s)
                                </span>
                                . Cette action est définitive et les messages ne pourront pas être récupérés.
                            </p>

                        </div>

                        {/* ACTIONS */}

                        <div className="flex gap-3 border-t border-slate-100 bg-slate-50/70 px-7 py-5 dark:border-slate-800 dark:bg-slate-800/40">

                            <button
                                type="button"
                                onClick={() => setShowDeleteModal(false)}
                                className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                            >
                                Annuler
                            </button>

                            <button
                                type="button"
                                onClick={deleteSelectedMessages}
                                disabled={deleting}
                                className="flex-1 rounded-xl bg-red-500 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-red-600 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {deleting ? 'Suppression...' : 'Oui, supprimer'}
                            </button>

                        </div>

                    </div>

                </div>
            )}

        </div>
    )
}

export default Inbox
