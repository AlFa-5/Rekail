
package mg.rekail.service;

import mg.rekail.dto.RegistrationResult;
import mg.rekail.repository.UserRepository;
import org.mindrot.jbcrypt.BCrypt;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.sql.SQLException;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Locale;

public class UserService {

    private final UserRepository userRepository;
    private final SecureRandom secureRandom;

    public UserService() {
        this.userRepository = new UserRepository();
        this.secureRandom = new SecureRandom();
    }

    public RegistrationResult register(String email, String password)
            throws SQLException, NoSuchAlgorithmException {

        // 1. Vérification des données
        if (email == null || email.isBlank()) {
            throw new IllegalArgumentException(
                    "L'adresse email est obligatoire."
            );
        }

        if (password == null || password.isBlank()) {
            throw new IllegalArgumentException(
                    "Le mot de passe est obligatoire."
            );
        }

        // 2. Normalisation de l'adresse email
        email = email.trim().toLowerCase(Locale.ROOT);

        if (!email.matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")) {
            throw new IllegalArgumentException(
                    "Adresse email invalide."
            );
        }

        // 3. Vérification du mot de passe
        if (password.length() < 12) {
            throw new IllegalArgumentException(
                    "Le mot de passe doit contenir au moins 12 caractères."
            );
        }

        if (password.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new IllegalArgumentException(
                    "Le mot de passe dépasse la limite de 72 octets."
            );
        }

        // 4. Vérifier si l'adresse existe déjà
        if (userRepository.existsByEmail(email)) {
            throw new IllegalArgumentException(
                    "Cette adresse email est déjà utilisée."
            );
        }

        // 5. Vérifier que le domaine existe et est actif
        String domainName =
                email.substring(email.lastIndexOf('@') + 1);

        long domainId =
                userRepository.findDomainIdByName(domainName);

        // 6. Hacher le mot de passe
        String passwordHash =
                BCrypt.hashpw(password, BCrypt.gensalt(12));

        // 7. Générer le jeton de vérification
        String token = generateVerificationToken();

        // 8. Hacher le jeton avant son stockage
        String tokenHash = hashToken(token);

        // 9. Définir une expiration de 30 minutes
        LocalDateTime expiresAt =
                LocalDateTime.now().plusMinutes(30);

        // 10. Créer le compte et enregistrer le jeton
        long userId = userRepository.createUserWithVerification(
                domainId,
                email,
                passwordHash,
                tokenHash,
                expiresAt
        );

        // 11. Retourner les informations nécessaires à l'envoi du mail
        return new RegistrationResult(userId, email, token);
    }

    private String generateVerificationToken() {

        byte[] token = new byte[32];

        secureRandom.nextBytes(token);

        return Base64.getUrlEncoder()
                .withoutPadding()
                .encodeToString(token);
    }

    private String hashToken(String token)
            throws NoSuchAlgorithmException {

        MessageDigest digest =
                MessageDigest.getInstance("SHA-256");

        byte[] hash = digest.digest(
                token.getBytes(StandardCharsets.UTF_8)
        );

        return HexFormat.of().formatHex(hash);
    }
}
