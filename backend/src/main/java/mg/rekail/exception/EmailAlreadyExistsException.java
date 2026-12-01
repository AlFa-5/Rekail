package mg.rekail.exception;

public class EmailAlreadyExistsException extends RuntimeException {

    private final String errorCode;

    public EmailAlreadyExistsException(String message) {
        this(message, "EMAIL_ALREADY_EXISTS");
    }

    public EmailAlreadyExistsException(String message, String errorCode) {
        super(message);
        this.errorCode = errorCode;
    }

    public String getErrorCode() {
        return errorCode;
    }
}