
package mg.rekail.webSocket;

import jakarta.servlet.http.HttpSession;
import jakarta.websocket.HandshakeResponse;
import jakarta.websocket.server.HandshakeRequest;
import jakarta.websocket.server.ServerEndpointConfig;

import java.util.List;
import java.util.Map;

public class WebSocketConfig extends ServerEndpointConfig.Configurator {

    @Override
    public void modifyHandshake(
            ServerEndpointConfig config,
            HandshakeRequest request,
            HandshakeResponse response
    ) {
        Object sessionObject = request.getHttpSession();

        if (!(sessionObject instanceof HttpSession)) {
            System.err.println("HANDSHAKE : session HTTP absente.");
            return;
        }

        HttpSession httpSession = (HttpSession) sessionObject;

        if (httpSession == null) {
            System.err.println(
                    "HANDSHAKE : aucune session HTTP reçue."
            );
            return;
        }

        config.getUserProperties().put(
                "httpSession",
                httpSession
        );

        System.out.println(
                "HANDSHAKE : session HTTP récupérée : "
                        + httpSession.getId()
        );
    }

    @Override
    public boolean checkOrigin(String origin) {
        return origin != null && (
                origin.equals("https://192.168.88.19:5174")
                        || origin.equals("https://localhost:5174")
        );
    }
}
