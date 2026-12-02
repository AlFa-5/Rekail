
package mg.rekail.controller;

import jakarta.json.Json;
import jakarta.json.JsonObject;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.DELETE;

import mg.rekail.dto.LoginRequest;
import mg.rekail.dto.RegistrationResult;
import mg.rekail.dto.UserResponse;
import mg.rekail.entity.VirtualUser;
import mg.rekail.security.AuthenticationService;
import mg.rekail.service.UserService;
import mg.rekail.exception.EmailAlreadyExistsException;
import mg.rekail.exception.DomainNotFoundException;
import mg.rekail.repository.UserRepository;

import jakarta.ws.rs.QueryParam;

import java.util.Optional;

@Path("/auth")
@Consumes(MediaType.APPLICATION_JSON)
@Produces(MediaType.APPLICATION_JSON)
public class AuthController {

    private final UserService userService = new UserService();

    private final AuthenticationService authenticationService =
            new AuthenticationService();

    private final UserRepository userRepository = new UserRepository();

    @POST
    @Path("/register")
    public Response register(JsonObject request) {

        try {
            String email = request.getString("email", "");
            String password = request.getString("password", "");

            RegistrationResult result =
                    userService.register(email, password);

            JsonObject response = Json.createObjectBuilder()
                    .add("success", true)
                    .add("message",
                            "Inscription réussie. Votre compte est immédiatement actif.")
                    .add("userId", result.getUserId())
                    .build();

            return Response.status(Response.Status.CREATED)
                    .entity(response)
                    .build();

        } catch (EmailAlreadyExistsException e) {

            return Response.status(Response.Status.CONFLICT)
                    .entity(error(
                            "EMAIL_ALREADY_EXISTS",
                            e.getMessage()
                    ))
                    .build();

        } catch (DomainNotFoundException e) {

            return Response.status(Response.Status.BAD_REQUEST)
                    .entity(error(
                            "DOMAIN_NOT_FOUND",
                            e.getMessage()
                    ))
                    .build();

        } catch (IllegalArgumentException e) {

            return Response.status(Response.Status.BAD_REQUEST)
                    .entity(error(e.getMessage()))
                    .build();

        } catch (Exception e) {

            e.printStackTrace();

            return Response.status(Response.Status.INTERNAL_SERVER_ERROR)
                    .entity(error(
                            "Une erreur est survenue pendant l'inscription."
                    ))
                    .build();
        }
    }

    @POST
    @Path("/login")
    public Response login(
            LoginRequest request,
            @Context HttpServletRequest httpRequest
    ) {

        try {
            if (request == null) {
                return Response.status(Response.Status.BAD_REQUEST)
                        .entity(error("Données de connexion manquantes."))
                        .build();
            }

            Optional<VirtualUser> authenticatedUser =
                    authenticationService.authenticate(
                            request.getEmail(),
                            request.getPassword()
                    );

            if (authenticatedUser.isEmpty()) {
                return Response.status(Response.Status.UNAUTHORIZED)
                        .entity(error(
                                "Adresse email ou mot de passe incorrect."
                        ))
                        .build();
            }

            VirtualUser user = authenticatedUser.get();

            // Passer le compte en ligne
            userRepository.updateStatus(user.getId(), "ONLINE");

            // Invalider une éventuelle ancienne session.
            HttpSession oldSession = httpRequest.getSession(false);

            if (oldSession != null) {
                oldSession.invalidate();
            }

            // Créer une nouvelle session authentifiée.
            HttpSession session = httpRequest.getSession(true);

            session.setAttribute("userId", user.getId());
            session.setAttribute("userEmail", user.getEmail());
            session.setAttribute("displayName", user.getDisplayName());

            // Identifiants IMAP conservés uniquement côté serveur
            session.setAttribute("imapPassword", request.getPassword());

            // Expiration après 15 minutes d'inactivité
            session.setMaxInactiveInterval(15 * 60);

            // Préparer la réponse utilisateur.
            UserResponse userResponse =
                    new UserResponse(
                            user.getId(),
                            user.getEmail(),
                            user.getDisplayName()
                    );

            JsonObject response = Json.createObjectBuilder()
                    .add("success", true)
                    .add("message", "Connexion réussie.")
                    .add("user", Json.createObjectBuilder()
                            .add("id", userResponse.getId())
                            .add("email", userResponse.getEmail())
                            .add("displayName",
                                    userResponse.getDisplayName() != null
                                            ? userResponse.getDisplayName()
                                            : "")
                    )
                    .build();

            return Response.ok(response).build();

        } catch (IllegalStateException e) {

            return Response.status(Response.Status.FORBIDDEN)
                    .entity(error(e.getMessage()))
                    .build();

        } catch (Exception e) {

            e.printStackTrace();

            return Response.status(Response.Status.INTERNAL_SERVER_ERROR)
                    .entity(error("Erreur pendant la connexion."))
                    .build();
        }
    }

    @GET
    @Path("/me")
    public Response currentUser(
            @Context HttpServletRequest httpRequest
    ) {

        HttpSession session = httpRequest.getSession(false);

        if (session == null) {
            return Response.status(Response.Status.UNAUTHORIZED)
                    .entity(error("Aucune session authentifiée."))
                    .build();
        }

        Object userId = session.getAttribute("userId");
        Object userEmail = session.getAttribute("userEmail");
        Object displayName = session.getAttribute("displayName");

        if (!(userId instanceof Number)
                || !(userEmail instanceof String)) {

            return Response.status(Response.Status.UNAUTHORIZED)
                    .entity(error("Session invalide."))
                    .build();
        }

        JsonObject response = Json.createObjectBuilder()
                .add("success", true)
                .add("user", Json.createObjectBuilder()
                        .add("id", ((Number) userId).longValue())
                        .add("email", (String) userEmail)
                        .add("displayName",
                                displayName instanceof String
                                        ? (String) displayName
                                        : "")
                )
                .build();

        return Response.ok(response).build();
    }

    // NOUVEAU : SUPPRESSION DU COMPTE CONNECTÉ
    @DELETE
    @Path("/me")
    public Response deleteCurrentAccount(
            JsonObject request,
            @Context HttpServletRequest httpRequest
    ) {

        HttpSession session = httpRequest.getSession(false);

        // Vérifier la session
        if (session == null ||
                !(session.getAttribute("userId") instanceof Number) ||
                !(session.getAttribute("userEmail") instanceof String)) {

            return Response.status(Response.Status.UNAUTHORIZED)
                    .entity(error("Vous devez être connecté."))
                    .build();
        }

        try {
            long userId =
                    ((Number) session.getAttribute("userId")).longValue();

            String email =
                    (String) session.getAttribute("userEmail");

            // Récupérer le mot de passe envoyé par React
            String password = request == null
                    ? ""
                    : request.getString("password", "");

            if (password.isBlank()) {
                return Response.status(Response.Status.BAD_REQUEST)
                        .entity(error("Le mot de passe est obligatoire."))
                        .build();
            }

            // Vérifier le mot de passe du compte connecté
            Optional<VirtualUser> authenticated =
                    authenticationService.authenticate(email, password);

            if (authenticated.isEmpty()
                    || authenticated.get().getId() != userId) {

                return Response.status(Response.Status.UNAUTHORIZED)
                        .entity(error("Mot de passe incorrect."))
                        .build();
            }

            // Supprimer le compte dans la base de données
            boolean deleted = userRepository.deleteById(userId);

            if (!deleted) {
                return Response.status(Response.Status.NOT_FOUND)
                        .entity(error("Compte introuvable."))
                        .build();
            }

            // Fermer la session après suppression
            session.invalidate();

            return Response.ok(
                    Json.createObjectBuilder()
                            .add("success", true)
                            .add("message", "Compte supprimé avec succès.")
                            .build()
            ).build();

        } catch (Exception e) {

            e.printStackTrace();

            return Response.status(Response.Status.INTERNAL_SERVER_ERROR)
                    .entity(error("Erreur pendant la suppression du compte."))
                    .build();
        }
    }

    @POST
    @Path("/logout")
    public Response logout(
            @Context HttpServletRequest httpRequest
    ) {

        HttpSession session = httpRequest.getSession(false);

        try {
            if (session != null) {

                Object userId = session.getAttribute("userId");

                if (userId instanceof Number) {
                    userRepository.updateStatus(
                            ((Number) userId).longValue(),
                            "OFFLINE"
                    );
                }

                session.invalidate();
            }

            JsonObject response = Json.createObjectBuilder()
                    .add("success", true)
                    .add("message", "Déconnexion réussie.")
                    .build();

            return Response.ok(response).build();

        } catch (Exception e) {

            e.printStackTrace();

            return Response.status(Response.Status.INTERNAL_SERVER_ERROR)
                    .entity(error("Erreur pendant la déconnexion."))
                    .build();
        }
    }

    private JsonObject error(String message) {
        return Json.createObjectBuilder()
                .add("success", false)
                .add("message", message)
                .build();
    }

    private JsonObject error(String errorCode, String message) {
        return Json.createObjectBuilder()
                .add("success", false)
                .add("errorCode", errorCode)
                .add("message", message)
                .build();
    }

    @GET
    @Path("/status")
    public Response getUserStatus(
            @QueryParam("email") String email,
            @Context HttpServletRequest request) {

        HttpSession session = request.getSession(false);

        // Vérifier que l'utilisateur est connecté
        if (session == null ||
                !(session.getAttribute("userId") instanceof Number)) {

            return Response.status(Response.Status.UNAUTHORIZED)
                    .entity(Json.createObjectBuilder()
                            .add("success", false)
                            .add("message", "Session non authentifiée.")
                            .build())
                    .build();
        }

        if (email == null || email.isBlank()) {
            return Response.status(Response.Status.BAD_REQUEST)
                    .entity(Json.createObjectBuilder()
                            .add("success", false)
                            .add("message", "Adresse email manquante.")
                            .build())
                    .build();
        }

        try {
            Optional<String> status = userRepository.findStatusByEmail(email);

            if (status.isEmpty()) {
                return Response.status(Response.Status.NOT_FOUND)
                        .entity(Json.createObjectBuilder()
                                .add("success", false)
                                .add("message", "Utilisateur introuvable.")
                                .build())
                        .build();
            }

            return Response.ok(Json.createObjectBuilder()
                    .add("success", true)
                    .add("status", status.get())
                    .build()).build();

        } catch (Exception e) {
            e.printStackTrace();

            return Response.serverError()
                    .entity(Json.createObjectBuilder()
                            .add("success", false)
                            .add("message", "Erreur lors de la récupération du statut.")
                            .build())
                    .build();
        }
    }
}
