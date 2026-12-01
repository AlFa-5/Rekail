package mg.rekail.controller;

import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;

@Path("/users")
@Produces(MediaType.APPLICATION_JSON)
public class UserController {

    @GET
    @Path("/status")
    public String status() {
        return "{\"message\":\"User API opérationnelle\"}";
    }
}