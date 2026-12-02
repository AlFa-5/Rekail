
package mg.rekail.webSocket;

import jakarta.servlet.http.HttpSession;
import jakarta.websocket.CloseReason;
import jakarta.websocket.OnClose;
import jakarta.websocket.OnError;
import jakarta.websocket.OnMessage;
import jakarta.websocket.OnOpen;
import jakarta.websocket.Session;
import jakarta.websocket.SendResult;
import jakarta.websocket.server.ServerEndpoint;

import jakarta.json.Json;
import jakarta.json.JsonObject;
import jakarta.json.JsonObjectBuilder;
import jakarta.json.JsonReader;

import java.io.StringReader;
import java.io.StringWriter;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

@ServerEndpoint(
        value = "/signal",
        configurator = WebSocketConfig.class
)
public class Signal {

    private static final Map<String, Session> USERS =
            new ConcurrentHashMap<>();

    private static final Set<String> ALLOWED_TYPES = Set.of(
            "offer",
            "answer",
            "ice",
            "hangup",
            "reject"
    );

    private String email;

    // ==========================================
    // VÉRIFICATION DE LA PRÉSENCE
    // ==========================================

    public static boolean isOnline(String email) {

        if (email == null || email.isBlank()) {
            return false;
        }

        String normalizedEmail = email.trim().toLowerCase();

        Session socket = USERS.get(normalizedEmail);

        if (socket == null) {
            return false;
        }

        if (!socket.isOpen()) {
            USERS.remove(normalizedEmail, socket);
            return false;
        }

        return true;
    }

    // ==========================================
    // TRANSMISSION D'UN MESSAGE DEPUIS LE BACKEND
    // ==========================================

    public static boolean sendToUser(
            String recipientEmail,
            JsonObject message
    ) {

        if (recipientEmail == null
                || recipientEmail.isBlank()
                || message == null) {

            return false;
        }

        String normalizedEmail =
                recipientEmail.trim().toLowerCase();

        Session recipient = USERS.get(normalizedEmail);

        if (recipient == null || !recipient.isOpen()) {

            if (recipient != null) {
                USERS.remove(normalizedEmail, recipient);
            }

            System.out.println(
                    "Destinataire hors ligne : " + normalizedEmail
            );

            return false;
        }

        recipient.getAsyncRemote().sendText(
                message.toString(),
                (SendResult result) -> {

                    if (result.isOK()) {

                        System.out.println(
                                "MESSAGE CHAT TRANSMIS À : "
                                        + normalizedEmail
                        );

                    } else {

                        System.err.println(
                                "ÉCHEC TRANSMISSION CHAT : "
                                        + result.getException()
                        );
                    }
                }
        );

        return true;
    }

    // ==========================================
    // CONNEXION UTILISATEUR
    // ==========================================

    @OnOpen
    public void onOpen(Session socket) {

        System.out.println("\n===== WEBSOCKET ON OPEN =====");

        Object sessionObject =
                socket.getUserProperties().get("httpSession");

        if (!(sessionObject instanceof HttpSession)) {
            System.err.println("REFUS : session HTTP absente");
            closeSocket(socket, "Session HTTP absente");
            return;
        }

        HttpSession httpSession = (HttpSession) sessionObject;

        Object authenticatedEmail =
                httpSession.getAttribute("userEmail");

        if (!(authenticatedEmail instanceof String)
                || ((String) authenticatedEmail).isBlank()) {

            System.err.println("REFUS : utilisateur non authentifié");
            closeSocket(socket, "Utilisateur non authentifie");
            return;
        }

        email = ((String) authenticatedEmail)
                .trim()
                .toLowerCase();

        socket.getUserProperties().put("userEmail", email);

        Session previous = USERS.put(email, socket);

        if (previous != null && previous.isOpen()
                && previous != socket) {

            try {
                previous.close();
            } catch (Exception e) {
                System.err.println(
                        "Erreur fermeture ancienne connexion : "
                                + e.getMessage()
                );
            }
        }

        if (previous != null && previous != socket) {
            System.out.println(
                    "Ancienne connexion remplacée pour : " + email
            );
        }

        System.out.println("UTILISATEUR CONNECTÉ : " + email);
        System.out.println("UTILISATEURS CONNECTÉS : " + USERS.keySet());

        System.out.println("=============================\n");
    }

    // ==========================================
    // RÉCEPTION DES MESSAGES WEBSOCKET
    // ==========================================

    @OnMessage
    public void onMessage(String message, Session socket) {

        try (JsonReader reader =
                     Json.createReader(new StringReader(message))) {

            JsonObject input = reader.readObject();

            String type = input.getString("type", "");

            // HEARTBEAT
            if ("ping".equals(type)) {

                send(
                        socket,
                        Json.createObjectBuilder()
                                .add("type", "pong")
                                .build()
                                .toString()
                );

                return;
            }

            // IDENTIFICATION DE L'EXPÉDITEUR
            Object authenticatedUser =
                    socket.getUserProperties().get("userEmail");

            if (!(authenticatedUser instanceof String)) {
                System.err.println("Expéditeur non authentifié.");
                return;
            }

            String sender = ((String) authenticatedUser)
                    .trim()
                    .toLowerCase();

            if (!sender.equals(email)) {
                System.err.println("Identité WebSocket incohérente.");
                return;
            }

            // VALIDATION DES ÉVÉNEMENTS VIDÉO
            if (!ALLOWED_TYPES.contains(type)) {
                System.err.println("Type de message invalide : " + type);
                return;
            }

            String to = input.getString("to", "")
                    .trim()
                    .toLowerCase();

            if (to.isBlank() || to.equals(sender)) {
                System.err.println("Destinataire invalide : " + to);
                return;
            }

            // CONSTRUCTION DU MESSAGE VIDÉO
            JsonObjectBuilder output = Json.createObjectBuilder()
                    .add("type", type)
                    .add("from", sender);

            if (input.containsKey("offer")) {
                output.add("offer", input.getJsonObject("offer"));
            }

            if (input.containsKey("answer")) {
                output.add("answer", input.getJsonObject("answer"));
            }

            if (input.containsKey("candidate")) {
                output.add(
                        "candidate",
                        input.get("candidate")
                );
            }

            StringWriter writer = new StringWriter();

            try (var jsonWriter = Json.createWriter(writer)) {
                jsonWriter.writeObject(output.build());
            }

            String outgoingMessage = writer.toString();

            // RECHERCHE DU DESTINATAIRE
            Session recipient = USERS.get(to);

            System.out.println("\n===== SIGNALISATION =====");
            System.out.println("Type : " + type);
            System.out.println("Expéditeur : " + sender);
            System.out.println("Destinataire : " + to);

            if (recipient == null || !recipient.isOpen()) {

                System.err.println(
                        "DESTINATAIRE NON CONNECTÉ : " + to
                );

                if ("offer".equals(type)) {
                    send(
                            socket,
                            Json.createObjectBuilder()
                                    .add("type", "unavailable")
                                    .add("from", to)
                                    .build()
                                    .toString()
                    );
                }

                return;
            }

            // TRANSMISSION VIDÉO
            System.out.println("Transmission en cours...");

            send(recipient, outgoingMessage);

            System.out.println("=========================\n");

        } catch (Exception e) {

            System.err.println(
                    "ERREUR SIGNALISATION : " + e.getMessage()
            );

            e.printStackTrace();
        }
    }
    // ==========================================
// NOTIFICATION D'UN NOUVEAU MESSAGE CHAT
// ==========================================

    public static void notifyChatMessage(
            String recipientEmail,
            String messageJson
    ) {

        if (recipientEmail == null || recipientEmail.isBlank()) {
            return;
        }

        String recipient = recipientEmail.trim().toLowerCase();

        Session socket = USERS.get(recipient);

        if (socket == null || !socket.isOpen()) {
            System.out.println(
                    "CHAT : destinataire hors ligne : " + recipient
            );
            return;
        }

        System.out.println(
                "CHAT : transmission du message à " + recipient
        );

        socket.getAsyncRemote().sendText(messageJson, result -> {

            if (result.isOK()) {
                System.out.println(
                        "CHAT : message transmis à " + recipient
                );
            } else {
                System.err.println(
                        "CHAT : échec de transmission : "
                                + result.getException()
                );
            }
        });
    }
    // ==========================================
    // FERMETURE CONNEXION
    // ==========================================

    @OnClose
    public void onClose(Session socket, CloseReason reason) {

        System.out.println("\n===== WEBSOCKET ON CLOSE =====");

        System.out.println("Utilisateur : " + email);
        System.out.println(
                "Code : " + reason.getCloseCode().getCode()
        );
        System.out.println("Raison : " + reason.getReasonPhrase());

        if (email != null) {
            USERS.remove(email, socket);
        }

        System.out.println(
                "Utilisateurs encore connectés : " + USERS.keySet()
        );

        System.out.println("==============================\n");
    }

    // ==========================================
    // ERREURS
    // ==========================================

    @OnError
    public void onError(Session socket, Throwable error) {

        System.err.println("ERREUR WEBSOCKET :");

        if (socket != null) {
            System.err.println("Session : " + socket.getId());
        }

        error.printStackTrace();
    }

    // ==========================================
    // ENVOI SÉCURISÉ
    // ==========================================

    private void send(Session socket, String message) {

        if (socket == null || !socket.isOpen()) {
            System.err.println("Envoi impossible : socket fermé.");
            return;
        }

        socket.getAsyncRemote().sendText(
                message,
                (SendResult result) -> {

                    if (result.isOK()) {

                        System.out.println(
                                "MESSAGE TRANSMIS À LA SESSION : "
                                        + socket.getId()
                        );

                    } else {

                        System.err.println(
                                "ÉCHEC TRANSMISSION WEBSOCKET : "
                                        + result.getException()
                        );
                    }
                }
        );
    }

    // ==========================================
    // FERMETURE CONTRÔLÉE
    // ==========================================

    private void closeSocket(Session socket, String reason) {

        try {
            socket.close(new CloseReason(
                    CloseReason.CloseCodes.VIOLATED_POLICY,
                    reason
            ));
        } catch (Exception e) {
            System.err.println(
                    "Erreur fermeture socket : " + e.getMessage()
            );
        }
    }
}
