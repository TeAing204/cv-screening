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
     * Gửi email reset password với link chứa token
     */
    @Override
    public void sendPasswordResetEmail(String to, String token) {
        String resetLink = frontendUrl + "reset-password?token=" + token;
        String subject = appName + " - Đặt lại mật khẩu";
        String html = buildPasswordResetHtml(resetLink);
        sendHtmlEmail(to, subject, html);
    }

    /**
     * Gửi email xác nhận tài khoản với mã OTP 6 số
     */
    @Override
    public void sendVerificationEmail(String to, String otpCode) {
        String subject = appName + " - Mã xác nhận tài khoản";
        String html = buildVerificationOtpHtml(otpCode);
        sendHtmlEmail(to, subject, html);
    }

    /**
     * Gửi email thông báo tạo tài khoản mới (do admin tạo)
     * Kèm thông tin đăng nhập và yêu cầu đổi mật khẩu ngay
     */
    @Override
    public void sendNewAccountEmail(String to, String username, String temporaryPassword) {
        String subject = appName + " - Tài khoản của bạn đã được tạo";
        String html = buildNewAccountHtml(username, temporaryPassword);
        sendHtmlEmail(to, subject, html);
    }

    /**
     * Gửi email cho ứng viên với subject và body HTML đã render
     */
    @Override
    public void sendCandidateEmail(String to, String subject, String htmlBody) {
        sendHtmlEmail(to, subject, htmlBody);
    }

    /**
     * Thay placeholder trong template body bằng giá trị thực
     */
    @Override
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
                <h1 style="margin:0;color:#ffffff;font-size:22px;font-weight:800;letter-spacing:-0.5px;">🔑 Đặt lại mật khẩu</h1>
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
                  ⏳ Link này sẽ hết hạn sau <strong>30 phút</strong>.<br>
                  Nếu bạn không yêu cầu đặt lại mật khẩu, hãy bỏ qua email này.
                </p>
              </td></tr>
              <!-- Footer -->
              <tr><td style="background:#f8fafc;padding:20px 40px;text-align:center;border-top:1px solid #e2e8f0;">
                <p style="margin:0;color:#94a3b8;font-size:12px;">© 2026 RecruitAI — CV Screening System</p>
              </td></tr>
            </table>
            </td></tr></table>
            </body>
            </html>
            """.formatted(resetLink);
    }

    private String buildVerificationOtpHtml(String otpCode) {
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
              <tr><td style="padding:32px 40px;text-align:center;">
                <p style="color:#334155;font-size:15px;line-height:1.7;margin:0 0 24px;text-align:left;">
                  Xin chào,<br><br>
                  Tài khoản của bạn đã được tạo trên hệ thống <strong>RecruitAI</strong>.<br>
                  Vui lòng nhập mã xác nhận bên dưới vào trang web để kích hoạt tài khoản:
                </p>
                <!-- OTP Code Box -->
                <div style="background:#f0fdf4;border:2px dashed #10b981;border-radius:16px;padding:24px 32px;margin:0 0 24px;">
                  <p style="margin:0 0 8px;color:#059669;font-size:13px;font-weight:600;letter-spacing:2px;text-transform:uppercase;">Mã xác nhận của bạn</p>
                  <p style="margin:0;color:#064e3b;font-size:42px;font-weight:900;letter-spacing:12px;font-family:'Courier New',monospace;">%s</p>
                </div>
                <p style="color:#94a3b8;font-size:13px;line-height:1.6;margin:0;text-align:left;">
                  ⏳ Mã này có hiệu lực trong <strong>10 phút</strong>.<br>
                  Nếu bạn không tạo tài khoản này, hãy bỏ qua email này.
                </p>
              </td></tr>
              <!-- Footer -->
              <tr><td style="background:#f8fafc;padding:20px 40px;text-align:center;border-top:1px solid #e2e8f0;">
                <p style="margin:0;color:#94a3b8;font-size:12px;">© 2026 RecruitAI — CV Screening System</p>
              </td></tr>
            </table>
            </td></tr></table>
            </body>
            </html>
            """.formatted(otpCode);
    }

    private String buildNewAccountHtml(String username, String temporaryPassword) {
        return """
            <!DOCTYPE html>
            <html>
            <body style="margin:0;padding:0;background:#f6f7f8;font-family:'Segoe UI',Arial,sans-serif;">
            <table width="100%%" cellpadding="0" cellspacing="0" style="background:#f6f7f8;padding:40px 0;">
            <tr><td align="center">
            <table width="480" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.08);">
              <!-- Header -->
              <tr><td style="background:linear-gradient(135deg,#7c3aed,#4f46e5);padding:32px 40px;text-align:center;">
                <h1 style="margin:0;color:#ffffff;font-size:22px;font-weight:800;letter-spacing:-0.5px;">🎉 Tài khoản đã được tạo</h1>
              </td></tr>
              <!-- Body -->
              <tr><td style="padding:32px 40px;">
                <p style="color:#334155;font-size:15px;line-height:1.7;margin:0 0 24px;">
                  Xin chào, tài khoản <strong>RecruitAI</strong> của bạn đã được tạo bởi quản trị viên.<br>
                  Dưới đây là thông tin đăng nhập của bạn:
                </p>
                <!-- Credentials Box -->
                <div style="background:#f8f7ff;border:2px solid #7c3aed;border-radius:12px;padding:20px 28px;margin:0 0 24px;">
                  <table width="100%%" cellpadding="0" cellspacing="0">
                    <tr>
                      <td style="padding:6px 0;">
                        <span style="color:#6d28d9;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:1px;">Tên đăng nhập</span>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding:0 0 14px;">
                        <span style="color:#1e1b4b;font-size:20px;font-weight:900;font-family:'Courier New',monospace;">%s</span>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding:6px 0;border-top:1px solid #ddd6fe;">
                        <span style="color:#6d28d9;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:1px;">Mật khẩu tạm thời</span>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding:4px 0 0;">
                        <span style="color:#1e1b4b;font-size:20px;font-weight:900;font-family:'Courier New',monospace;">%s</span>
                      </td>
                    </tr>
                  </table>
                </div>
                <div style="background:#fef3c7;border-left:4px solid #f59e0b;border-radius:8px;padding:12px 16px;margin:0 0 20px;">
                  <p style="margin:0;color:#92400e;font-size:13px;line-height:1.6;">
                    ⚠️ <strong>Bắt buộc:</strong> Bạn sẽ được yêu cầu đổi mật khẩu ngay khi đăng nhập lần đầu tiên.
                    Vui lòng không chia sẻ thông tin đăng nhập này với người khác.
                  </p>
                </div>
              </td></tr>
              <!-- Footer -->
              <tr><td style="background:#f8fafc;padding:20px 40px;text-align:center;border-top:1px solid #e2e8f0;">
                <p style="margin:0;color:#94a3b8;font-size:12px;">© 2026 RecruitAI — CV Screening System</p>
              </td></tr>
            </table>
            </td></tr></table>
            </body>
            </html>
            """.formatted(username, temporaryPassword);
    }
}

