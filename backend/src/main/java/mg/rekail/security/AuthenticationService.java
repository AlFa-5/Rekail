
package mg.rekail.security;

import jakarta.enterprise.context.ApplicationScoped;
import mg.rekail.entity.VirtualUser;
import mg.rekail.repository.UserRepository;

import java.sql.SQLException;
import java.util.Optional;

@ApplicationScoped
public class AuthenticationService {

    private final UserRepository userRepository = new UserRepository();
    private final PasswordService passwordService = new PasswordService();

    public Optional<VirtualUser> authenticate(String email, String password)
            throws SQLException {

        if (email == null || email.isBlank()
                || password == null || password.isBlank()) {
            return Optional.empty();
        }

        String normalizedEmail = email.trim().toLowerCase();

        Optional<VirtualUser> user =
                userRepository.findByEmail(normalizedEmail);

        if (user.isEmpty()) {
            return Optional.empty();
        }

        VirtualUser account = user.get();

        if (!account.isActive()) {
            throw new IllegalStateException(
                    "Votre compte n'est pas encore activé. Vérifiez votre adresse email."
            );
        }

        boolean validPassword = passwordService.verifyPassword(
                password,
                account.getPassword()
        );

        if (!validPassword) {
            return Optional.empty();
        }

        return Optional.of(account);
    }
}
