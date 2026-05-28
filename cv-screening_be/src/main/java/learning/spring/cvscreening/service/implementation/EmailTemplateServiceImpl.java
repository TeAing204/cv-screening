package learning.spring.cvscreening.service.implementation;

import learning.spring.cvscreening.service.interfaces.EmailService;
import learning.spring.cvscreening.service.interfaces.EmailTemplateService;

import jakarta.annotation.PostConstruct;
import learning.spring.cvscreening.payload.EmailTemplateDTO;
import learning.spring.cvscreening.payload.SendEmailRequest;
import learning.spring.cvscreening.repository.CandidateRepository;
import learning.spring.cvscreening.repository.EmailTemplateRepository;
import learning.spring.cvscreening.repository.JobRepository;
import learning.spring.cvscreening.repository.OrganizationRepository;
import learning.spring.cvscreening.model.*;
import learning.spring.cvscreening.security.TenantContext;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class EmailTemplateServiceImpl implements EmailTemplateService {

    private static final Logger log = LoggerFactory.getLogger(EmailTemplateService.class);

    @Autowired
    private EmailTemplateRepository templateRepository;

    @Autowired
    private CandidateRepository candidateRepository;

    @Autowired
    private JobRepository jobRepository;

    @Autowired
    private EmailService emailService;

    @Autowired
    private OrganizationRepository organizationRepository;

    @Override
    public List<EmailTemplateDTO> getAllTemplates() {
        Long orgId = TenantContext.getCurrentOrganizationId();
        List<EmailTemplate> templates = orgId != null
                ? templateRepository.findByOrganizationOrganizationId(orgId)
                : templateRepository.findAll();
        return templates.stream()
                .map(this::toDTO)
                .collect(Collectors.toList());
    }

    @Override
    public EmailTemplateDTO getTemplateById(Long id) {
        EmailTemplate template = templateRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy mẫu thư với ID: " + id));
        return toDTO(template);
    }

    /**
     * Gửi email hàng loạt cho danh sách ứng viên
     */
    @Override
    public int sendBulkEmail(SendEmailRequest request, Long jobId) {
        EmailTemplate template = templateRepository.findById(request.getTemplateId())
                .orElseThrow(() -> new RuntimeException("Không tìm thấy mẫu thư"));

        Job job = jobRepository.findById(jobId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy vị trí tuyển dụng"));

        String subject = (request.getCustomSubject() != null && !request.getCustomSubject().isBlank())
                ? request.getCustomSubject()
                : template.getSubject();

        String bodyTemplate = (request.getCustomBody() != null && !request.getCustomBody().isBlank())
                ? request.getCustomBody()
                : template.getBody();

        List<Candidate> candidates = candidateRepository.findAllById(request.getCandidateIds());
        int sentCount = 0;

        for (Candidate candidate : candidates) {
            if (candidate.getEmail() == null || candidate.getEmail().isBlank()) {
                log.warn("Bỏ qua ứng viên {} - không có email", candidate.getDisplayName());
                continue;
            }
            try {
                String renderedSubject = emailService.renderTemplate(subject, candidate.getDisplayName(), job.getTitle());
                String renderedBody = emailService.renderTemplate(bodyTemplate, candidate.getDisplayName(), job.getTitle());
                String fullHtml = wrapInEmailLayout(renderedBody, renderedSubject);
                emailService.sendCandidateEmail(candidate.getEmail(), renderedSubject, fullHtml);
                sentCount++;
                log.info("Đã gửi email cho {} ({})", candidate.getDisplayName(), candidate.getEmail());
            } catch (Exception e) {
                log.error("Lỗi gửi email cho {} ({}) : {}", candidate.getDisplayName(), candidate.getEmail(), e.getMessage());
            }
        }
        return sentCount;
    }

    private EmailTemplateDTO toDTO(EmailTemplate t) {
        return new EmailTemplateDTO(
                t.getTemplateId(),
                t.getName(),
                t.getSubject(),
                t.getBody(),
                t.getType().name()
        );
    }

    /**
     * Bọc body email trong layout HTML đẹp (cùng style với reset password / verify email)
     */
    private String wrapInEmailLayout(String body, String title) {
        return """
            <!DOCTYPE html>
            <html>
            <body style="margin:0;padding:0;background:#f6f7f8;font-family:'Segoe UI',Arial,sans-serif;">
            <table width="100%%" cellpadding="0" cellspacing="0" style="background:#f6f7f8;padding:40px 0;">
            <tr><td align="center">
            <table width="560" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.08);">
              <!-- Header -->
              <tr><td style="background:linear-gradient(135deg,#137fec,#0d5bbd);padding:32px 40px;text-align:center;">
                <h1 style="margin:0;color:#ffffff;font-size:22px;font-weight:800;letter-spacing:-0.5px;">%s</h1>
              </td></tr>
              <!-- Body -->
              <tr><td style="padding:32px 40px;">
                <div style="color:#334155;font-size:15px;line-height:1.8;">
                  %s
                </div>
              </td></tr>
              <!-- Footer -->
              <tr><td style="background:#f8fafc;padding:20px 40px;text-align:center;border-top:1px solid #e2e8f0;">
                <p style="margin:0;color:#94a3b8;font-size:12px;">© 2026 ATS AI — CV Screening System</p>
              </td></tr>
            </table>
            </td></tr></table>
            </body>
            </html>
            """.formatted(title, body);
    }

    // =================== Seed Default Templates ===================

    @PostConstruct
    public void seedDefaultTemplates() {
        if (templateRepository.count() > 0) return;
        log.info("Seeding default email templates...");

        // Lấy Organization mặc định để gắn vào templates
        Organization defaultOrg = organizationRepository.findBySlug("default").orElse(null);
        if (defaultOrg == null) {
            log.warn("Chưa có Organization mặc định, bỏ qua seed templates");
            return;
        }

        seedTemplatesForOrganization(defaultOrg);
    }

    @Override
    public void seedTemplatesForOrganization(Organization org) {
        if (org == null) return;
        log.info("Seeding default email templates for organization: {}", org.getName());

        List<EmailTemplate> defaults = new ArrayList<>();

        // 1. Test kỹ thuật
        EmailTemplate techTest = new EmailTemplate();
        techTest.setOrganization(org);
        techTest.setName("Mời Test Kỹ thuật");
        techTest.setSubject("[{companyName}] Thư mời làm bài test kỹ thuật - Vị trí {jobTitle}");
        techTest.setType(EmailTemplateType.TECHNICAL_TEST);
        techTest.setBody("""
            <p>Xin chào <strong>{candidateName}</strong>,</p>
            <p>Cảm ơn bạn đã ứng tuyển vị trí <strong>{jobTitle}</strong> tại <strong>{companyName}</strong>.</p>
            <p>Sau khi xem xét hồ sơ của bạn, chúng tôi rất ấn tượng và muốn mời bạn tham gia <strong>bài test kỹ thuật online</strong> như bước tiếp theo trong quy trình tuyển dụng.</p>
            <p><strong>📋 Thông tin chi tiết:</strong></p>
            <ul style="color:#334155;">
              <li>Thời gian: 60 - 90 phút</li>
              <li>Hình thức: Làm bài online</li>
              <li>Hạn nộp: Trong vòng 3 ngày kể từ khi nhận email</li>
            </ul>
            <p>Link bài test và hướng dẫn chi tiết sẽ được gửi trong email tiếp theo.</p>
            <p>Nếu bạn có bất kỳ câu hỏi nào, đừng ngại liên hệ với chúng tôi.</p>
            <p>Trân trọng,<br/><strong>Đội ngũ Tuyển dụng {companyName}</strong></p>
            """);
        defaults.add(techTest);

        // 2. Phỏng vấn
        EmailTemplate interview = new EmailTemplate();
        interview.setOrganization(org);
        interview.setName("Mời Phỏng vấn");
        interview.setSubject("[{companyName}] Thư mời phỏng vấn - Vị trí {jobTitle}");
        interview.setType(EmailTemplateType.INTERVIEW);
        interview.setBody("""
            <p>Xin chào <strong>{candidateName}</strong>,</p>
            <p>Chúng tôi rất vui thông báo rằng hồ sơ của bạn đã vượt qua vòng sàng lọc cho vị trí <strong>{jobTitle}</strong> tại <strong>{companyName}</strong>.</p>
            <p>Chúng tôi muốn mời bạn tham gia <strong>buổi phỏng vấn</strong> với đội ngũ tuyển dụng:</p>
            <p><strong>📅 Thông tin phỏng vấn:</strong></p>
            <ul style="color:#334155;">
              <li>Thời gian: [Vui lòng cập nhật]</li>
              <li>Hình thức: Online qua Google Meet / Zoom</li>
              <li>Thời lượng: 30 - 45 phút</li>
            </ul>
            <p>Vui lòng xác nhận tham gia bằng cách phản hồi email này.</p>
            <p>Trân trọng,<br/><strong>Đội ngũ Tuyển dụng {companyName}</strong></p>
            """);
        defaults.add(interview);

        // 3. Phỏng vấn Văn hóa
        EmailTemplate cultureFit = new EmailTemplate();
        cultureFit.setOrganization(org);
        cultureFit.setName("Phỏng vấn Đánh giá Văn hóa");
        cultureFit.setSubject("[{companyName}] Phỏng vấn đánh giá mức độ phù hợp - {jobTitle}");
        cultureFit.setType(EmailTemplateType.CULTURE_FIT);
        cultureFit.setBody("""
            <p>Xin chào <strong>{candidateName}</strong>,</p>
            <p>Chúc mừng bạn đã hoàn thành xuất sắc vòng phỏng vấn kỹ thuật cho vị trí <strong>{jobTitle}</strong>!</p>
            <p>Bước tiếp theo, chúng tôi muốn mời bạn tham gia buổi <strong>phỏng vấn đánh giá mức độ phù hợp văn hóa</strong> với team:</p>
            <p><strong>🤝 Thông tin:</strong></p>
            <ul style="color:#334155;">
              <li>Thời gian: [Vui lòng cập nhật]</li>
              <li>Người phỏng vấn: Team Lead / Manager</li>
              <li>Thời lượng: 30 phút</li>
            </ul>
            <p>Buổi trò chuyện này giúp cả hai bên hiểu rõ hơn về môi trường làm việc và sự phù hợp lẫn nhau.</p>
            <p>Trân trọng,<br/><strong>Đội ngũ Tuyển dụng {companyName}</strong></p>
            """);
        defaults.add(cultureFit);

        // 4. Vòng cuối
        EmailTemplate finalRound = new EmailTemplate();
        finalRound.setOrganization(org);
        finalRound.setName("Phỏng vấn Vòng cuối");
        finalRound.setSubject("[{companyName}] Thư mời phỏng vấn vòng cuối - {jobTitle}");
        finalRound.setType(EmailTemplateType.FINAL_ROUND);
        finalRound.setBody("""
            <p>Xin chào <strong>{candidateName}</strong>,</p>
            <p>Thay mặt <strong>{companyName}</strong>, chúng tôi xin chúc mừng bạn đã vượt qua các vòng trước đó xuất sắc!</p>
            <p>Chúng tôi trân trọng mời bạn tham gia <strong>phỏng vấn vòng cuối</strong> cho vị trí <strong>{jobTitle}</strong>:</p>
            <p><strong>🏢 Thông tin:</strong></p>
            <ul style="color:#334155;">
              <li>Thời gian: [Vui lòng cập nhật]</li>
              <li>Địa điểm: Văn phòng {companyName}</li>
              <li>Người phỏng vấn: Ban Giám đốc</li>
              <li>Thời lượng: 45 - 60 phút</li>
            </ul>
            <p>Vui lòng mang theo CMND/CCCD và các giấy tờ liên quan.</p>
            <p>Chúng tôi rất mong được gặp bạn!</p>
            <p>Trân trọng,<br/><strong>Đội ngũ Tuyển dụng {companyName}</strong></p>
            """);
        defaults.add(finalRound);

        templateRepository.saveAll(defaults);
        log.info("Đã tạo {} mẫu thư email mặc định cho {}", defaults.size(), org.getName());
    }
}
