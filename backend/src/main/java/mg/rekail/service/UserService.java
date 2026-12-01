
package mg.rekail.service;

import mg.rekail.dto.RegistrationResult;
import mg.rekail.repository.UserRepository;
import org.mindrot.jbcrypt.BCrypt;

import java.nio.charset.StandardCharsets;
import java.sql.SQLException;
import java.util.Locale;

public class UserService {

    private final UserRepository userRepository;

    public UserService() {
        this.userRepository = new UserRepository();
    }

    public RegistrationResult register(String email, String password)
            throws SQLException {

        // 1. Vérifier les données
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

        // 2. Normaliser l'adresse email
        email = email.trim().toLowerCase(Locale.ROOT);

        if (!email.matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")) {
            throw new IllegalArgumentException(
                    "Adresse email invalide."
            );
        }

        // 3. Vérifier le mot de passe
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

        // 7. Créer directement un compte actif
        long userId = userRepository.createUser(
                domainId,
                email,
                passwordHash
        );

        // 8. Retourner le résultat
        return new RegistrationResult(userId, email);
    }
}
