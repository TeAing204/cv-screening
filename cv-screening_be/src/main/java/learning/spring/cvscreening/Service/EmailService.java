package learning.spring.cvscreening.Service;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

@Service
public class EmailService {

    @Autowired
    private JavaMailSender mailSender;

    @Value("${spring.mail.username}")
    private String fromEmail;

    @Value("${frontend.url}")
    private String frontendUrl;

    @Value("${app.name}")
    private String appName;

    /**
     * Gửi email reset password với link chứa token
     */
    public void sendPasswordResetEmail(String to, String token) {
        String resetLink = frontendUrl + "reset-password?token=" + token;
        String subject = appName + " - Đặt lại mật khẩu";
        String html = buildPasswordResetHtml(resetLink);
        sendHtmlEmail(to, subject, html);
    }

    /**
     * Gửi email xác nhận tài khoản với link chứa verification token
     */
    public void sendVerificationEmail(String to, String token) {
        String verifyLink = frontendUrl + "verify-email?token=" + token;
        String subject = appName + " - Xác nhận tài khoản";
        String html = buildVerificationHtml(verifyLink);
        sendHtmlEmail(to, subject, html);
    }

    /**
     * Gửi email cho ứng viên với subject và body HTML đã render
     */
    public void sendCandidateEmail(String to, String subject, String htmlBody) {
        sendHtmlEmail(to, subject, htmlBody);
    }

    /**
     * Thay placeholder trong template body bằng giá trị thực
     */
    public String renderTemplate(String body, String candidateName, String jobTitle) {
        return body
                .replace("{candidateName}", candidateName != null ? candidateName : "Ứng viên")
                .replace("{jobTitle}", jobTitle != null ? jobTitle : "Vị trí tuyển dụng")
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
            throw new RuntimeException("Không thể gửi email: " + e.getMessage(), e);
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
                <h1 style="margin:0;color:#ffffff;font-size:22px;font-weight:800;letter-spacing:-0.5px;">🔐 Đặt lại mật khẩu</h1>
              </td></tr>
              <!-- Body -->
              <tr><td style="padding:32px 40px;">
                <p style="color:#334155;font-size:15px;line-height:1.7;margin:0 0 20px;">
                  Xin chào,<br><br>
                  Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản của bạn. Nhấn nút bên dưới để tạo mật khẩu mới:
                </p>
                <table width="100%%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:8px 0 24px;">
                  <a href="%s" style="display:inline-block;background:#137fec;color:#ffffff;text-decoration:none;font-weight:700;font-size:15px;padding:14px 36px;border-radius:12px;box-shadow:0 4px 12px rgba(19,127,236,0.3);">
                    Đặt lại mật khẩu
                  </a>
                </td></tr></table>
                <p style="color:#94a3b8;font-size:13px;line-height:1.6;margin:0;">
                  ⏰ Link này sẽ hết hạn sau <strong>30 phút</strong>.<br>
                  Nếu bạn không yêu cầu đặt lại mật khẩu, hãy bỏ qua email này.
                </p>
              </td></tr>
              <!-- Footer -->
              <tr><td style="background:#f8fafc;padding:20px 40px;text-align:center;border-top:1px solid #e2e8f0;">
                <p style="margin:0;color:#94a3b8;font-size:12px;">© 2026 ATS AI — CV Screening System</p>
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
                <h1 style="margin:0;color:#ffffff;font-size:22px;font-weight:800;letter-spacing:-0.5px;">✅ Xác nhận tài khoản</h1>
              </td></tr>
              <!-- Body -->
              <tr><td style="padding:32px 40px;">
                <p style="color:#334155;font-size:15px;line-height:1.7;margin:0 0 20px;">
                  Xin chào,<br><br>
                  Tài khoản của bạn đã được tạo trên hệ thống <strong>ATS AI</strong>. Vui lòng nhấn nút bên dưới để xác nhận email và kích hoạt tài khoản:
                </p>
                <table width="100%%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:8px 0 24px;">
                  <a href="%s" style="display:inline-block;background:#10b981;color:#ffffff;text-decoration:none;font-weight:700;font-size:15px;padding:14px 36px;border-radius:12px;box-shadow:0 4px 12px rgba(16,185,129,0.3);">
                    Xác nhận tài khoản
                  </a>
                </td></tr></table>
                <p style="color:#94a3b8;font-size:13px;line-height:1.6;margin:0;">
                  Nếu bạn không phải là người tạo tài khoản này, hãy bỏ qua email này.
                </p>
              </td></tr>
              <!-- Footer -->
              <tr><td style="background:#f8fafc;padding:20px 40px;text-align:center;border-top:1px solid #e2e8f0;">
                <p style="margin:0;color:#94a3b8;font-size:12px;">© 2026 ATS AI — CV Screening System</p>
              </td></tr>
            </table>
            </td></tr></table>
            </body>
            </html>
            """.formatted(verifyLink);
    }
}
