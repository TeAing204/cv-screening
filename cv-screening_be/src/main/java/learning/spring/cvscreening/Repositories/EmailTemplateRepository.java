package learning.spring.cvscreening.Repositories;

import learning.spring.cvscreening.model.EmailTemplate;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EmailTemplateRepository extends JpaRepository<EmailTemplate, Long> {
}
