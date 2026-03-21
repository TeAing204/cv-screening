package learning.spring.cvscreening.Repositories;

import learning.spring.cvscreening.model.Batch;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface BatchRepository extends JpaRepository<Batch, Long> {
    List<Batch> findByJobJobId(Long jobId);
    List<Batch> findTop10ByOrderByCreatedAtDesc();
}
