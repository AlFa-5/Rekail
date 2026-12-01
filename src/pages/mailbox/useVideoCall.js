
import { useCallback, useEffect, useRef, useState } from 'react'

const WS_URL = `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/signal`

const RTC_CONFIG = {
    iceServers: []
}

export function useVideoCall(myId) {
    const ws = useRef(null)
    const pc = useRef(null)
    const localStreamRef = useRef(null)
    const pendingIce = useRef([])
    const peerRef = useRef(null)
    const incomingOffer = useRef(null)
    const statusRef = useRef('idle')

    const [status, setStatusState] = useState('idle')
    const [peerId, setPeerId] = useState(null)
    const [localStream, setLocalStream] = useState(null)
    const [remoteStream, setRemoteStream] = useState(null)
    const [error, setError] = useState(/** @type {string | null} */ (null))

    const setStatus = useCallback((value) => {
        statusRef.current = value
        setStatusState(value)
    }, [])

    const send = useCallback((data) => {
        if (ws.current?.readyState === WebSocket.OPEN) {
            ws.current.send(JSON.stringify(data))
        } else {
            setError('Serveur de signalisation déconnecté.')
        }
    }, [])

    const cleanup = useCallback(() => {
        localStreamRef.current?.getTracks().forEach(track => track.stop())
        localStreamRef.current = null

        if (pc.current) {
            pc.current.close()
            pc.current = null
        }

        pendingIce.current = []
        incomingOffer.current = null
        peerRef.current = null

        setLocalStream(null)
        setRemoteStream(null)
        setPeerId(null)
        setStatus('idle')
    }, [setStatus])

    const flushIce = useCallback(async () => {
        if (!pc.current?.remoteDescription) return

        for (const candidate of pendingIce.current) {
            try {
                await pc.current.addIceCandidate(candidate)
            } catch (error) {
                console.error('ICE:', error)
            }
        }

        pendingIce.current = []
    }, [])

    const createPeer = useCallback(async (remoteId) => {
        if (!navigator.mediaDevices?.getUserMedia) {
            throw new Error('HTTPS est nécessaire pour utiliser la caméra.')
        }

        const stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: true
        })

        localStreamRef.current = stream
        setLocalStream(stream)

        const peer = new RTCPeerConnection(RTC_CONFIG)

        stream.getTracks().forEach(track => {
            peer.addTrack(track, stream)
        })

        peer.ontrack = event => {
            if (event.streams[0]) {
                setRemoteStream(event.streams[0])
            }
        }

        peer.onicecandidate = event => {
            if (event.candidate) {
                send({
                    type: 'ice',
                    to: remoteId,
                    candidate: event.candidate
                })
            }
        }

        peer.onconnectionstatechange = () => {
            if (pc.current !== peer) return

            if (peer.connectionState === 'failed') {
                setError('Connexion vidéo impossible.')
                cleanup()
            }
        }

        pc.current = peer
    }, [send, cleanup])

    // Connexion WebSocket avec la session authentifiée
    useEffect(() => {
        if (!myId) {
            setError('Utilisateur non connecté.')
            return
        }

        const socket = new WebSocket(WS_URL)
        ws.current = socket

        socket.onopen = () => {
            console.log('WebSocket vidéo connecté pour', myId)
        }

        socket.onmessage = async event => {
            try {
                const msg = JSON.parse(event.data)

                switch (msg.type) {
                    case 'offer':
                        if (statusRef.current !== 'idle') {
                            send({ type: 'reject', to: msg.from })
                            break
                        }

                        incomingOffer.current = {
                            from: msg.from,
                            offer: msg.offer
                        }

                        peerRef.current = msg.from
                        setPeerId(msg.from)
                        setStatus('ringing')
                        break

                    case 'answer':
                        if (!pc.current) break

                        await pc.current.setRemoteDescription(msg.answer)
                        await flushIce()
                        setStatus('inCall')
                        break

                    case 'ice':
                        if (pc.current?.remoteDescription) {
                            await pc.current.addIceCandidate(msg.candidate)
                        } else {
                            pendingIce.current.push(msg.candidate)
                        }
                        break

                    case 'hangup':
                    case 'reject':
                        if (msg.type === 'reject') {
                            setError(`${msg.from} a refusé l'appel.`)
                        }
                        cleanup()
                        break

                    case 'unavailable':
                        setError(`${msg.from} n'est pas connecté.`)
                        cleanup()
                        break

                    default:
                        break
                }
            } catch (error) {
                console.error('Erreur signalisation:', error)
            }
        }

        socket.onerror = () => {
            setError('Erreur de connexion au serveur vidéo.')
        }

        socket.onclose = () => {
            console.log('WebSocket vidéo fermé')
        }

        return () => {
            socket.close()
            cleanup()
        }
    }, [myId, send, cleanup, flushIce, setStatus])

    // Appeler un utilisateur par son adresse e-mail
    const call = useCallback(async (email) => {
        const remoteId = email?.trim().toLowerCase()

        if (!remoteId || statusRef.current !== 'idle') return

        if (remoteId === myId) {
            setError('Vous ne pouvez pas vous appeler vous-même.')
            return
        }

        setError(null)
        peerRef.current = remoteId
        setPeerId(remoteId)
        setStatus('calling')

        try {
            await createPeer(remoteId)

            const offer = await pc.current.createOffer()

            await pc.current.setLocalDescription(offer)

            send({
                type: 'offer',
                to: remoteId,
                offer
            })
        } catch (error) {
            setError(error.message || 'Impossible de démarrer la vidéo.')
            cleanup()
        }
    }, [myId, createPeer, send, cleanup, setStatus])

    // Accepter un appel entrant
    const accept = useCallback(async () => {
        const incoming = incomingOffer.current

        if (!incoming) return

        const { from, offer } = incoming

        try {
            await createPeer(from)

            await pc.current.setRemoteDescription(offer)
            await flushIce()

            const answer = await pc.current.createAnswer()

            await pc.current.setLocalDescription(answer)

            send({
                type: 'answer',
                to: from,
                answer
            })

            setStatus('inCall')
        } catch (error) {
            setError(error.message || 'Impossible de répondre à cet appel.')
            send({ type: 'reject', to: from })
            cleanup()
        }
    }, [createPeer, flushIce, send, cleanup, setStatus])

    const reject = useCallback(() => {
        if (peerRef.current) {
            send({ type: 'reject', to: peerRef.current })
        }

        cleanup()
    }, [send, cleanup])

    const hangup = useCallback(() => {
        if (peerRef.current) {
            send({ type: 'hangup', to: peerRef.current })
        }

        cleanup()
    }, [send, cleanup])

    return {
        status,
        peerId,
        localStream,
        remoteStream,
        error,
        setError,
        call,
        accept,
        reject,
        hangup
    }
}
