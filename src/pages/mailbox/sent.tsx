import { useEffect, useState } from 'react'
import { RefreshCw, Send } from 'lucide-react'

const API_URL = 'http://192.168.88.19:8080/rekail_back/api'

type SentMail = {
    uid: number
    sender: string
    senderEmail: string
    subject: string
    preview: string
    date: string
    unread: boolean
}

function Sent() {
    const [messages, setMessages] = useState<SentMail[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    const loadSent = async () => {
        setLoading(true)
        setError('')

        try {
            const response = await fetch(`${API_URL}/mail/sent`, {
                method: 'GET',
                credentials: 'include',
                cache: 'no-store'
            })

            if (!response.ok) {
                throw new Error('Impossible de récupérer les messages envoyés.')
            }

            const data = await response.json()
            setMessages(data)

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
        loadSent()
    }, [])

    return (
        <div className="flex h-full flex-col">

            <div className="flex items-center justify-between border-b border-slate-200 p-5 dark:border-slate-700">
                <div>
                    <h2 className="text-xl font-semibold">Messages envoyés</h2>
                    <p className="text-sm text-slate-500">
                        Les emails que tu as envoyés
                    </p>
                </div>

                <button
                    onClick={loadSent}
                    disabled={loading}
                    className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-[#4B34C8] hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                    <RefreshCw size={17} />
                    Actualiser
                </button>
            </div>

            <div className="flex-1 overflow-y-auto">

                {loading ? (
                    <div className="flex h-full items-center justify-center text-slate-400">
                        Chargement des messages...
                    </div>

                ) : error ? (
                    <div className="flex h-full flex-col items-center justify-center gap-3 text-red-500">
                        <p>{error}</p>
                        <button
                            onClick={loadSent}
                            className="rounded-lg bg-[#4B34C8] px-4 py-2 text-white"
                        >
                            Réessayer
                        </button>
                    </div>

                ) : messages.length === 0 ? (
                    <div className="flex h-full flex-col items-center justify-center gap-3 text-slate-400">
                        <Send size={35} />
                        <p>Aucun message envoyé.</p>
                    </div>

                ) : (
                    messages.map((mail) => (
                        <div
                            key={mail.uid}
                            className="border-b border-slate-100 px-5 py-4 transition hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800/60"
                        >
                            <div className="flex items-center justify-between gap-4">
                                <p className="font-medium text-slate-700 dark:text-slate-200">
                                    À : {mail.senderEmail || mail.sender}
                                </p>

                                <span className="shrink-0 text-xs text-slate-400">
                                    {mail.date
                                        ? new Date(mail.date).toLocaleString('fr-FR')
                                        : ''}
                                </span>
                            </div>

                            <p className="mt-1 font-semibold text-slate-800 dark:text-slate-100">
                                {mail.subject}
                            </p>

                            <p className="mt-1 truncate text-sm text-slate-500">
                                {mail.preview}
                            </p>
                        </div>
                    ))
                )}

            </div>
        </div>
    )
}

export default Sent
