
package mg.rekail.controller;

import jakarta.json.Json;
import jakarta.json.JsonObject;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.QueryParam;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import mg.rekail.dto.LoginRequest;
import mg.rekail.dto.UserResponse;
import mg.rekail.entity.VirtualUser;
import mg.rekail.security.AuthenticationService;

import java.util.Optional;

import mg.rekail.dto.RegistrationResult;
import mg.rekail.service.EmailService;
import mg.rekail.service.UserService;
import mg.rekail.service.VerificationService;

import java.sql.SQLException;

@Path("/auth")
@Consumes(MediaType.APPLICATION_JSON)
@Produces(MediaType.APPLICATION_JSON)
public class AuthController {

    private final UserService userService = new UserService();
    private final EmailService emailService = new EmailService();
    private final VerificationService verificationService =
            new VerificationService();
    private final AuthenticationService authenticationService =
            new AuthenticationService();

    @POST
    @Path("/register")
    public Response register(JsonObject request) {

        try {
            String email = request.getString("email", "");
            String password = request.getString("password", "");

            RegistrationResult result =
                    userService.register(email, password);

            emailService.sendVerificationEmail(
                    result.getEmail(),
                    result.getVerificationToken()
            );

            JsonObject response = Json.createObjectBuilder()
                    .add("success", true)
                    .add("message",
                            "Inscription réussie. Consultez votre email pour confirmer votre compte.")
                    .add("userId", result.getUserId())
                    .build();

            return Response.status(Response.Status.CREATED)
                    .entity(response)
                    .build();

        } catch (IllegalArgumentException e) {

            return Response.status(Response.Status.BAD_REQUEST)
                    .entity(error(e.getMessage()))
                    .build();

        } catch (Exception e) {

            e.printStackTrace();

            return Response.status(Response.Status.INTERNAL_SERVER_ERROR)
                    .entity(error("Une erreur est survenue pendant l'inscription."))
                    .build();
        }
    }

    @GET
    @Path("/verify")
    public Response verifyEmail(@QueryParam("token") String token) {

        try {
            boolean verified =
                    verificationService.verifyAccount(token);

            if (!verified) {
                return Response.status(Response.Status.BAD_REQUEST)
                        .entity(error(
                                "Le lien de vérification est invalide ou expiré."
                        ))
                        .build();
            }

            JsonObject response = Json.createObjectBuilder()
                    .add("success", true)
                    .add("message", "Votre adresse email est confirmée.")
                    .build();

            return Response.ok(response).build();

        } catch (IllegalArgumentException e) {

            return Response.status(Response.Status.BAD_REQUEST)
                    .entity(error(e.getMessage()))
                    .build();

        } catch (Exception e) {

            e.printStackTrace();

            return Response.status(Response.Status.INTERNAL_SERVER_ERROR)
                    .entity(error("Erreur pendant la vérification du compte."))
                    .build();
        }
    }

    @POST
    @Path("/login")
    public Response login(LoginRequest request) {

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
                        .entity(error("Adresse email ou mot de passe incorrect."))
                        .build();
            }

            VirtualUser user = authenticatedUser.get();

            UserResponse userResponse =
                    new UserResponse(user.getId(), user.getEmail());

            JsonObject response = Json.createObjectBuilder()
                    .add("success", true)
                    .add("message", "Connexion réussie.")
                    .add("user", Json.createObjectBuilder()
                            .add("id", userResponse.getId())
                            .add("email", userResponse.getEmail()))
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

    private JsonObject error(String message) {
        return Json.createObjectBuilder()
                .add("success", false)
                .add("message", message)
                .build();
    }
}
