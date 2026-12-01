
package mg.rekail.controller;

import jakarta.json.Json;
import jakarta.json.JsonArray;
import jakarta.json.JsonObject;
import jakarta.json.JsonValue;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

import mg.rekail.dto.MailRequest;
import mg.rekail.service.SmtpService;
import mg.rekail.service.ImapService;

import java.util.ArrayList;
import java.util.List;

@Path("/mail")
@Produces(MediaType.APPLICATION_JSON)
public class MailController {

    @Context
    private HttpServletRequest httpRequest;

    @GET
    @Path("/status")
    public String status() {
        return "{\"message\":\"Mail API opérationnelle\"}";
    }

    // ==========================================
    // ENVOYER UN MESSAGE
    // ==========================================

    @POST
    @Path("/send")
    @Consumes(MediaType.APPLICATION_JSON)
    public Response send(MailRequest request) {

        HttpSession session = httpRequest.getSession(false);

        if (session == null) {
            return Response.status(Response.Status.UNAUTHORIZED)
                    .entity(Json.createObjectBuilder()
                            .add("error", "Vous devez être connecté.")
                            .build())
                    .build();
        }

        String userEmail = (String) session.getAttribute("userEmail");
        String password = (String) session.getAttribute("imapPassword");

        if (userEmail == null || userEmail.isBlank()
                || password == null || password.isBlank()) {

            return Response.status(Response.Status.UNAUTHORIZED)
                    .entity(Json.createObjectBuilder()
                            .add("error", "Session invalide. Reconnectez-vous.")
                            .build())
                    .build();
        }

        if (request == null
                || request.getRecipient() == null
                || request.getRecipient().isBlank()
                || request.getSubject() == null
                || request.getSubject().isBlank()
                || request.getContent() == null
                || request.getContent().isBlank()) {

            return Response.status(Response.Status.BAD_REQUEST)
                    .entity(Json.createObjectBuilder()
                            .add("error", "Tous les champs sont obligatoires.")
                            .build())
                    .build();
        }

         try {
            SmtpService smtpService = new SmtpService();

            // 1. Envoyer le message par SMTP
            smtpService.sendMessage(
                    userEmail,
                    password,
                    request.getRecipient(),
                    request.getSubject(),
                    request.getContent()
            );

            // 2. Enregistrer une copie dans IMAP Sent
            boolean savedToSent = true;

            try {
                ImapService imapService = new ImapService();

                imapService.saveSentMessage(
                        userEmail,
                        password,
                        request.getRecipient(),
                        request.getSubject(),
                        request.getContent()
                );

            } catch (Exception imapError) {
                savedToSent = false;
                imapError.printStackTrace();
            }

            // 3. Répondre au frontend
            String message = savedToSent
                    ? "Email envoyé et enregistré dans Messages envoyés."
                    : "Email envoyé, mais impossible de l'enregistrer dans Messages envoyés.";

            return Response.ok(
                    Json.createObjectBuilder()
                            .add("message", message)
                            .add("savedToSent", savedToSent)
                            .build()
            ).build();

        } catch (Exception e) {
            e.printStackTrace();

            return Response.status(Response.Status.BAD_GATEWAY)
                    .entity(Json.createObjectBuilder()
                            .add("error", "Échec de l'envoi du message.")
                            .build())
                    .build();
        }
    }

    // ==========================================
    // RÉCUPÉRER LA BOÎTE DE RÉCEPTION
    // ==========================================

    @GET
    @Path("/inbox")
    public Response inbox() {

        HttpSession session = httpRequest.getSession(false);

        if (session == null) {
            return Response.status(Response.Status.UNAUTHORIZED)
                    .entity(Json.createObjectBuilder()
                            .add("error", "Vous devez être connecté.")
                            .build())
                    .build();
        }

        String email = (String) session.getAttribute("userEmail");
        String password = (String) session.getAttribute("imapPassword");

        if (email == null || password == null) {
            return Response.status(Response.Status.UNAUTHORIZED)
                    .entity(Json.createObjectBuilder()
                            .add("error", "Session IMAP invalide. Reconnectez-vous.")
                            .build())
                    .build();
        }

        try {
            ImapService imapService = new ImapService();

            return Response.ok(
                    imapService.getInbox(email, password)
            ).build();

        } catch (Exception e) {
            e.printStackTrace();

            return Response.status(Response.Status.BAD_GATEWAY)
                    .entity(Json.createObjectBuilder()
                            .add("error", "Impossible de récupérer les messages.")
                            .build())
                    .build();
        }
    }
            // ==========================================
    // RÉCUPÉRER LES MESSAGES ENVOYÉS
    // ==========================================

    @GET
    @Path("/sent")
    public Response sent() {

        HttpSession session = httpRequest.getSession(false);

        if (session == null) {
            return Response.status(Response.Status.UNAUTHORIZED)
                    .entity(Json.createObjectBuilder()
                            .add("error", "Vous devez être connecté.")
                            .build())
                    .build();
        }

        String email = (String) session.getAttribute("userEmail");
        String password = (String) session.getAttribute("imapPassword");

        if (email == null || password == null) {
            return Response.status(Response.Status.UNAUTHORIZED)
                    .entity(Json.createObjectBuilder()
                            .add("error", "Session IMAP invalide. Reconnectez-vous.")
                            .build())
                    .build();
        }

        try {
            ImapService imapService = new ImapService();

            return Response.ok(
                    imapService.getSent(email, password)
            ).build();

        } catch (Exception e) {
            e.printStackTrace();

            return Response.status(Response.Status.BAD_GATEWAY)
                    .entity(Json.createObjectBuilder()
                            .add("error", "Impossible de récupérer les messages envoyés.")
                            .build())
                    .build();
        }
    }
    // ==========================================
    // LIRE UN MESSAGE
    // ==========================================

    @GET
    @Path("/inbox/{uid}")
    public Response readMessage(@PathParam("uid") long uid) {

        if (uid <= 0) {
            return Response.status(Response.Status.BAD_REQUEST)
                    .entity(Json.createObjectBuilder()
                            .add("error", "Identifiant de message invalide.")
                            .build())
                    .build();
        }

        HttpSession session = httpRequest.getSession(false);

        if (session == null) {
            return Response.status(Response.Status.UNAUTHORIZED)
                    .entity(Json.createObjectBuilder()
                            .add("error", "Vous devez être connecté.")
                            .build())
                    .build();
        }

        String email = (String) session.getAttribute("userEmail");
        String password = (String) session.getAttribute("imapPassword");

        if (email == null || password == null) {
            return Response.status(Response.Status.UNAUTHORIZED)
                    .entity(Json.createObjectBuilder()
                            .add("error", "Session IMAP invalide. Reconnectez-vous.")
                            .build())
                    .build();
        }

        try {
            ImapService imapService = new ImapService();

            JsonObject message =
                    imapService.getMessage(email, password, uid);

            if (message == null) {
                return Response.status(Response.Status.NOT_FOUND)
                        .entity(Json.createObjectBuilder()
                                .add("error", "Message introuvable.")
                                .build())
                        .build();
            }

            return Response.ok(message).build();

        } catch (Exception e) {
            e.printStackTrace();

            return Response.status(Response.Status.BAD_GATEWAY)
                    .entity(Json.createObjectBuilder()
                            .add("error", "Impossible de lire ce message.")
                            .build())
                    .build();
        }
    }

    // ==========================================
    // SUPPRIMER LES MESSAGES SÉLECTIONNÉS
    // ==========================================

    @POST
    @Path("/delete")
    @Consumes(MediaType.APPLICATION_JSON)
    public Response deleteMessages(JsonObject request) {

        // Vérifier la session
        HttpSession session = httpRequest.getSession(false);

        if (session == null) {
            return Response.status(Response.Status.UNAUTHORIZED)
                    .entity(Json.createObjectBuilder()
                            .add("error", "Vous devez être connecté.")
                            .build())
                    .build();
        }

        // Récupérer les identifiants IMAP de la session
        String email = (String) session.getAttribute("userEmail");
        String password = (String) session.getAttribute("imapPassword");

        if (email == null || password == null) {
            return Response.status(Response.Status.UNAUTHORIZED)
                    .entity(Json.createObjectBuilder()
                            .add("error", "Session IMAP invalide. Reconnectez-vous.")
                            .build())
                    .build();
        }

        // Vérifier les UID reçus
        if (request == null || !request.containsKey("uids")) {
            return Response.status(Response.Status.BAD_REQUEST)
                    .entity(Json.createObjectBuilder()
                            .add("error", "Liste des messages manquante.")
                            .build())
                    .build();
        }

        JsonArray uidsArray = request.getJsonArray("uids");

        if (uidsArray == null || uidsArray.isEmpty()) {
            return Response.status(Response.Status.BAD_REQUEST)
                    .entity(Json.createObjectBuilder()
                            .add("error", "Sélectionnez au moins un message.")
                            .build())
                    .build();
        }

        List<Long> uids = new ArrayList<>();

        try {
            for (JsonValue value : uidsArray) {

                if (value.getValueType() != JsonValue.ValueType.NUMBER) {
                    return Response.status(Response.Status.BAD_REQUEST)
                            .entity(Json.createObjectBuilder()
                                    .add("error", "Identifiant de message invalide.")
                                    .build())
                            .build();
                }

                long uid = ((jakarta.json.JsonNumber) value).longValueExact();

                if (uid <= 0) {
                    return Response.status(Response.Status.BAD_REQUEST)
                            .entity(Json.createObjectBuilder()
                                    .add("error", "Identifiant de message invalide.")
                                    .build())
                            .build();
                }

                uids.add(uid);
            }

        } catch (ArithmeticException e) {
            return Response.status(Response.Status.BAD_REQUEST)
                    .entity(Json.createObjectBuilder()
                            .add("error", "Identifiant de message invalide.")
                            .build())
                    .build();
        }

        // Effectuer la suppression sur le serveur IMAP
        try {
            ImapService imapService = new ImapService();

            int deletedCount = imapService.deleteMessages(
                    email,
                    password,
                    uids
            );

            return Response.ok(
                    Json.createObjectBuilder()
                            .add("message", "Suppression effectuée.")
                            .add("deletedCount", deletedCount)
                            .build()
            ).build();

        } catch (Exception e) {
            e.printStackTrace();

            return Response.status(Response.Status.BAD_GATEWAY)
                    .entity(Json.createObjectBuilder()
                            .add("error", "Impossible de supprimer les messages.")
                            .build())
                    .build();
        }
    }
}
