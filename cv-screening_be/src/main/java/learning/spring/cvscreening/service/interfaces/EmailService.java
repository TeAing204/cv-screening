package learning.spring.cvscreening.service.interfaces;

public interface EmailService {
    void sendPasswordResetEmail(String to, String token);
    void sendVerificationEmail(String to, String otpCode);
    void sendNewAccountEmail(String to, String username, String temporaryPassword);
    void sendCandidateEmail(String to, String subject, String htmlBody);
    String renderTemplate(String body, String candidateName, String jobTitle);
}
