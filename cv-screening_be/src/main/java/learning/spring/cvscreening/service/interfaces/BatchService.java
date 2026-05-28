package learning.spring.cvscreening.service.interfaces;

import learning.spring.cvscreening.model.Batch;
import learning.spring.cvscreening.model.CvFile;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;

public interface BatchService {
    Batch createBatch(Long jobId);
    Batch getBatchById(Long batchId);
    List<Batch> getByJobId(Long jobId);
    CvFile uploadFile(Long batchId, MultipartFile file) throws IOException;
    void processHybridPipeline(Long batchId);
    void processSingleCvPipeline(Long cvFileId);
}
