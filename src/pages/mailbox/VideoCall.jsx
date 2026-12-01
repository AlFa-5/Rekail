import { useEffect, useRef, useState } from 'react'
import { Mic, MicOff, Video, VideoOff, PhoneOff, Phone } from 'lucide-react'

export default function VideoCall({ status, peerId, localStream, remoteStream, onAccept, onReject, onHangup }) {
    const localRef = useRef(null)
    const remoteRef = useRef(null)
    const [micOn, setMicOn] = useState(true)
    const [camOn, setCamOn] = useState(true)

    useEffect(() => {
        if (localRef.current) localRef.current.srcObject = localStream
    }, [localStream, status])

    useEffect(() => {
        if (remoteRef.current) remoteRef.current.srcObject = remoteStream
    }, [remoteStream, status])

    useEffect(() => {
        if (status === 'idle') { setMicOn(true); setCamOn(true) }
    }, [status])

    if (status === 'idle') return null

    const toggle = (kind, isOn, setOn) => {
        localStream?.getTracks().filter((t) => t.kind === kind).forEach((t) => (t.enabled = !isOn))
        setOn(!isOn)
    }

    const label =
        status === 'calling' ? `Appel de ${peerId}…` :
        status === 'ringing' ? `${peerId} vous appelle` :
        `En appel avec ${peerId}`

    return (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-5 bg-slate-950/90 p-6">
            <p className="text-lg font-semibold text-white">{label}</p>

            <div className="relative w-full max-w-3xl">
                <video
                    ref={remoteRef}
                    autoPlay
                    playsInline
                    className="aspect-video w-full rounded-2xl bg-slate-900 object-cover"
                />
                <video
                    ref={localRef}
                    autoPlay
                    playsInline
                    muted
                    className="absolute bottom-3 right-3 w-40 rounded-xl border border-white/30 bg-slate-800 object-cover"
                />
            </div>

            <div className="flex items-center gap-4">
                {status === 'ringing' ? (
                    <>
                        <button onClick={onAccept}
                            className="flex items-center gap-2 rounded-xl bg-green-600 px-5 py-3 font-semibold text-white transition hover:bg-green-500">
                            <Phone size={20} /> Répondre
                        </button>
                        <button onClick={onReject}
                            className="flex items-center gap-2 rounded-xl bg-red-600 px-5 py-3 font-semibold text-white transition hover:bg-red-500">
                            <PhoneOff size={20} /> Refuser
                        </button>
                    </>
                ) : (
                    <>
                        <button onClick={() => toggle('audio', micOn, setMicOn)}
                            className="rounded-full bg-white/10 p-3 text-white transition hover:bg-white/20">
                            {micOn ? <Mic size={22} /> : <MicOff size={22} />}
                        </button>
                        <button onClick={() => toggle('video', camOn, setCamOn)}
                            className="rounded-full bg-white/10 p-3 text-white transition hover:bg-white/20">
                            {camOn ? <Video size={22} /> : <VideoOff size={22} />}
                        </button>
                        <button onClick={onHangup}
                            className="flex items-center gap-2 rounded-xl bg-red-600 px-5 py-3 font-semibold text-white transition hover:bg-red-500">
                            <PhoneOff size={20} /> Raccrocher
                        </button>
                    </>
                )}
            </div>
        </div>
    )
}