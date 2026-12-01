package mg.rekail.config;

import jakarta.ws.rs.container.ContainerRequestContext;
import jakarta.ws.rs.container.ContainerResponseContext;
import jakarta.ws.rs.container.ContainerResponseFilter;
import jakarta.ws.rs.ext.Provider;

import java.io.IOException;

@Provider
public class CorsFilter implements ContainerResponseFilter {

    @Override
    public void filter(
            ContainerRequestContext request,
            ContainerResponseContext response
    ) throws IOException {
        response.getHeaders().putSingle(
                "Access-Control-Allow-Credentials",
                "true"
        );
        response.getHeaders().putSingle(
                "Access-Control-Allow-Origin",
                "http://192.168.88.19:5173"
        );

        response.getHeaders().putSingle(
                "Access-Control-Allow-Methods",
                "GET, POST, PUT, DELETE, OPTIONS"
        );

        response.getHeaders().putSingle(
                "Access-Control-Allow-Headers",
                "Content-Type, Authorization"
        );
    }
}