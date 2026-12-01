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

    public SmtpService() {
        this.smtpHost = requiredEnv("SMTP_HOST");
    }

    public void sendMessage(
            String senderEmail,
            String senderPassword,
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

        Session mailSession = Session.getInstance(
                properties,
                new Authenticator() {
                    @Override
                    protected PasswordAuthentication
                    getPasswordAuthentication() {

                        return new PasswordAuthentication(
                                senderEmail,
                                senderPassword
                        );
                    }
                }
        );

        Message message = new MimeMessage(mailSession);

        message.setFrom(new InternetAddress(senderEmail));

        message.setRecipient(
                Message.RecipientType.TO,
                new InternetAddress(recipient)
        );

        ((MimeMessage) message).setSubject(subject, "UTF-8");
        ((MimeMessage) message).setText(content, "UTF-8");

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