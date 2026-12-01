
package mg.rekail.webSocket;

import jakarta.servlet.http.HttpSession;
import jakarta.websocket.HandshakeResponse;
import jakarta.websocket.server.HandshakeRequest;
import jakarta.websocket.server.ServerEndpointConfig;

public class WebSocketConfig extends ServerEndpointConfig.Configurator {

    @Override
    public void modifyHandshake(
            ServerEndpointConfig config,
            HandshakeRequest request,
            HandshakeResponse response
    ) {
        Object httpSession = request.getHttpSession();

        if (httpSession instanceof HttpSession) {
            config.getUserProperties().put(
                    "httpSession",
                    httpSession
            );
        }
    }

    @Override
    public boolean checkOrigin(String origin) {
        return "http://192.168.88.19:5173".equals(origin)
                || "http://localhost:5173".equals(origin);
    }
}
