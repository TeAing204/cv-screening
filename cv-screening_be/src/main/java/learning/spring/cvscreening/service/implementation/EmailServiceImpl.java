package learning.spring.cvscreening.service.implementation;

import learning.spring.cvscreening.service.interfaces.EmailService;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

@Service
public class EmailServiceImpl implements EmailService {

    @Autowired
    private JavaMailSender mailSender;

    @Value("${spring.mail.username}")
    private String fromEmail;

    @Value("${frontend.url}")
    private String frontendUrl;

    @Value("${app.name}")
    private String appName;

    /**
     * Gá»­i email reset password vá»›i link chá»©a token
     */
    @Override
    public void sendPasswordResetEmail(String to, String token) {
        String resetLink = frontendUrl + "reset-password?token=" + token;
        String subject = appName + " - Äáº·t láº¡i máº­t kháº©u";
        String html = buildPasswordResetHtml(resetLink);
        sendHtmlEmail(to, subject, html);
    }

    /**
     * Gá»­i email xÃ¡c nháº­n tÃ i khoáº£n vá»›i link chá»©a verification token
     */
    @Override
    public void sendVerificationEmail(String to, String token) {
        String verifyLink = frontendUrl + "verify-email?token=" + token;
        String subject = appName + " - XÃ¡c nháº­n tÃ i khoáº£n";
        String html = buildVerificationHtml(verifyLink);
        sendHtmlEmail(to, subject, html);
    }

    /**
     * Gá»­i email cho á»©ng viÃªn vá»›i subject vÃ  body HTML Ä‘Ã£ render
     */
    @Override
    public void sendCandidateEmail(String to, String subject, String htmlBody) {
        sendHtmlEmail(to, subject, htmlBody);
    }

    /**
     * Thay placeholder trong template body báº±ng giÃ¡ trá»‹ thá»±c
     */
    @Override
    public String renderTemplate(String body, String candidateName, String jobTitle) {
        return body
                .replace("{candidateName}", candidateName != null ? candidateName : "á»¨ng viÃªn")
                .replace("{jobTitle}", jobTitle != null ? jobTitle : "Vá»‹ trÃ­ tuyá»ƒn dá»¥ng")
                .replace("{companyName}", appName != null ? appName : "ATS AI");
    }

    private void sendHtmlEmail(String to, String subject, String html) {
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            helper.setFrom(fromEmail);
            helper.setTo(to);
            helper.setSubject(subject);
            helper.setText(html, true);
            mailSender.send(message);
        } catch (MessagingException e) {
            throw new RuntimeException("KhÃ´ng thá»ƒ gá»­i email: " + e.getMessage(), e);
        }
    }

    private String buildPasswordResetHtml(String resetLink) {
        return """
            <!DOCTYPE html>
            <html>
            <body style="margin:0;padding:0;background:#f6f7f8;font-family:'Segoe UI',Arial,sans-serif;">
            <table width="100%%" cellpadding="0" cellspacing="0" style="background:#f6f7f8;padding:40px 0;">
            <tr><td align="center">
            <table width="480" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.08);">
              <!-- Header -->
              <tr><td style="background:linear-gradient(135deg,#137fec,#0d5bbd);padding:32px 40px;text-align:center;">
                <h1 style="margin:0;color:#ffffff;font-size:22px;font-weight:800;letter-spacing:-0.5px;">ðŸ” Äáº·t láº¡i máº­t kháº©u</h1>
              </td></tr>
              <!-- Body -->
              <tr><td style="padding:32px 40px;">
                <p style="color:#334155;font-size:15px;line-height:1.7;margin:0 0 20px;">
                  Xin chÃ o,<br><br>
                  ChÃºng tÃ´i nháº­n Ä‘Æ°á»£c yÃªu cáº§u Ä‘áº·t láº¡i máº­t kháº©u cho tÃ i khoáº£n cá»§a báº¡n. Nháº¥n nÃºt bÃªn dÆ°á»›i Ä‘á»ƒ táº¡o máº­t kháº©u má»›i:
                </p>
                <table width="100%%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:8px 0 24px;">
                  <a href="%s" style="display:inline-block;background:#137fec;color:#ffffff;text-decoration:none;font-weight:700;font-size:15px;padding:14px 36px;border-radius:12px;box-shadow:0 4px 12px rgba(19,127,236,0.3);">
                    Äáº·t láº¡i máº­t kháº©u
                  </a>
                </td></tr></table>
                <p style="color:#94a3b8;font-size:13px;line-height:1.6;margin:0;">
                  â° Link nÃ y sáº½ háº¿t háº¡n sau <strong>30 phÃºt</strong>.<br>
                  Náº¿u báº¡n khÃ´ng yÃªu cáº§u Ä‘áº·t láº¡i máº­t kháº©u, hÃ£y bá» qua email nÃ y.
                </p>
              </td></tr>
              <!-- Footer -->
              <tr><td style="background:#f8fafc;padding:20px 40px;text-align:center;border-top:1px solid #e2e8f0;">
                <p style="margin:0;color:#94a3b8;font-size:12px;">Â© 2026 ATS AI â€” CV Screening System</p>
              </td></tr>
            </table>
            </td></tr></table>
            </body>
            </html>
            """.formatted(resetLink);
    }

    private String buildVerificationHtml(String verifyLink) {
        return """
            <!DOCTYPE html>
            <html>
            <body style="margin:0;padding:0;background:#f6f7f8;font-family:'Segoe UI',Arial,sans-serif;">
            <table width="100%%" cellpadding="0" cellspacing="0" style="background:#f6f7f8;padding:40px 0;">
            <tr><td align="center">
            <table width="480" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.08);">
              <!-- Header -->
              <tr><td style="background:linear-gradient(135deg,#10b981,#059669);padding:32px 40px;text-align:center;">
                <h1 style="margin:0;color:#ffffff;font-size:22px;font-weight:800;letter-spacing:-0.5px;">âœ… XÃ¡c nháº­n tÃ i khoáº£n</h1>
              </td></tr>
              <!-- Body -->
              <tr><td style="padding:32px 40px;">
                <p style="color:#334155;font-size:15px;line-height:1.7;margin:0 0 20px;">
                  Xin chÃ o,<br><br>
                  TÃ i khoáº£n cá»§a báº¡n Ä‘Ã£ Ä‘Æ°á»£c táº¡o trÃªn há»‡ thá»‘ng <strong>ATS AI</strong>. Vui lÃ²ng nháº¥n nÃºt bÃªn dÆ°á»›i Ä‘á»ƒ xÃ¡c nháº­n email vÃ  kÃ­ch hoáº¡t tÃ i khoáº£n:
                </p>
                <table width="100%%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:8px 0 24px;">
                  <a href="%s" style="display:inline-block;background:#10b981;color:#ffffff;text-decoration:none;font-weight:700;font-size:15px;padding:14px 36px;border-radius:12px;box-shadow:0 4px 12px rgba(16,185,129,0.3);">
                    XÃ¡c nháº­n tÃ i khoáº£n
                  </a>
                </td></tr></table>
                <p style="color:#94a3b8;font-size:13px;line-height:1.6;margin:0;">
                  Náº¿u báº¡n khÃ´ng pháº£i lÃ  ngÆ°á»i táº¡o tÃ i khoáº£n nÃ y, hÃ£y bá» qua email nÃ y.
                </p>
              </td></tr>
              <!-- Footer -->
              <tr><td style="background:#f8fafc;padding:20px 40px;text-align:center;border-top:1px solid #e2e8f0;">
                <p style="margin:0;color:#94a3b8;font-size:12px;">Â© 2026 ATS AI â€” CV Screening System</p>
              </td></tr>
            </table>
            </td></tr></table>
            </body>
            </html>
            """.formatted(verifyLink);
    }
}
