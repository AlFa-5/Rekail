
package mg.rekail.service;

import jakarta.mail.Authenticator;
import jakarta.mail.Message;
import jakarta.mail.PasswordAuthentication;
import jakarta.mail.Session;
import jakarta.mail.Transport;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;

import java.util.Properties;

public class SmtpService {

    private final String smtpHost;
    private final String smtpUsername;
    private final String smtpPassword;
    private final String senderEmail;

    public SmtpService() {
        this.smtpHost = requiredEnv("SMTP_HOST");
        this.smtpUsername = requiredEnv("SMTP_USERNAME");
        this.smtpPassword = requiredEnv("SMTP_PASSWORD");
        this.senderEmail = requiredEnv("SMTP_FROM");
    }

    public void sendMessage(
            String recipient,
            String subject,
            String content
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

        Message message = new MimeMessage(session);

        message.setFrom(new InternetAddress(senderEmail));

        message.setRecipient(
                Message.RecipientType.TO,
                new InternetAddress(recipient)
        );

        message.setSubject(subject);
        message.setText(content);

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
