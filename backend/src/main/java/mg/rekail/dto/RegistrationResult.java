
package mg.rekail.dto;

public class RegistrationResult {

    private final long userId;
    private final String email;

    public RegistrationResult(long userId, String email) {
        this.userId = userId;
        this.email = email;
    }

    public long getUserId() {
        return userId;
    }

    public String getEmail() {
        return email;
    }
}
