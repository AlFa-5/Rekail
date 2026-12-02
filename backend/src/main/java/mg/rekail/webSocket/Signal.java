
package mg.rekail.webSocket;

import jakarta.servlet.http.HttpSession;
import jakarta.websocket.CloseReason;
import jakarta.websocket.OnClose;
import jakarta.websocket.OnError;
import jakarta.websocket.OnMessage;
import jakarta.websocket.OnOpen;
import jakarta.websocket.Session;
import jakarta.websocket.server.ServerEndpoint;

import jakarta.json.Json;
import jakarta.json.JsonObject;
import jakarta.json.JsonObjectBuilder;
import jakarta.json.JsonReader;
import jakarta.json.JsonValue;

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

    @OnOpen
    public void onOpen(Session socket) throws Exception {

        Object sessionObject =
                socket.getUserProperties().get("httpSession");

        if (!(sessionObject instanceof HttpSession)) {
            socket.close(new CloseReason(
                    CloseReason.CloseCodes.VIOLATED_POLICY,
                    "Session HTTP absente"
            ));
            return;
        }

        HttpSession httpSession = (HttpSession) sessionObject;

        Object authenticatedEmail =
                httpSession.getAttribute("userEmail");

        if (!(authenticatedEmail instanceof String)
                || ((String) authenticatedEmail).isBlank()) {

            socket.close(new CloseReason(
                    CloseReason.CloseCodes.VIOLATED_POLICY,
                    "Utilisateur non authentifie"
            ));
            return;
        }

        email = ((String) authenticatedEmail)
                .trim()
                .toLowerCase();

        socket.getUserProperties().put("userEmail", email);

        USERS.put(email, socket);

        System.out.println(
                "Utilisateur connecté au WebSocket : " + email
        );
    }

    @OnMessage
    public void onMessage(String message, Session socket) {

        try (JsonReader reader =
                     Json.createReader(new StringReader(message))) {

            JsonObject input = reader.readObject();

            String type = input.getString("type", "");
            String to = input.getString("to", "")
                    .trim()
                    .toLowerCase();

            if (!ALLOWED_TYPES.contains(type)
                    || to.isBlank()
                    || email == null) {
                return;
            }

            if (to.equals(email)) {
                return;
            }

            JsonObjectBuilder output = Json.createObjectBuilder()
                    .add("type", type)
                    .add("from", email);

            if (input.containsKey("offer")) {
                output.add("offer", input.getJsonObject("offer"));
            }

            if (input.containsKey("answer")) {
                output.add("answer", input.getJsonObject("answer"));
            }

            if (input.containsKey("candidate")) {
                JsonValue candidate = input.get("candidate");
                output.add("candidate", candidate);
            }

            StringWriter writer = new StringWriter();

            try (var jsonWriter = Json.createWriter(writer)) {
                jsonWriter.writeObject(output.build());
            }

            String outgoingMessage = writer.toString();

            Session recipient = USERS.get(to);

            if (recipient == null || !recipient.isOpen()) {

                if (type.equals("offer")) {
                    send(socket, Json.createObjectBuilder()
                            .add("type", "unavailable")
                            .add("from", to)
                            .build().toString());
                }

                return;
            }

            send(recipient, outgoingMessage);

        } catch (Exception e) {
            System.err.println(
                    "Erreur signalisation vidéo : " + e.getMessage()
            );
        }
    }

    @OnClose
    public void onClose(
            Session socket,
            CloseReason reason
    ) {

        if (email != null) {
            USERS.remove(email, socket);

            System.out.println(
                    "Utilisateur déconnecté : " + email
            );
        }
    }

    @OnError
    public void onError(Session socket, Throwable error) {

        System.err.println(
                "Erreur WebSocket : " + error.getMessage()
        );
    }

    // Vérifier si un utilisateur est connecté au WebSocket.
    public static boolean isOnline(String email) {

        if (email == null || email.isBlank()) {
            return false;
        }

        String normalizedEmail = email.trim().toLowerCase();

        Session socket = USERS.get(normalizedEmail);

        return socket != null && socket.isOpen();
    }

    private void send(Session socket, String message) {

        if (socket == null || !socket.isOpen()) {
            return;
        }

        socket.getAsyncRemote().sendText(message);
    }
}
