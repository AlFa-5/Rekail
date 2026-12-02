
package mg.rekail.config;

import jakarta.ws.rs.container.ContainerRequestContext;
import jakarta.ws.rs.container.ContainerResponseContext;
import jakarta.ws.rs.container.ContainerResponseFilter;
import jakarta.ws.rs.ext.Provider;

import java.io.IOException;
import java.util.Set;

@Provider
public class CorsFilter implements ContainerResponseFilter {

    private static final Set<String> ALLOWED_ORIGINS = Set.of(
            "https://192.168.88.19:5174",
            "https://localhost:5174"
    );

    @Override
    public void filter(
            ContainerRequestContext request,
            ContainerResponseContext response
    ) throws IOException {

        String origin = request.getHeaderString("Origin");

        if (origin != null && ALLOWED_ORIGINS.contains(origin)) {
            response.getHeaders().putSingle(
                    "Access-Control-Allow-Origin",
                    origin
            );

            response.getHeaders().putSingle(
                    "Access-Control-Allow-Credentials",
                    "true"
            );

            response.getHeaders().putSingle(
                    "Vary",
                    "Origin"
            );
        }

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
