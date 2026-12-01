package mg.rekail.controller;

import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;

@Path("/mail")
@Produces(MediaType.APPLICATION_JSON)
public class MailController {

    @GET
    @Path("/status")
    public String status() {
        return "{\"message\":\"Mail API opérationnelle\"}";
    }
}