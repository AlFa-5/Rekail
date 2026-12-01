
import mg.rekail.config.DatabaseConnection;
import org.junit.jupiter.api.Test;

import java.sql.Connection;

import static org.junit.jupiter.api.Assertions.*;

public class DatabaseConnectionTest {

    @Test
    void testDatabaseConnection() throws Exception {

        try (Connection connection =
                     DatabaseConnection.getConnection()) {

            assertNotNull(connection);
            assertFalse(connection.isClosed());

            System.out.println("Connexion MariaDB réussie !");
            System.out.println("Base : " + connection.getCatalog());
        }
    }
}
