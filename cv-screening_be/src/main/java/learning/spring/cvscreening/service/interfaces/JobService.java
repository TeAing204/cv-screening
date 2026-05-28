package learning.spring.cvscreening.service.interfaces;

import learning.spring.cvscreening.payload.JobDTO;
import learning.spring.cvscreening.payload.JobResponse;

public interface JobService {
    JobDTO createJob(JobDTO jobDTO);
    JobResponse getAllJobs(Integer pageNumber, Integer pageSize, String sortBy, String sortOrder);
    JobDTO getJobById(Long jobId);
    JobDTO updateJob(Long jobId, JobDTO jobDTO);
    JobDTO deleteJob(Long jobId);
    JobResponse getTrashJobs();
    JobDTO restoreJob(Long jobId);
    JobDTO updateJobStatus(Long jobId, String status);
    JobDTO updateJobQuota(Long jobId, Integer targetQuota);
    JobDTO cloneJob(Long jobId);
    void hardDeleteJob(Long jobId);

    // Public portal methods (không cần auth)
    JobResponse getPublicJobs(Integer pageNumber, Integer pageSize, String department, String sortBy, String sortOrder);
    JobDTO getPublicJobById(Long jobId);
}
