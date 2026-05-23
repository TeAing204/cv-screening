package learning.spring.cvscreening.service.implementation;

import learning.spring.cvscreening.service.interfaces.EmailService;
import learning.spring.cvscreening.service.interfaces.EmailTemplateService;

import jakarta.annotation.PostConstruct;
import learning.spring.cvscreening.payload.EmailTemplateDTO;
import learning.spring.cvscreening.payload.SendEmailRequest;
import learning.spring.cvscreening.repository.CandidateRepository;
import learning.spring.cvscreening.repository.EmailTemplateRepository;
import learning.spring.cvscreening.repository.JobRepository;
import learning.spring.cvscreening.model.Candidate;
import learning.spring.cvscreening.model.EmailTemplate;
import learning.spring.cvscreening.model.EmailTemplateType;
import learning.spring.cvscreening.model.Job;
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

    @Override
    public List<EmailTemplateDTO> getAllTemplates() {
        return templateRepository.findAll().stream()
                .map(this::toDTO)
                .collect(Collectors.toList());
    }

    @Override
    public EmailTemplateDTO getTemplateById(Long id) {
        EmailTemplate template = templateRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("KhÃ´ng tÃ¬m tháº¥y máº«u thÆ° vá»›i ID: " + id));
        return toDTO(template);
    }

    /**
     * Gá»­i email hÃ ng loáº¡t cho danh sÃ¡ch á»©ng viÃªn
     */
    @Override
    public int sendBulkEmail(SendEmailRequest request, Long jobId) {
        EmailTemplate template = templateRepository.findById(request.getTemplateId())
                .orElseThrow(() -> new RuntimeException("KhÃ´ng tÃ¬m tháº¥y máº«u thÆ°"));

        Job job = jobRepository.findById(jobId)
                .orElseThrow(() -> new RuntimeException("KhÃ´ng tÃ¬m tháº¥y vá»‹ trÃ­ tuyá»ƒn dá»¥ng"));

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
                log.warn("Bá» qua á»©ng viÃªn {} - khÃ´ng cÃ³ email", candidate.getDisplayName());
                continue;
            }
            try {
                String renderedSubject = emailService.renderTemplate(subject, candidate.getDisplayName(), job.getTitle());
                String renderedBody = emailService.renderTemplate(bodyTemplate, candidate.getDisplayName(), job.getTitle());
                String fullHtml = wrapInEmailLayout(renderedBody, renderedSubject);
                emailService.sendCandidateEmail(candidate.getEmail(), renderedSubject, fullHtml);
                sentCount++;
                log.info("ÄÃ£ gá»­i email cho {} ({})", candidate.getDisplayName(), candidate.getEmail());
            } catch (Exception e) {
                log.error("Lá»—i gá»­i email cho {} ({}) : {}", candidate.getDisplayName(), candidate.getEmail(), e.getMessage());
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
     * Bá»c body email trong layout HTML Ä‘áº¹p (cÃ¹ng style vá»›i reset password / verify email)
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
                <p style="margin:0;color:#94a3b8;font-size:12px;">Â© 2026 ATS AI â€” CV Screening System</p>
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

        List<EmailTemplate> defaults = new ArrayList<>();

        // 1. Test ká»¹ thuáº­t
        EmailTemplate techTest = new EmailTemplate();
        techTest.setName("Má»i Test Ká»¹ thuáº­t");
        techTest.setSubject("[{companyName}] ThÆ° má»i lÃ m bÃ i test ká»¹ thuáº­t - Vá»‹ trÃ­ {jobTitle}");
        techTest.setType(EmailTemplateType.TECHNICAL_TEST);
        techTest.setBody("""
            <p>Xin chÃ o <strong>{candidateName}</strong>,</p>
            <p>Cáº£m Æ¡n báº¡n Ä‘Ã£ á»©ng tuyá»ƒn vá»‹ trÃ­ <strong>{jobTitle}</strong> táº¡i <strong>{companyName}</strong>.</p>
            <p>Sau khi xem xÃ©t há»“ sÆ¡ cá»§a báº¡n, chÃºng tÃ´i ráº¥t áº¥n tÆ°á»£ng vÃ  muá»‘n má»i báº¡n tham gia <strong>bÃ i test ká»¹ thuáº­t online</strong> nhÆ° bÆ°á»›c tiáº¿p theo trong quy trÃ¬nh tuyá»ƒn dá»¥ng.</p>
            <p><strong>ðŸ“‹ ThÃ´ng tin chi tiáº¿t:</strong></p>
            <ul style="color:#334155;">
              <li>Thá»i gian: 60 - 90 phÃºt</li>
              <li>HÃ¬nh thá»©c: LÃ m bÃ i online</li>
              <li>Háº¡n ná»™p: Trong vÃ²ng 3 ngÃ y ká»ƒ tá»« khi nháº­n email</li>
            </ul>
            <p>Link bÃ i test vÃ  hÆ°á»›ng dáº«n chi tiáº¿t sáº½ Ä‘Æ°á»£c gá»­i trong email tiáº¿p theo.</p>
            <p>Náº¿u báº¡n cÃ³ báº¥t ká»³ cÃ¢u há»i nÃ o, Ä‘á»«ng ngáº¡i liÃªn há»‡ vá»›i chÃºng tÃ´i.</p>
            <p>TrÃ¢n trá»ng,<br/><strong>Äá»™i ngÅ© Tuyá»ƒn dá»¥ng {companyName}</strong></p>
            """);
        defaults.add(techTest);

        // 2. Phá»ng váº¥n
        EmailTemplate interview = new EmailTemplate();
        interview.setName("Má»i Phá»ng váº¥n");
        interview.setSubject("[{companyName}] ThÆ° má»i phá»ng váº¥n - Vá»‹ trÃ­ {jobTitle}");
        interview.setType(EmailTemplateType.INTERVIEW);
        interview.setBody("""
            <p>Xin chÃ o <strong>{candidateName}</strong>,</p>
            <p>ChÃºng tÃ´i ráº¥t vui thÃ´ng bÃ¡o ráº±ng há»“ sÆ¡ cá»§a báº¡n Ä‘Ã£ vÆ°á»£t qua vÃ²ng sÃ ng lá»c cho vá»‹ trÃ­ <strong>{jobTitle}</strong> táº¡i <strong>{companyName}</strong>.</p>
            <p>ChÃºng tÃ´i muá»‘n má»i báº¡n tham gia <strong>buá»•i phá»ng váº¥n</strong> vá»›i Ä‘á»™i ngÅ© tuyá»ƒn dá»¥ng:</p>
            <p><strong>ðŸ“… ThÃ´ng tin phá»ng váº¥n:</strong></p>
            <ul style="color:#334155;">
              <li>Thá»i gian: [Vui lÃ²ng cáº­p nháº­t]</li>
              <li>HÃ¬nh thá»©c: Online qua Google Meet / Zoom</li>
              <li>Thá»i lÆ°á»£ng: 30 - 45 phÃºt</li>
            </ul>
            <p>Vui lÃ²ng xÃ¡c nháº­n tham gia báº±ng cÃ¡ch pháº£n há»“i email nÃ y.</p>
            <p>TrÃ¢n trá»ng,<br/><strong>Äá»™i ngÅ© Tuyá»ƒn dá»¥ng {companyName}</strong></p>
            """);
        defaults.add(interview);

        // 3. Phá»ng váº¥n VÄƒn hÃ³a
        EmailTemplate cultureFit = new EmailTemplate();
        cultureFit.setName("Phá»ng váº¥n ÄÃ¡nh giÃ¡ VÄƒn hÃ³a");
        cultureFit.setSubject("[{companyName}] Phá»ng váº¥n Ä‘Ã¡nh giÃ¡ má»©c Ä‘á»™ phÃ¹ há»£p - {jobTitle}");
        cultureFit.setType(EmailTemplateType.CULTURE_FIT);
        cultureFit.setBody("""
            <p>Xin chÃ o <strong>{candidateName}</strong>,</p>
            <p>ChÃºc má»«ng báº¡n Ä‘Ã£ hoÃ n thÃ nh xuáº¥t sáº¯c vÃ²ng phá»ng váº¥n ká»¹ thuáº­t cho vá»‹ trÃ­ <strong>{jobTitle}</strong>!</p>
            <p>BÆ°á»›c tiáº¿p theo, chÃºng tÃ´i muá»‘n má»i báº¡n tham gia buá»•i <strong>phá»ng váº¥n Ä‘Ã¡nh giÃ¡ má»©c Ä‘á»™ phÃ¹ há»£p vÄƒn hÃ³a</strong> vá»›i team:</p>
            <p><strong>ðŸ¤ ThÃ´ng tin:</strong></p>
            <ul style="color:#334155;">
              <li>Thá»i gian: [Vui lÃ²ng cáº­p nháº­t]</li>
              <li>NgÆ°á»i phá»ng váº¥n: Team Lead / Manager</li>
              <li>Thá»i lÆ°á»£ng: 30 phÃºt</li>
            </ul>
            <p>Buá»•i trÃ² chuyá»‡n nÃ y giÃºp cáº£ hai bÃªn hiá»ƒu rÃµ hÆ¡n vá» mÃ´i trÆ°á»ng lÃ m viá»‡c vÃ  sá»± phÃ¹ há»£p láº«n nhau.</p>
            <p>TrÃ¢n trá»ng,<br/><strong>Äá»™i ngÅ© Tuyá»ƒn dá»¥ng {companyName}</strong></p>
            """);
        defaults.add(cultureFit);

        // 4. VÃ²ng cuá»‘i
        EmailTemplate finalRound = new EmailTemplate();
        finalRound.setName("Phá»ng váº¥n VÃ²ng cuá»‘i");
        finalRound.setSubject("[{companyName}] ThÆ° má»i phá»ng váº¥n vÃ²ng cuá»‘i - {jobTitle}");
        finalRound.setType(EmailTemplateType.FINAL_ROUND);
        finalRound.setBody("""
            <p>Xin chÃ o <strong>{candidateName}</strong>,</p>
            <p>Thay máº·t <strong>{companyName}</strong>, chÃºng tÃ´i xin chÃºc má»«ng báº¡n Ä‘Ã£ vÆ°á»£t qua cÃ¡c vÃ²ng trÆ°á»›c Ä‘Ã³ xuáº¥t sáº¯c!</p>
            <p>ChÃºng tÃ´i trÃ¢n trá»ng má»i báº¡n tham gia <strong>phá»ng váº¥n vÃ²ng cuá»‘i</strong> cho vá»‹ trÃ­ <strong>{jobTitle}</strong>:</p>
            <p><strong>ðŸ¢ ThÃ´ng tin:</strong></p>
            <ul style="color:#334155;">
              <li>Thá»i gian: [Vui lÃ²ng cáº­p nháº­t]</li>
              <li>Äá»‹a Ä‘iá»ƒm: VÄƒn phÃ²ng {companyName}</li>
              <li>NgÆ°á»i phá»ng váº¥n: Ban GiÃ¡m Ä‘á»‘c</li>
              <li>Thá»i lÆ°á»£ng: 45 - 60 phÃºt</li>
            </ul>
            <p>Vui lÃ²ng mang theo CMND/CCCD vÃ  cÃ¡c giáº¥y tá» liÃªn quan.</p>
            <p>ChÃºng tÃ´i ráº¥t mong Ä‘Æ°á»£c gáº·p báº¡n!</p>
            <p>TrÃ¢n trá»ng,<br/><strong>Äá»™i ngÅ© Tuyá»ƒn dá»¥ng {companyName}</strong></p>
            """);
        defaults.add(finalRound);

        templateRepository.saveAll(defaults);
        log.info("ÄÃ£ táº¡o {} máº«u thÆ° email máº·c Ä‘á»‹nh", defaults.size());
    }
}
