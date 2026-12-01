
package mg.rekail.repository;

import mg.rekail.config.DatabaseConnection;
import mg.rekail.entity.VirtualUser;
import java.util.OptionalLong;

import java.sql.*;
import java.util.Optional;

public class UserRepository {

    public OptionalLong findDomainIdByName(String domainName)
            throws SQLException {

        String sql = """
        SELECT id
        FROM virtual_domains
        WHERE name = ? AND active = TRUE
        """;

        try (Connection connection = DatabaseConnection.getConnection();
             PreparedStatement statement = connection.prepareStatement(sql)) {

            statement.setString(1, domainName);

            try (ResultSet result = statement.executeQuery()) {
                if (result.next()) {
                    return OptionalLong.of(result.getLong("id"));
                }
            }
        }

        return OptionalLong.empty();
    }
    // Mettre à jour le statut de connexion
    public void updateStatus(long userId, String status) throws SQLException {

        String sql = """
        UPDATE virtual_users
        SET status = ?
        WHERE id = ?
        """;

        try (Connection connection = DatabaseConnection.getConnection();
             PreparedStatement statement = connection.prepareStatement(sql)) {

            statement.setString(1, status);
            statement.setLong(2, userId);

            statement.executeUpdate();
        }
    }
    public long createUser(
            long domainId,
            String email,
            String passwordHash
    ) throws SQLException {

        String sql = """
            INSERT INTO virtual_users
                (domain_id, email, password, active)
            VALUES (?, ?, ?, TRUE)
            """;

        try (Connection connection = DatabaseConnection.getConnection();
             PreparedStatement statement = connection.prepareStatement(
                     sql, Statement.RETURN_GENERATED_KEYS)) {

            statement.setLong(1, domainId);
            statement.setString(2, email);
            statement.setString(3, passwordHash);

            int affectedRows = statement.executeUpdate();

            if (affectedRows == 0) {
                throw new SQLException("La création du compte a échoué.");
            }

            try (ResultSet keys = statement.getGeneratedKeys()) {
                if (keys.next()) {
                    return keys.getLong(1);
                }
            }
        }

        throw new SQLException("Impossible de récupérer l'identifiant utilisateur.");
    }

    // Rechercher un utilisateur par email
    public Optional<VirtualUser> findByEmail(String email) throws SQLException {

        String sql = """
            SELECT id, domain_id, email, display_name, password, active,
                   created_at, email_verified_at
            FROM virtual_users
            WHERE email = ?
            """;

        try (Connection connection = DatabaseConnection.getConnection();
             PreparedStatement statement = connection.prepareStatement(sql)) {

            statement.setString(1, email);

            try (ResultSet result = statement.executeQuery()) {

                if (result.next()) {
                    VirtualUser user = new VirtualUser();

                    user.setId(result.getLong("id"));
                    user.setDomainId(result.getLong("domain_id"));
                    user.setEmail(result.getString("email"));
                    user.setDisplayName(result.getString("display_name"));
                    user.setPassword(result.getString("password"));
                    user.setActive(result.getBoolean("active"));

                    Timestamp created = result.getTimestamp("created_at");
                    if (created != null) {
                        user.setCreatedAt(created.toLocalDateTime());
                    }

                    Timestamp verified = result.getTimestamp("email_verified_at");
                    if (verified != null) {
                        user.setEmailVerifiedAt(verified.toLocalDateTime());
                    }

                    return Optional.of(user);
                }
            }
        }

        return Optional.empty();
    }

    // Vérifier si un email existe
    public boolean existsByEmail(String email) throws SQLException {

        String sql = "SELECT 1 FROM virtual_users WHERE email = ? LIMIT 1";

        try (Connection connection = DatabaseConnection.getConnection();
             PreparedStatement statement = connection.prepareStatement(sql)) {

            statement.setString(1, email);

            try (ResultSet result = statement.executeQuery()) {
                return result.next();
            }
        }
    }
    // Vérifier si le nom de boîte existe déjà, quel que soit le domaine
    public boolean existsByMailboxName(String mailboxName) throws SQLException {

        String sql = """
        SELECT 1
        FROM virtual_users
        WHERE mailbox_name = ?
        LIMIT 1
        """;

        try (Connection connection = DatabaseConnection.getConnection();
             PreparedStatement statement = connection.prepareStatement(sql)) {

            statement.setString(1, mailboxName);

            try (ResultSet result = statement.executeQuery()) {
                return result.next();
            }
        }
    }

    // Enregistrer un jeton de vérification
    public void saveVerificationToken(
            long userId,
            String tokenHash,
            java.time.LocalDateTime expiresAt
    ) throws SQLException {

        String sql = """
            UPDATE virtual_users
            SET verification_token_hash = ?,
                verification_expires_at = ?
            WHERE id = ?
            """;

        try (Connection connection = DatabaseConnection.getConnection();
             PreparedStatement statement = connection.prepareStatement(sql)) {

            statement.setString(1, tokenHash);
            statement.setTimestamp(2, Timestamp.valueOf(expiresAt));
            statement.setLong(3, userId);

            if (statement.executeUpdate() != 1) {
                throw new SQLException(
                        "Impossible d'enregistrer le jeton de vérification."
                );
            }
        }
    }

    // Activer un compte après vérification de l'email
    public boolean activateUser(String tokenHash) throws SQLException {

        String sql = """
            UPDATE virtual_users
            SET active = TRUE,
                email_verified_at = CURRENT_TIMESTAMP,
                verification_token_hash = NULL,
                verification_expires_at = NULL
            WHERE verification_token_hash = ?
              AND verification_expires_at > CURRENT_TIMESTAMP
              AND active = FALSE
            """;

        try (Connection connection = DatabaseConnection.getConnection();
             PreparedStatement statement = connection.prepareStatement(sql)) {

            statement.setString(1, tokenHash);

            return statement.executeUpdate() == 1;
        }
    }

    // Créer un compte avec son jeton de vérification
    public long createUserWithVerification(
            long domainId,
            String email,
            String passwordHash,
            String tokenHash,
            java.time.LocalDateTime expiresAt
    ) throws SQLException {

        String insertUser = """
            INSERT INTO virtual_users
                (domain_id, email, password, active)
            VALUES (?, ?, ?, FALSE)
            """;

        String updateToken = """
            UPDATE virtual_users
            SET verification_token_hash = ?,
                verification_expires_at = ?
            WHERE id = ?
            """;

        try (Connection connection = DatabaseConnection.getConnection()) {

            connection.setAutoCommit(false);

            try {
                long userId;

                // 1. Créer le compte
                try (PreparedStatement statement =
                             connection.prepareStatement(
                                     insertUser,
                                     Statement.RETURN_GENERATED_KEYS
                             )) {

                    statement.setLong(1, domainId);
                    statement.setString(2, email);
                    statement.setString(3, passwordHash);

                    if (statement.executeUpdate() != 1) {
                        throw new SQLException(
                                "La création du compte a échoué."
                        );
                    }

                    try (ResultSet keys = statement.getGeneratedKeys()) {
                        if (!keys.next()) {
                            throw new SQLException(
                                    "Impossible de récupérer l'identifiant."
                            );
                        }

                        userId = keys.getLong(1);
                    }
                }

                // 2. Enregistrer le jeton
                try (PreparedStatement statement =
                             connection.prepareStatement(updateToken)) {

                    statement.setString(1, tokenHash);
                    statement.setTimestamp(
                            2,
                            Timestamp.valueOf(expiresAt)
                    );
                    statement.setLong(3, userId);

                    if (statement.executeUpdate() != 1) {
                        throw new SQLException(
                                "L'enregistrement du jeton a échoué."
                        );
                    }
                }

                // 3. Valider les deux opérations
                connection.commit();

                return userId;

            } catch (SQLException | RuntimeException e) {

                // 4. Annuler si une opération échoue
                try {
                    connection.rollback();
                } catch (SQLException rollbackError) {
                    e.addSuppressed(rollbackError);
                }

                throw e;

            } finally {
                connection.setAutoCommit(true);
            }
        }
    }
    // Récupérer le statut d'un utilisateur par son email
    public Optional<String> findStatusByEmail(String email)
            throws SQLException {

        String sql = """
        SELECT status
        FROM virtual_users
        WHERE LOWER(email) = LOWER(?)
          AND active = TRUE
        """;

        try (Connection connection = DatabaseConnection.getConnection();
             PreparedStatement statement = connection.prepareStatement(sql)) {

            statement.setString(1, email.trim());

            try (ResultSet result = statement.executeQuery()) {

                if (result.next()) {
                    return Optional.of(result.getString("status"));
                }
            }
        }

        return Optional.empty();
    }
}
