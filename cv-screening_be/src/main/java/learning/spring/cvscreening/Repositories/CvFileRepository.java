package learning.spring.cvscreening.Repositories;

import learning.spring.cvscreening.model.CvFile;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CvFileRepository extends JpaRepository<CvFile, Long> {
    List<CvFile> findByBatchBatchId(Long batchId);
    void deleteByBatchBatchIdIn(List<Long> batchIds);
}
