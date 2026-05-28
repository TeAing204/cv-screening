package learning.spring.cvscreening.service.interfaces;

import learning.spring.cvscreening.payload.EmailTemplateDTO;
import learning.spring.cvscreening.payload.SendEmailRequest;
import learning.spring.cvscreening.model.Organization;

import java.util.List;

public interface EmailTemplateService {
    List<EmailTemplateDTO> getAllTemplates();
    EmailTemplateDTO getTemplateById(Long id);
    int sendBulkEmail(SendEmailRequest request, Long jobId);
    void seedTemplatesForOrganization(Organization org);
}
