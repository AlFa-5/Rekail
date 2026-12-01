
package mg.rekail.service;

import jakarta.mail.Authenticator;
import jakarta.mail.Message;
import jakarta.mail.PasswordAuthentication;
import jakarta.mail.Session;
import jakarta.mail.Transport;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.Properties;

public class EmailService {

    private final String smtpHost;
    private final String smtpUsername;
    private final String smtpPassword;
    private final String senderEmail;
    private final String verificationUrl;

    public EmailService() {
        this.smtpHost = requiredEnv("SMTP_HOST");
        this.smtpUsername = requiredEnv("SMTP_USERNAME");
        this.smtpPassword = requiredEnv("SMTP_PASSWORD");
        this.senderEmail = requiredEnv("SMTP_FROM");
        this.verificationUrl = requiredEnv("REKAIL_VERIFY_URL");
    }

    public void sendVerificationEmail(
            String recipientEmail,
            String token
    ) throws Exception {

        Properties properties = new Properties();

        properties.put("mail.smtp.host", smtpHost);
        properties.put("mail.smtp.port", "587");
        properties.put("mail.smtp.auth", "true");

        properties.put("mail.smtp.starttls.enable", "true");
        properties.put("mail.smtp.starttls.required", "true");
        properties.put("mail.smtp.ssl.checkserveridentity", "true");

        properties.put("mail.smtp.connectiontimeout", "10000");
        properties.put("mail.smtp.timeout", "10000");
        properties.put("mail.smtp.writetimeout", "10000");

        Session session = Session.getInstance(
                properties,
                new Authenticator() {
                    @Override
                    protected PasswordAuthentication
                    getPasswordAuthentication() {
                        return new PasswordAuthentication(
                                smtpUsername,
                                smtpPassword
                        );
                    }
                }
        );

        String encodedToken = URLEncoder.encode(
                token,
                StandardCharsets.UTF_8
        );

        String verificationLink =
                verificationUrl + "?token=" + encodedToken;

        Message message = new MimeMessage(session);

        message.setFrom(new InternetAddress(senderEmail));

        message.setRecipient(
                Message.RecipientType.TO,
                new InternetAddress(recipientEmail)
        );

        message.setSubject("Confirmation de votre compte Rekail");

        String content = """
                Bonjour,

                Merci d'avoir créé un compte Rekail.

                Pour confirmer votre adresse email, cliquez sur le lien suivant :

                %s

                Ce lien expire dans 30 minutes.

                Si vous n'êtes pas à l'origine de cette inscription,
                ignorez simplement cet email.

                L'équipe Rekail
                """.formatted(verificationLink);

        message.setText(content);
        message.setHeader("Content-Type", "text/plain; charset=UTF-8");

        Transport.send(message);
    }

    private String requiredEnv(String name) {
        String value = System.getenv(name);

        if (value == null || value.isBlank()) {
            throw new IllegalStateException(
                    "Variable d'environnement manquante : " + name
            );
        }

        return value;
    }
}
