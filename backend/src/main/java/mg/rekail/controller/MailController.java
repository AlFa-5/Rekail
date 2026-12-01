
package mg.rekail.controller;

import jakarta.json.Json;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

import mg.rekail.dto.MailRequest;
import mg.rekail.service.SmtpService;
import mg.rekail.service.ImapService;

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

            smtpService.sendMessage(
                    userEmail,
                    password,
                    request.getRecipient(),
                    request.getSubject(),
                    request.getContent()
            );

            return Response.ok(
                    Json.createObjectBuilder()
                            .add("message", "Email envoyé avec succès.")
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

            jakarta.json.JsonObject message =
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

}
