
package mg.rekail.service;

import mg.rekail.repository.UserRepository;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;

public class VerificationService {

    private final UserRepository userRepository;

    public VerificationService() {
        this.userRepository = new UserRepository();
    }

    public boolean verifyAccount(String token) throws Exception {

        // 1. Vérifier le jeton
        if (token == null || token.isBlank()) {
            throw new IllegalArgumentException(
                    "Le jeton de vérification est obligatoire."
            );
        }

        // 2. Calculer l'empreinte SHA-256
        String tokenHash = hashToken(token);

        // 3. Activer le compte si le jeton est valide
        return userRepository.activateUser(tokenHash);
    }

    private String hashToken(String token)
            throws NoSuchAlgorithmException {

        MessageDigest digest =
                MessageDigest.getInstance("SHA-256");

        byte[] hash = digest.digest(
                token.getBytes(StandardCharsets.UTF_8)
        );

        return java.util.HexFormat.of().formatHex(hash);
    }
}
