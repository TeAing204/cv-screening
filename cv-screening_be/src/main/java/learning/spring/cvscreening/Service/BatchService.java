package learning.spring.cvscreening.Service;

import learning.spring.cvscreening.Repositories.JobRepository;
import learning.spring.cvscreening.model.Batch;
import learning.spring.cvscreening.model.CvFile;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;

public interface BatchService {
    Batch createBatch(Long jobId, JobRepository jobRepository);
    Batch getBatchById(Long batchId);
    List<Batch> getByJobId(Long jobId);
    CvFile uploadFile(Long batchId, MultipartFile file) throws IOException;
    void processHybridPipeline(Long batchId);
}
