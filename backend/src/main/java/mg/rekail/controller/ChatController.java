
package mg.rekail.controller;

import jakarta.json.Json;
import jakarta.json.JsonArrayBuilder;
import jakarta.json.JsonObject;
import jakarta.json.JsonObjectBuilder;
import jakarta.json.JsonValue;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;

import jakarta.ws.rs.*;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

import mg.rekail.repository.ChatRepository;
import mg.rekail.repository.ChatRepository.ChatMessageData;
import mg.rekail.repository.ChatRepository.ConversationData;

import mg.rekail.webSocket.Signal;

import java.sql.SQLException;
import java.sql.Timestamp;
import java.util.List;
import java.util.OptionalLong;

@Path("/chat")
@Produces(MediaType.APPLICATION_JSON)
public class ChatController {

    @Context
    private HttpServletRequest httpRequest;

    private final ChatRepository chatRepository =
            new ChatRepository();

    // ==========================================
    // RÉCUPÉRER L'UTILISATEUR DE LA SESSION
    // ==========================================

    private Long getAuthenticatedUserId() {

        HttpSession session = httpRequest.getSession(false);

        if (session == null) {
            return null;
        }

        Object userId = session.getAttribute("userId");

        if (!(userId instanceof Number)) {
            return null;
        }

        return ((Number) userId).longValue();
    }

    // ==========================================
    // ENVOYER UN MESSAGE
    // POST /api/chat/send
    // ==========================================

    @POST
    @Path("/send")
    @Consumes(MediaType.APPLICATION_JSON)
    public Response sendMessage(JsonObject request) {

        Long senderId = getAuthenticatedUserId();

        if (senderId == null) {
            return error(
                    Response.Status.UNAUTHORIZED,
                    "Vous devez être connecté."
            );
        }

        if (request == null) {
            return error(
                    Response.Status.BAD_REQUEST,
                    "Requête invalide."
            );
        }

        String recipientEmail =
                request.getString("to", "").trim();

        String content =
                request.getString("content", "").trim();

        if (recipientEmail.isBlank() || content.isBlank()) {
            return error(
                    Response.Status.BAD_REQUEST,
                    "Le destinataire et le message sont obligatoires."
            );
        }

        if (content.length() > 5000) {
            return error(
                    Response.Status.BAD_REQUEST,
                    "Le message ne doit pas dépasser 5000 caractères."
            );
        }

        try {

            // 1. Vérifier le destinataire

            OptionalLong recipient =
                    chatRepository.findActiveUserIdByEmail(
                            recipientEmail
                    );

            if (recipient.isEmpty()) {
                return error(
                        Response.Status.NOT_FOUND,
                        "Destinataire introuvable ou compte inactif."
                );
            }

            long recipientId = recipient.getAsLong();

            // 2. Empêcher l'envoi à soi-même

            if (senderId == recipientId) {
                return error(
                        Response.Status.BAD_REQUEST,
                        "Vous ne pouvez pas vous envoyer un message."
                );
            }
            System.out.println("CHAT DEBUG - senderId : " + senderId);
            System.out.println("CHAT DEBUG - recipientId : " + recipientId);
            System.out.println("CHAT DEBUG - recipientEmail : " + recipientEmail);

            // 3. Trouver ou créer la conversation

            long conversationId =
                    chatRepository.findOrCreateConversation(
                            senderId,
                            recipientId
                    );

            // 4. Enregistrer le message dans MariaDB

            long messageId =
                    chatRepository.saveMessage(
                            conversationId,
                            senderId,
                            content
                    );

            // ==========================================
            // NOTIFICATION WEBSOCKET
            // ==========================================

            HttpSession session =
                    httpRequest.getSession(false);

            String senderEmail =
                    (String) session.getAttribute("userEmail");

            String messageJson = Json.createObjectBuilder()
                    .add("type", "chat_message")
                    .add("id", messageId)
                    .add("conversationId", conversationId)
                    .add("from", senderEmail)
                    .add("content", content)
                    .add(
                            "sentAt",
                            java.time.LocalDateTime.now().toString()
                    )
                    .build()
                    .toString();

            Signal.notifyChatMessage(
                    recipientEmail,
                    messageJson
            );

            // 5. Répondre au frontend

            JsonObject response = Json.createObjectBuilder()
                    .add("success", true)
                    .add("message", "Message enregistré.")
                    .add("conversationId", conversationId)
                    .add("messageId", messageId)
                    .add("senderId", senderId)
                    .add("recipientId", recipientId)
                    .add("content", content)
                    .build();

            return Response.status(Response.Status.CREATED)
                    .entity(response)
                    .build();

        } catch (SQLException e) {

            e.printStackTrace();

            return error(
                    Response.Status.INTERNAL_SERVER_ERROR,
                    "Erreur lors de l'enregistrement du message."
            );
        }
    }

    // ==========================================
    // RÉCUPÉRER LA LISTE DES CONVERSATIONS
    // GET /api/chat/conversations
    // ==========================================

    @GET
    @Path("/conversations")
    public Response getConversations() {

        Long userId = getAuthenticatedUserId();

        if (userId == null) {
            return error(
                    Response.Status.UNAUTHORIZED,
                    "Vous devez être connecté."
            );
        }

        try {

            List<ConversationData> conversations =
                    chatRepository.getConversations(userId);

            JsonArrayBuilder conversationArray =
                    Json.createArrayBuilder();

            for (ConversationData conversation : conversations) {

                JsonObjectBuilder item =
                        Json.createObjectBuilder()
                                .add(
                                        "conversationId",
                                        conversation.conversationId()
                                )
                                .add(
                                        "recipientId",
                                        conversation.recipientId()
                                )
                                .add(
                                        "recipientEmail",
                                        conversation.recipientEmail()
                                )
                                .add(
                        "online",
                        Signal.isOnline(conversation.recipientEmail())
                );

                if (conversation.lastMessage() != null) {
                    item.add(
                            "lastMessage",
                            conversation.lastMessage()
                    );
                } else {
                    item.add(
                            "lastMessage",
                            JsonValue.NULL
                    );
                }

                item.add(
                        "lastMessageAt",
                        timestampValue(conversation.lastMessageAt())
                );

                conversationArray.add(item);
            }

            JsonObject response = Json.createObjectBuilder()
                    .add("success", true)
                    .add("conversations", conversationArray)
                    .build();

            return Response.ok(response).build();

        } catch (SQLException e) {

            e.printStackTrace();

            return error(
                    Response.Status.INTERNAL_SERVER_ERROR,
                    "Impossible de récupérer les conversations."
            );
        }
    }

    // ==========================================
    // OUVRIR UNE CONVERSATION
    // GET /api/chat/conversation/{email}
    // ==========================================

    @GET
    @Path("/conversation/{email}")
    public Response getConversation(
            @PathParam("email") String email
    ) {

        Long userId = getAuthenticatedUserId();

        if (userId == null) {
            return error(
                    Response.Status.UNAUTHORIZED,
                    "Vous devez être connecté."
            );
        }

        if (email == null || email.isBlank()) {
            return error(
                    Response.Status.BAD_REQUEST,
                    "Adresse email invalide."
            );
        }

        try {

            // 1. Vérifier le destinataire

            OptionalLong recipient =
                    chatRepository.findActiveUserIdByEmail(email);

            if (recipient.isEmpty()) {
                return error(
                        Response.Status.NOT_FOUND,
                        "Utilisateur introuvable ou compte inactif."
                );
            }

            long recipientId = recipient.getAsLong();

            if (userId == recipientId) {
                return error(
                        Response.Status.BAD_REQUEST,
                        "Conversation avec soi-même impossible."
                );
            }

            // 2. Trouver ou créer la conversation

            long conversationId =
                    chatRepository.findOrCreateConversation(
                            userId,
                            recipientId
                    );

            // 3. Charger les messages

            List<ChatMessageData> messages =
                    chatRepository.getMessages(
                            conversationId,
                            userId
                    );

            JsonArrayBuilder messageArray =
                    Json.createArrayBuilder();

            for (ChatMessageData message : messages) {

                JsonObjectBuilder item =
                        Json.createObjectBuilder()
                                .add("id", message.id())
                                .add("senderId", message.senderId())
                                .add(
                                        "mine",
                                        message.senderId() == userId
                                )
                                .add("content", message.content())
                                .add(
                                        "sentAt",
                                        timestampValue(message.sentAt())
                                )
                                .add(
                                        "deliveredAt",
                                        timestampValue(message.deliveredAt())
                                )
                                .add(
                                        "readAt",
                                        timestampValue(message.readAt())
                                );

                messageArray.add(item);
            }

            JsonObject response = Json.createObjectBuilder()
                    .add("success", true)
                    .add("conversationId", conversationId)
                    .add("recipientId", recipientId)
                    .add("messages", messageArray)
                    .build();

            return Response.ok(response).build();

        } catch (SQLException e) {

            e.printStackTrace();

            return error(
                    Response.Status.INTERNAL_SERVER_ERROR,
                    "Impossible de récupérer la conversation."
            );
        }
    }

    // ==========================================
    // RÉCUPÉRER L'HISTORIQUE PAR ID
    // GET /api/chat/messages/{id}
    // ==========================================

    @GET
    @Path("/messages/{id}")
    public Response getMessages(
            @PathParam("id") long conversationId
    ) {

        Long userId = getAuthenticatedUserId();

        if (userId == null) {
            return error(
                    Response.Status.UNAUTHORIZED,
                    "Vous devez être connecté."
            );
        }

        if (conversationId <= 0) {
            return error(
                    Response.Status.BAD_REQUEST,
                    "Identifiant de conversation invalide."
            );
        }

        try {

            // Vérifier l'appartenance à la conversation

            boolean member =
                    chatRepository.isConversationMember(
                            conversationId,
                            userId
                    );

            if (!member) {
                return error(
                        Response.Status.FORBIDDEN,
                        "Accès à cette conversation refusé."
                );
            }

            List<ChatMessageData> messages =
                    chatRepository.getMessages(
                            conversationId,
                            userId
                    );

            JsonArrayBuilder messageArray =
                    Json.createArrayBuilder();

            for (ChatMessageData message : messages) {

                messageArray.add(
                        Json.createObjectBuilder()
                                .add("id", message.id())
                                .add("senderId", message.senderId())
                                .add(
                                        "mine",
                                        message.senderId() == userId
                                )
                                .add("content", message.content())
                                .add(
                                        "sentAt",
                                        timestampValue(message.sentAt())
                                )
                                .add(
                                        "deliveredAt",
                                        timestampValue(message.deliveredAt())
                                )
                                .add(
                                        "readAt",
                                        timestampValue(message.readAt())
                                )
                );
            }

            JsonObject response = Json.createObjectBuilder()
                    .add("success", true)
                    .add("conversationId", conversationId)
                    .add("messages", messageArray)
                    .build();

            return Response.ok(response).build();

        } catch (SQLException e) {

            e.printStackTrace();

            return error(
                    Response.Status.INTERNAL_SERVER_ERROR,
                    "Impossible de récupérer les messages."
            );
        }
    }

    // ==========================================
    // CONVERSION DES DATES
    // ==========================================

    private JsonValue timestampValue(Timestamp timestamp) {

        if (timestamp == null) {
            return JsonValue.NULL;
        }

        return Json.createValue(
                timestamp.toLocalDateTime().toString()
        );
    }

    // ==========================================
    // RÉPONSE D'ERREUR
    // ==========================================

    private Response error(
            Response.Status status,
            String message
    ) {

        JsonObject response = Json.createObjectBuilder()
                .add("success", false)
                .add("error", message)
                .build();

        return Response.status(status)
                .entity(response)
                .build();
    }
}