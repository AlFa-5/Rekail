package mg.rekail.dto;

public class RegistrationResult {

    private final long userId;
    private final String email;
    private final String verificationToken;

    public RegistrationResult(
            long userId,
            String email,
            String verificationToken
    ) {
        this.userId = userId;
        this.email = email;
        this.verificationToken = verificationToken;
    }

    public long getUserId() {
        return userId;
    }

    public String getEmail() {
        return email;
    }

    public String getVerificationToken() {
        return verificationToken;
    }
}