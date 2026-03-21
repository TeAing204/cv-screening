package learning.spring.cvscreening.Controller;

import learning.spring.cvscreening.Payload.EmailTemplateDTO;
import learning.spring.cvscreening.Payload.SendEmailRequest;
import learning.spring.cvscreening.Service.EmailTemplateService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
public class EmailController {

    @Autowired
    private EmailTemplateService emailTemplateService;

    @GetMapping("/email-templates")
    public ResponseEntity<List<EmailTemplateDTO>> getTemplates() {
        return ResponseEntity.ok(emailTemplateService.getAllTemplates());
    }

    @GetMapping("/email-templates/{id}")
    public ResponseEntity<EmailTemplateDTO> getTemplate(@PathVariable Long id) {
        return ResponseEntity.ok(emailTemplateService.getTemplateById(id));
    }

    @PostMapping("/jobs/{jobId}/send-email")
    public ResponseEntity<?> sendBulkEmail(
            @PathVariable Long jobId,
            @RequestBody SendEmailRequest request) {
        try {
            int sentCount = emailTemplateService.sendBulkEmail(request, jobId);
            return ResponseEntity.ok(Map.of(
                    "message", "Đã gửi thành công " + sentCount + " email",
                    "sentCount", sentCount
            ));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", e.getMessage()));
        }
    }
}
