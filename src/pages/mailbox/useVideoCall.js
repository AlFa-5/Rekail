
import { useCallback, useEffect, useRef, useState } from 'react'

const WS_URL = `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/signal`

const RTC_CONFIG = {
    iceServers: [
        {
            urls: 'stun:stun.l.google.com:19302'
        }
    ]
}

export function useVideoCall(myId) {
    const ws = useRef(null)
    const pc = useRef(null)
    const localStreamRef = useRef(null)
    const pendingIce = useRef([])
    const peerRef = useRef(null)
    const incomingOffer = useRef(null)
    const onChatMessageRef = useRef(null)

    const statusRef = useRef('idle')

    const [status, setStatusState] = useState('idle')
    const [peerId, setPeerId] = useState(null)
    const [localStream, setLocalStream] = useState(null)
    const [remoteStream, setRemoteStream] = useState(null)
    const [error, setError] = useState(null)

    // Gestion du statut
    const setStatus = useCallback((value) => {
        statusRef.current = value
        setStatusState(value)
    }, [])

    // Envoi des messages WebSocket
    const send = useCallback((data) => {
        const socket = ws.current

        if (!socket || socket.readyState !== WebSocket.OPEN) {
            console.error('WebSocket indisponible :', data.type)
            setError('Connexion au serveur vidéo indisponible.')
            return false
        }

        try {
            socket.send(JSON.stringify(data))
            return true
        } catch (err) {
            console.error('Erreur WebSocket :', err)
            setError('Impossible de communiquer avec le serveur vidéo.')
            return false
        }
    }, [])

    // Nettoyage WebRTC
    const cleanup = useCallback(() => {
        if (pc.current) {
            const peer = pc.current

            pc.current = null

            peer.ontrack = null
            peer.onicecandidate = null
            peer.onconnectionstatechange = null

            peer.close()
        }

        if (localStreamRef.current) {
            localStreamRef.current.getTracks().forEach(track => {
                track.stop()
            })

            localStreamRef.current = null
        }

        pendingIce.current = []
        incomingOffer.current = null
        peerRef.current = null

        setLocalStream(null)
        setRemoteStream(null)
        setPeerId(null)
        setStatus('idle')
    }, [setStatus])

    // Ajouter les candidats ICE en attente
    const flushIce = useCallback(async () => {
        const peer = pc.current

        if (!peer?.remoteDescription) return

        const candidates = [...pendingIce.current]
        pendingIce.current = []

        for (const candidate of candidates) {
            try {
                await peer.addIceCandidate(candidate)
            } catch (err) {
                console.error('Erreur ajout ICE :', err)
            }
        }
    }, [])

    // Création du PeerConnection
    const createPeer = useCallback(async (remoteId) => {
        if (!navigator.mediaDevices?.getUserMedia) {
            throw new Error(
                'HTTPS est nécessaire pour utiliser la caméra.'
            )
        }

        const stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: true
        })

        localStreamRef.current = stream
        setLocalStream(stream)

        const peer = new RTCPeerConnection(RTC_CONFIG)

        pc.current = peer

        stream.getTracks().forEach(track => {
            peer.addTrack(track, stream)
        })

        // Réception vidéo distante
        peer.ontrack = event => {
            if (event.streams[0]) {
                setRemoteStream(event.streams[0])
            }
        }

        // Transmission ICE
        peer.onicecandidate = event => {
            if (!event.candidate) return

            if (pc.current !== peer) return

            send({
                type: 'ice',
                to: remoteId,
                candidate: event.candidate
            })
        }

        // État de connexion
        peer.onconnectionstatechange = () => {
            if (pc.current !== peer) return

            console.log(
                'État WebRTC :',
                peer.connectionState
            )

            if (peer.connectionState === 'connected') {
                console.log('Appel vidéo connecté.')
            }

            if (peer.connectionState === 'failed') {
                setError('Connexion vidéo impossible.')
                cleanup()
            }

            if (peer.connectionState === 'disconnected') {
                console.warn('Connexion vidéo interrompue.')
            }
        }

        return peer
    }, [send, cleanup])

    // Connexion WebSocket
    useEffect(() => {
        if (!myId) {
            setError('Utilisateur non connecté.')
            return
        }

        console.log('Connexion WebSocket :', myId)

        const socket = new WebSocket(WS_URL)

        ws.current = socket

        let heartbeat = null

        // Connexion établie
        socket.onopen = () => {
            if (ws.current !== socket) return

            console.log('WebSocket connecté :', myId)

            heartbeat = setInterval(() => {
                if (
                    ws.current === socket &&
                    socket.readyState === WebSocket.OPEN
                ) {
                    socket.send(JSON.stringify({
                        type: 'ping'
                    }))
                }
            }, 25000)
        }

        // Réception des messages
        socket.onmessage = async event => {
            if (ws.current !== socket) return

            try {
                const msg = JSON.parse(event.data)

                console.log('Message reçu :', msg.type, msg.from || '')

                switch (msg.type) {

                    case 'pong':
                        console.log('Heartbeat confirmé.')
                        break
                    case 'chat_message':
                        console.log('Nouveau message Chat reçu :', msg)

                        if (typeof onChatMessageRef.current === 'function') {
                            onChatMessageRef.current(msg)
                        }

                        break

                    // Appel entrant
                    case 'offer':

                        if (!msg.from || !msg.offer) break

                        if (statusRef.current !== 'idle') {
                            send({
                                type: 'reject',
                                to: msg.from
                            })
                            break
                        }

                        peerRef.current = msg.from
                        incomingOffer.current = {
                            from: msg.from,
                            offer: msg.offer
                        }

                        setPeerId(msg.from)
                        setError(null)
                        setStatus('ringing')

                        console.log('Appel entrant de :', msg.from)

                        break

                    // Réponse à notre appel
                    case 'answer': {

                        if (
                            !pc.current ||
                            msg.from !== peerRef.current ||
                            !msg.answer
                        ) {
                            break
                        }

                        await pc.current.setRemoteDescription(
                            msg.answer
                        )

                        await flushIce()

                        setStatus('inCall')

                        console.log('Réponse vidéo reçue.')

                        break
                    }

                    // Candidats ICE
                    case 'ice':

                        if (
                            !msg.candidate ||
                            msg.from !== peerRef.current
                        ) {
                            break
                        }

                        if (pc.current?.remoteDescription) {
                            try {
                                await pc.current.addIceCandidate(
                                    msg.candidate
                                )
                            } catch (err) {
                                console.error('Erreur ICE :', err)
                            }
                        } else {
                            pendingIce.current.push(msg.candidate)
                        }

                        break

                    // Appel terminé
                    case 'hangup':

                        if (msg.from !== peerRef.current) break

                        console.log('Appel terminé par :', msg.from)

                        cleanup()
                        setError(null)

                        break

                    // Appel refusé
                    case 'reject':

                        if (msg.from !== peerRef.current) break

                        setError(`${msg.from} a refusé l'appel.`)

                        cleanup()

                        break

                    // Utilisateur indisponible
                    case 'unavailable':

                        if (
                            peerRef.current &&
                            msg.from !== peerRef.current
                        ) {
                            break
                        }

                        setError(`${msg.from} n'est pas connecté.`)

                        cleanup()

                        break

                    default:
                        console.warn('Message inconnu :', msg.type)
                }

            } catch (err) {
                console.error('Erreur signalisation :', err)
            }
        }

        // Erreur WebSocket
        socket.onerror = () => {
            if (ws.current !== socket) return

            console.error('Erreur WebSocket.')

            setError('Erreur de connexion au serveur vidéo.')
        }

        // Fermeture WebSocket
        socket.onclose = event => {
            console.log('WEBSOCKET FERMÉ :', {
                utilisateur: myId,
                code: event.code,
                reason: event.reason,
                wasClean: event.wasClean
            })

            if (ws.current !== socket) return

            clearInterval(heartbeat)
            heartbeat = null
            ws.current = null

            setError('Connexion au serveur vidéo interrompue.')

            cleanup()
        }

        // Nettoyage React
        return () => {
            console.log('Nettoyage WebSocket :', myId)

            clearInterval(heartbeat)

            if (
                socket.readyState === WebSocket.OPEN ||
                socket.readyState === WebSocket.CONNECTING
            ) {
                socket.close(1000, 'Nettoyage React')
            }

            if (ws.current === socket) {
                ws.current = null
            }

            cleanup()
        }

    }, [
        myId,
        send,
        cleanup,
        flushIce,
        setStatus
    ])

    // Démarrer un appel
    const call = useCallback(async (email) => {
        const remoteId = email?.trim().toLowerCase()

        if (!remoteId || statusRef.current !== 'idle') return

        if (remoteId === myId) {
            setError('Vous ne pouvez pas vous appeler vous-même.')
            return
        }

        const socket = ws.current

        if (!socket || socket.readyState !== WebSocket.OPEN) {
            setError('Le serveur vidéo est déconnecté. Rechargez la page.')
            return
        }

        setError(null)

        peerRef.current = remoteId
        setPeerId(remoteId)
        setStatus('calling')

        try {
            await createPeer(remoteId)

            if (
                ws.current !== socket ||
                socket.readyState !== WebSocket.OPEN ||
                !pc.current
            ) {
                throw new Error('Connexion vidéo ou WebSocket indisponible.')
            }

            const offer = await pc.current.createOffer()

            await pc.current.setLocalDescription(offer)

            const sent = send({
                type: 'offer',
                to: remoteId,
                offer: pc.current.localDescription
            })

            if (!sent) {
                throw new Error('Impossible d’envoyer l’offre vidéo.')
            }

            console.log('Offre vidéo envoyée à :', remoteId)

        } catch (err) {
            console.error('Erreur démarrage appel :', err)

            setError(
                err.message || 'Impossible de démarrer la vidéo.'
            )

            cleanup()
        }

    }, [myId, createPeer, send, cleanup, setStatus])

    // Accepter un appel entrant
    const accept = useCallback(async () => {
        const incoming = incomingOffer.current

        if (!incoming) return

        const { from, offer } = incoming

        try {
            const socket = ws.current

            if (!socket || socket.readyState !== WebSocket.OPEN) {
                throw new Error('Serveur vidéo déconnecté.')
            }

            await createPeer(from)

            if (!pc.current) {
                throw new Error('Connexion WebRTC indisponible.')
            }

            await pc.current.setRemoteDescription(offer)

            await flushIce()

            const answer = await pc.current.createAnswer()

            await pc.current.setLocalDescription(answer)

            if (
                ws.current !== socket ||
                socket.readyState !== WebSocket.OPEN
            ) {
                throw new Error('Connexion WebSocket perdue.')
            }

            const sent = send({
                type: 'answer',
                to: from,
                answer: pc.current.localDescription
            })

            if (!sent) {
                throw new Error('Impossible d’envoyer la réponse vidéo.')
            }

            incomingOffer.current = null

            setStatus('inCall')

            console.log('Appel accepté avec :', from)

        } catch (err) {
            console.error('Erreur acceptation appel :', err)

            setError(
                err.message || 'Impossible de répondre à cet appel.'
            )

            send({
                type: 'reject',
                to: from
            })

            cleanup()
        }

    }, [createPeer, flushIce, send, cleanup, setStatus])

    // Refuser un appel
    const reject = useCallback(() => {
        if (peerRef.current) {
            send({
                type: 'reject',
                to: peerRef.current
            })
        }

        cleanup()
    }, [send, cleanup])

    // Terminer un appel
    const hangup = useCallback(() => {
        if (peerRef.current) {
            send({
                type: 'hangup',
                to: peerRef.current
            })
        }

        cleanup()
    }, [send, cleanup])
    const setChatMessageHandler = useCallback((handler) => {
        onChatMessageRef.current = handler
    }, [])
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
        hangup,
        cleanup,
        setChatMessageHandler
    }
}
