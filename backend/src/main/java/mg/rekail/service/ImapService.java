package mg.rekail.service;

import jakarta.json.Json;
import jakarta.json.JsonArray;
import jakarta.json.JsonArrayBuilder;
import jakarta.json.JsonObject;
import jakarta.json.JsonObjectBuilder;

import jakarta.mail.*;
import jakarta.mail.UIDFolder;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;
import jakarta.mail.internet.MimeUtility;
import jakarta.mail.search.*;

import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Objects;
import java.util.Properties;


public class ImapService {
    private static final String IMAP_HOST = "mail.alex.mg";
    private static final int IMAP_PORT = 993;
    private static final int MAX_MESSAGES = 50;

    private Store connect(String email, String password)
            throws Exception {

        Properties properties = new Properties();

        properties.put("mail.store.protocol", "imaps");
        properties.put("mail.imaps.host", IMAP_HOST);
        properties.put("mail.imaps.port", String.valueOf(IMAP_PORT));
        properties.put("mail.imaps.ssl.enable", "true");
        properties.put("mail.imaps.ssl.checkserveridentity", "true");
        properties.put("mail.imaps.connectiontimeout", "10000");
        properties.put("mail.imaps.timeout", "10000");
        properties.put("mail.imaps.writetimeout", "10000");

        Session mailSession = Session.getInstance(properties);

        Store store = mailSession.getStore("imaps");
        store.connect(IMAP_HOST, email, password);

        return store;
    }

    // ==========================================
    // RÉCUPÉRER LES MESSAGES DE LA BOÎTE INBOX
    // ==========================================

    public JsonArray getInbox(String email, String password)
            throws Exception {

        Store store = connect(email, password);
        Folder inbox = null;

        try {
            inbox = store.getFolder("INBOX");
            inbox.open(Folder.READ_ONLY);

            UIDFolder uidFolder = (UIDFolder) inbox;
            Message[] messages = inbox.getMessages();

            JsonArrayBuilder result = Json.createArrayBuilder();

            int start = Math.max(0, messages.length - MAX_MESSAGES);

            for (int i = messages.length - 1; i >= start; i--) {

                Message message = messages[i];

                long uid = uidFolder.getUID(message);

                String sender = "";
                String senderEmail = "";

                Address[] addresses = message.getFrom();

                if (addresses != null && addresses.length > 0) {

                    Address address = addresses[0];

                    if (address instanceof InternetAddress) {

                        InternetAddress internetAddress =
                                (InternetAddress) address;

                        senderEmail = internetAddress.getAddress();
                        sender = internetAddress.getPersonal();

                        if (sender == null || sender.isBlank()) {
                            sender = senderEmail;
                        }

                    } else {
                        sender = address.toString();
                        senderEmail = sender;
                    }
                }

                String subject = message.getSubject();

                if (subject == null) {
                    subject = "(Sans objet)";
                }

                Date date = message.getReceivedDate();

                if (date == null) {
                    date = message.getSentDate();
                }

                String formattedDate = date == null
                        ? ""
                        : new SimpleDateFormat(
                        "yyyy-MM-dd'T'HH:mm:ssXXX"
                ).format(date);

                String preview = extractBody(message);

                if (preview.length() > 150) {
                    preview = preview.substring(0, 150) + "...";
                }

                result.add(Json.createObjectBuilder()
                        .add("uid", uid)
                        .add("sender", sender)
                        .add("senderEmail", senderEmail)
                        .add("subject", subject)
                        .add("preview", preview)
                        .add("date", formattedDate)
                        .add("unread",
                                !message.isSet(Flags.Flag.SEEN))
                );
            }

            return result.build();

        } finally {

            if (inbox != null && inbox.isOpen()) {
                inbox.close(false);
            }

            if (store.isConnected()) {
                store.close();
            }
        }
    }

    // ==========================================
    // LIRE UN MESSAGE
    // ==========================================

    public JsonObject getMessage(
            String email,
            String password,
            long uid
    ) throws Exception {

        Store store = connect(email, password);
        Folder inbox = null;

        try {
            inbox = store.getFolder("INBOX");
            inbox.open(Folder.READ_ONLY);

            UIDFolder uidFolder = (UIDFolder) inbox;

            Message message = uidFolder.getMessageByUID(uid);

            if (message == null) {
                return null;
            }

            String sender = "";
            String senderEmail = "";

            Address[] addresses = message.getFrom();

            if (addresses != null && addresses.length > 0) {
                if (addresses[0] instanceof InternetAddress internetAddress) {
                    senderEmail = Objects.toString(
                            internetAddress.getAddress(), "");

                    sender = internetAddress.getPersonal();

                    if (sender == null || sender.isBlank()) {
                        sender = senderEmail;
                    }
                } else {
                    sender = addresses[0].toString();
                }
            }

            String subject = message.getSubject();

            if (subject == null) {
                subject = "(Sans objet)";
            }

            Date date = message.getReceivedDate();

            if (date == null) {
                date = message.getSentDate();
            }

            String formattedDate = date == null
                    ? ""
                    : new SimpleDateFormat(
                    "yyyy-MM-dd'T'HH:mm:ssXXX"
            ).format(date);

            return Json.createObjectBuilder()
                    .add("uid", uid)
                    .add("sender", sender)
                    .add("senderEmail", senderEmail)
                    .add("subject", subject)
                    .add("date", formattedDate)
                    .add("body", extractBody(message))
                    .add("unread",
                            !message.isSet(Flags.Flag.SEEN))
                    .build();

        } finally {

            if (inbox != null && inbox.isOpen()) {
                inbox.close(false);
            }

            if (store.isConnected()) {
                store.close();
            }
        }
    }

    // ==========================================
    // SUPPRIMER DES MESSAGES
    // ==========================================

    public int deleteMessages(
            String email,
            String password,
            List<Long> uids
    ) throws Exception {

        if (uids == null || uids.isEmpty()) {
            return 0;
        }

        Store store = connect(email, password);
        Folder inbox = null;

        try {
            inbox = store.getFolder("INBOX");
            inbox.open(Folder.READ_WRITE);

            UIDFolder uidFolder = (UIDFolder) inbox;

            LinkedHashSet<Long> uniqueUids =
                    new LinkedHashSet<>(uids);

            List<Message> messagesToDelete = new ArrayList<>();

            for (Long uid : uniqueUids) {

                if (uid == null || uid <= 0) {
                    continue;
                }

                Message message = uidFolder.getMessageByUID(uid);

                if (message != null) {
                    messagesToDelete.add(message);
                }
            }

            if (messagesToDelete.isEmpty()) {
                return 0;
            }

            Message[] messages = messagesToDelete.toArray(
                    new Message[0]
            );

            inbox.setFlags(
                    messages,
                    new Flags(Flags.Flag.DELETED),
                    true
            );

            int deletedCount = messages.length;

            inbox.close(true);
            inbox = null;

            return deletedCount;

        } finally {

            if (inbox != null && inbox.isOpen()) {
                inbox.close(false);
            }

            if (store.isConnected()) {
                store.close();
            }
        }
    }

    // ==========================================
// ENREGISTRER UN MESSAGE DANS SENT
// ==========================================

public void saveSentMessage(
        String email,
        String password,
        String recipient,
        String subject,
        String content
) throws Exception {

    Store store = connect(email, password);
    Folder sentFolder = null;

    try {
        // Récupérer le dossier Sent de l'utilisateur
        sentFolder = store.getFolder("Sent");

        // Créer le dossier s'il n'existe pas
        if (!sentFolder.exists()) {
            boolean created = sentFolder.create(Folder.HOLDS_MESSAGES);

            if (!created && !sentFolder.exists()) {
                throw new MessagingException(
                        "Impossible de créer le dossier Sent."
                );
            }
        }

        // Ouvrir le dossier en lecture et écriture
        sentFolder.open(Folder.READ_WRITE);

        // Construire une copie du message
        Session session = Session.getInstance(new Properties());
        MimeMessage sentMessage = new MimeMessage(session);

        sentMessage.setFrom(new InternetAddress(email));

        sentMessage.setRecipient(
                Message.RecipientType.TO,
                new InternetAddress(recipient)
        );

        sentMessage.setSubject(subject, "UTF-8");
        sentMessage.setText(content, "UTF-8");
        sentMessage.setSentDate(new Date());

        // Enregistrer le message comme déjà lu
        sentMessage.setFlag(Flags.Flag.SEEN, true);

        sentMessage.saveChanges();

        // Ajouter la copie au dossier IMAP Sent
        sentFolder.appendMessages(new Message[]{sentMessage});

    } finally {

        if (sentFolder != null && sentFolder.isOpen()) {
            sentFolder.close(false);
        }

        if (store.isConnected()) {
            store.close();
        }
    }
}
    public JsonArray getSent(String email, String password) throws Exception {

    Store store = connect(email, password);
    Folder sentFolder = null;

    try {
        sentFolder = store.getFolder("Sent");

        JsonArrayBuilder result = Json.createArrayBuilder();

        if (!sentFolder.exists()) {
            return result.build();
        }

        sentFolder.open(Folder.READ_ONLY);

        UIDFolder uidFolder = (UIDFolder) sentFolder;
        Message[] messages = sentFolder.getMessages();

        int start = Math.max(0, messages.length - MAX_MESSAGES);

        for (int i = messages.length - 1; i >= start; i--) {

            Message message = messages[i];
            long uid = uidFolder.getUID(message);

            String recipient = "";
            Address[] recipients =
                    message.getRecipients(Message.RecipientType.TO);

            if (recipients != null && recipients.length > 0) {
                if (recipients[0] instanceof InternetAddress address) {
                    recipient = Objects.toString(address.getAddress(), "");
                } else {
                    recipient = recipients[0].toString();
                }
            }

            String subject = message.getSubject();

            if (subject == null) {
                subject = "(Sans objet)";
            }

            Date date = message.getSentDate();

            if (date == null) {
                date = message.getReceivedDate();
            }

            String formattedDate = date == null
                    ? ""
                    : new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ssXXX")
                            .format(date);

            String preview = extractBody(message);

            if (preview.length() > 150) {
                preview = preview.substring(0, 150) + "...";
            }

            result.add(Json.createObjectBuilder()
                    .add("uid", uid)
                    .add("sender", recipient)
                    .add("senderEmail", recipient)
                    .add("subject", subject)
                    .add("preview", preview)
                    .add("date", formattedDate)
                    .add("unread", false));
        }

        return result.build();

    } finally {

        if (sentFolder != null && sentFolder.isOpen()) {
            sentFolder.close(false);
        }

        if (store.isConnected()) {
            store.close();
        }
    }
}


private String extractBody(Part part) throws Exception {

        if (Part.ATTACHMENT.equalsIgnoreCase(
                part.getDisposition())) {
            return "";
        }

        if (part.isMimeType("text/plain")) {

            Object content = part.getContent();

            return content instanceof String
                    ? (String) content
                    : "";
        }

        if (part.isMimeType("text/html")) {

            Object content = part.getContent();

            if (content instanceof String) {
                return stripHtml((String) content);
            }

            return "";
        }

        if (part.isMimeType("multipart/*")) {

            Multipart multipart = (Multipart) part.getContent();

            String htmlFallback = "";

            for (int i = 0; i < multipart.getCount(); i++) {

                BodyPart bodyPart = multipart.getBodyPart(i);

                if (Part.ATTACHMENT.equalsIgnoreCase(
                        bodyPart.getDisposition())) {
                    continue;
                }

                String text = extractBody(bodyPart);

                if (bodyPart.isMimeType("text/plain")
                        || bodyPart.isMimeType(
                        "multipart/alternative")) {

                    if (!text.isBlank()) {
                        return text;
                    }
                }

                if (!text.isBlank()) {
                    htmlFallback = text;
                }
            }

            return htmlFallback;
        }

        return "";
    }

    // ==========================================
    // NETTOYER LE HTML
    // ==========================================

    private String stripHtml(String html) {

        return html
                .replaceAll(
                        "(?is)<(script|style)[^>]*>.*?</\\1>",
                        " "
                )
                .replaceAll("<[^>]*>", " ")
                .replace("&nbsp;", " ")
                .replace("&amp;", "&")
                .replace("&lt;", "<")
                .replace("&gt;", ">")
                .replace("&quot;", "\"")
                .replaceAll("\\s+", " ")
                .trim();
    }
}
