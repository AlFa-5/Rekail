
package mg.rekail.repository;

import mg.rekail.config.DatabaseConnection;

import java.sql.*;
import java.util.ArrayList;
import java.util.List;
import java.util.OptionalLong;


public class ChatRepository {

    // ==========================================
    // DTO INTERNE POUR LES MESSAGES
    // ==========================================

    public record ChatMessageData(
            long id,
            long senderId,
            String content,
            Timestamp sentAt,
            Timestamp deliveredAt,
            Timestamp readAt
    ) {}

    // ==========================================
    // DTO POUR LES CONVERSATIONS
    // ==========================================

    public record ConversationData(
            long conversationId,
            long recipientId,
            String recipientEmail,
            String lastMessage,
            Timestamp lastMessageAt
    ) {}

    // ==========================================
    // RECHERCHER UN UTILISATEUR ACTIF
    // ==========================================

    public OptionalLong findActiveUserIdByEmail(String email)
            throws SQLException {

        String sql = """
                SELECT id
                FROM virtual_users
                WHERE LOWER(email) = LOWER(?)
                  AND active = TRUE
                LIMIT 1
                """;

        try (Connection connection = DatabaseConnection.getConnection();
             PreparedStatement statement = connection.prepareStatement(sql)) {

            statement.setString(1, email.trim());

            try (ResultSet result = statement.executeQuery()) {

                if (result.next()) {
                    return OptionalLong.of(result.getLong("id"));
                }
            }
        }

        return OptionalLong.empty();
    }

    // ==========================================
    // TROUVER OU CRÉER UNE CONVERSATION
    // ==========================================

    public long findOrCreateConversation(
            long userId,
            long recipientId
    ) throws SQLException {

        if (userId == recipientId) {
            throw new SQLException(
                    "Impossible de créer une conversation avec soi-même."
            );
        }

        long userOne = Math.min(userId, recipientId);
        long userTwo = Math.max(userId, recipientId);

        String insertSql = """
                INSERT INTO conversations (user_one, user_two)
                VALUES (?, ?)
                ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id)
                """;

        try (Connection connection = DatabaseConnection.getConnection()) {

            try (PreparedStatement statement =
                         connection.prepareStatement(insertSql)) {

                statement.setLong(1, userOne);
                statement.setLong(2, userTwo);

                statement.executeUpdate();
            }

            String selectSql = """
                    SELECT id
                    FROM conversations
                    WHERE user_one = ?
                      AND user_two = ?
                    """;

            try (PreparedStatement statement =
                         connection.prepareStatement(selectSql)) {

                statement.setLong(1, userOne);
                statement.setLong(2, userTwo);

                try (ResultSet result = statement.executeQuery()) {

                    if (result.next()) {
                        return result.getLong("id");
                    }
                }
            }
        }

        throw new SQLException(
                "Impossible de récupérer la conversation."
        );
    }

    // ==========================================
    // ENREGISTRER UN MESSAGE
    // ==========================================

    public long saveMessage(
            long conversationId,
            long senderId,
            String content
    ) throws SQLException {

        String sql = """
                INSERT INTO chat_messages
                    (conversation_id, sender_id, content)
                VALUES (?, ?, ?)
                """;

        try (Connection connection = DatabaseConnection.getConnection();
             PreparedStatement statement = connection.prepareStatement(
                     sql,
                     Statement.RETURN_GENERATED_KEYS
             )) {

            statement.setLong(1, conversationId);
            statement.setLong(2, senderId);
            statement.setString(3, content);

            if (statement.executeUpdate() != 1) {
                throw new SQLException(
                        "Impossible d'enregistrer le message."
                );
            }

            try (ResultSet keys = statement.getGeneratedKeys()) {

                if (keys.next()) {
                    return keys.getLong(1);
                }
            }
        }

        throw new SQLException(
                "Impossible de récupérer l'identifiant du message."
        );
    }

    // ==========================================
    // VÉRIFIER L'APPARTENANCE À UNE CONVERSATION
    // ==========================================

    public boolean isConversationMember(
            long conversationId,
            long userId
    ) throws SQLException {

        String sql = """
                SELECT 1
                FROM conversations
                WHERE id = ?
                  AND (user_one = ? OR user_two = ?)
                LIMIT 1
                """;

        try (Connection connection = DatabaseConnection.getConnection();
             PreparedStatement statement = connection.prepareStatement(sql)) {

            statement.setLong(1, conversationId);
            statement.setLong(2, userId);
            statement.setLong(3, userId);

            try (ResultSet result = statement.executeQuery()) {
                return result.next();
            }
        }
    }

    // ==========================================
    // RÉCUPÉRER LES CONVERSATIONS D'UN UTILISATEUR
    // ==========================================

    public List<ConversationData> getConversations(long userId)
            throws SQLException {

        List<ConversationData> conversations = new ArrayList<>();

        String sql = """
                SELECT
                    c.id AS conversation_id,
                    u.id AS recipient_id,
                    u.email AS recipient_email,
                    last_message.content AS last_message,
                    last_message.sent_at AS last_message_at
                FROM conversations c

                INNER JOIN virtual_users u
                    ON u.id = CASE
                        WHEN c.user_one = ? THEN c.user_two
                        ELSE c.user_one
                    END

                LEFT JOIN chat_messages last_message
                    ON last_message.id = (
                        SELECT m.id
                        FROM chat_messages m
                        WHERE m.conversation_id = c.id
                        ORDER BY m.sent_at DESC, m.id DESC
                        LIMIT 1
                    )

                WHERE c.user_one = ?
                   OR c.user_two = ?

                ORDER BY
                    COALESCE(last_message.sent_at, c.created_at) DESC,
                    c.id DESC
                """;

        try (Connection connection = DatabaseConnection.getConnection();
             PreparedStatement statement = connection.prepareStatement(sql)) {

            statement.setLong(1, userId);
            statement.setLong(2, userId);
            statement.setLong(3, userId);

            try (ResultSet result = statement.executeQuery()) {

                while (result.next()) {

                    conversations.add(new ConversationData(
                            result.getLong("conversation_id"),
                            result.getLong("recipient_id"),
                            result.getString("recipient_email"),
                            result.getString("last_message"),
                            result.getTimestamp("last_message_at")
                    ));
                }
            }
        }

        return conversations;
    }

    // ==========================================
    // RÉCUPÉRER L'HISTORIQUE DES MESSAGES
    // ==========================================

    public List<ChatMessageData> getMessages(
            long conversationId,
            long userId
    ) throws SQLException {

        List<ChatMessageData> messages = new ArrayList<>();

        String sql = """
                SELECT
                    m.id,
                    m.sender_id,
                    m.content,
                    m.sent_at,
                    m.delivered_at,
                    m.read_at
                FROM chat_messages m
                INNER JOIN conversations c
                    ON c.id = m.conversation_id
                WHERE c.id = ?
                  AND (c.user_one = ? OR c.user_two = ?)
                ORDER BY m.sent_at ASC, m.id ASC
                """;

        try (Connection connection = DatabaseConnection.getConnection();
             PreparedStatement statement = connection.prepareStatement(sql)) {

            statement.setLong(1, conversationId);
            statement.setLong(2, userId);
            statement.setLong(3, userId);

            try (ResultSet result = statement.executeQuery()) {

                while (result.next()) {

                    messages.add(new ChatMessageData(
                            result.getLong("id"),
                            result.getLong("sender_id"),
                            result.getString("content"),
                            result.getTimestamp("sent_at"),
                            result.getTimestamp("delivered_at"),
                            result.getTimestamp("read_at")
                    ));
                }
            }
        }

        return messages;
    }
}
