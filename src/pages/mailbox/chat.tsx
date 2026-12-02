
import { Send, Video } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { Contact } from '../../data/contacts'

export type ChatMessage = {
    id: number
    mine: boolean
    text: string
    time: string
}

type ChatProps = {
    contact: Contact
    messages: ChatMessage[]
    onSend: (text: string) => void
    onBackToMail: () => void
    onVideoCall: (email: string) => void
    sending?: boolean
}

function Chat({
    contact,
    messages,
    onSend,
    onBackToMail,
    onVideoCall,
    sending = false
}: ChatProps) {
    const [text, setText] = useState('')
    const endRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        endRef.current?.scrollIntoView({ behavior: 'smooth' })
    }, [messages.length])

    const submit = (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault()

        const value = text.trim()

        if (!value || sending) return

        onSend(value)
        setText('')
    }

    return (
        <div className="flex min-h-0 flex-1 flex-col">

            {/* EN-TÊTE DU CONTACT */}
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 px-6 py-3">

                <div className="flex items-center gap-3">

                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#E9E5FB] dark:bg-[#4B34C8]/25 font-semibold text-[#4B34C8] dark:text-[#A99BFF]">
                        {contact.name.charAt(0).toUpperCase()}
                    </div>

                    <div>
                        <p className="text-sm font-semibold text-slate-700 dark:text-slate-100">
                            {contact.name}
                        </p>

                        <p className={`flex items-center gap-1.5 text-xs ${
                            contact.online
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-slate-400 dark:text-slate-500'
                        }`}>
                            <span className={`h-2 w-2 rounded-full ${
                                contact.online
                                    ? 'bg-emerald-500'
                                    : 'bg-slate-400 dark:bg-slate-600'
                            }`} />

                            {contact.online ? 'En ligne' : 'Hors ligne'}
                        </p>
                    </div>

                </div>

                <div className="flex items-center gap-2">

                    <button
                        type="button"
                        title="Appel vidéo"
                        onClick={() => onVideoCall(contact.email)}
                        className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition hover:bg-violet-50 hover:text-[#4B34C8] dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-[#A99BFF]"
                    >
                        <Video size={19} />
                    </button>

                    <button
                        type="button"
                        onClick={onBackToMail}
                        className="rounded-lg px-3 py-1.5 text-xs text-slate-500 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                        Retour à la boîte
                    </button>

                </div>
            </div>

            {/* HISTORIQUE DES MESSAGES */}
            <div className="flex flex-1 flex-col gap-2 overflow-y-auto px-6 py-4">

                {messages.length === 0 ? (
                    <p className="m-auto text-sm text-slate-400 dark:text-slate-500">
                        Démarrez la discussion avec {contact.name}.
                    </p>
                ) : (
                    messages.map(message => (
                        <div
                            key={message.id}
                            className={`max-w-[75%] rounded-2xl px-4 py-2 text-sm ${
                                message.mine
                                    ? 'self-end rounded-br-sm bg-gradient-to-br from-[#4B34C8] to-[#1F7AE0] text-white'
                                    : 'self-start rounded-bl-sm bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-100'
                            }`}
                        >
                            <p className="whitespace-pre-wrap break-words">
                                {message.text}
                            </p>

                            <p className={`mt-1 text-[10px] ${
                                message.mine
                                    ? 'text-white/70'
                                    : 'text-slate-400 dark:text-slate-500'
                            }`}>
                                {message.time}
                            </p>
                        </div>
                    ))
                )}

                <div ref={endRef} />
            </div>

            {/* ZONE DE SAISIE */}
            <form
                onSubmit={submit}
                className="flex items-center gap-3 border-t border-slate-100 dark:border-slate-800 px-6 py-4"
            >
                <input
                    value={text}
                    onChange={event => setText(event.target.value)}
                    placeholder="Écrire un message…"
                    disabled={sending}
                    className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-4 py-2.5 text-sm text-slate-700 dark:text-slate-100 outline-none placeholder:text-slate-400 focus:border-[#4B34C8] disabled:opacity-50"
                />

                <button
                    type="submit"
                    title="Envoyer"
                    aria-label="Envoyer"
                    disabled={!text.trim() || sending}
                    className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#4B34C8] to-[#1F7AE0] text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    <Send size={17} />
                </button>
            </form>

        </div>
    )
}

export default Chat
