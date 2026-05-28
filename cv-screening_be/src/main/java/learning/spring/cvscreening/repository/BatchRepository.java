package learning.spring.cvscreening.repository;

import learning.spring.cvscreening.model.Batch;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface BatchRepository extends JpaRepository<Batch, Long> {
    List<Batch> findByJobJobId(Long jobId);
    List<Batch> findTop10ByOrderByCreatedAtDesc();

    // Tenant-scoped
    List<Batch> findTop10ByJobOrganizationOrganizationIdOrderByCreatedAtDesc(Long orgId);
}
