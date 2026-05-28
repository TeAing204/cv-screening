package learning.spring.cvscreening.repository;

import learning.spring.cvscreening.model.EmailTemplate;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface EmailTemplateRepository extends JpaRepository<EmailTemplate, Long> {
    // Tenant-scoped
    List<EmailTemplate> findByOrganizationOrganizationId(Long orgId);
}
