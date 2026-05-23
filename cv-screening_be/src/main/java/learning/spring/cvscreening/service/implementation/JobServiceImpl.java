package learning.spring.cvscreening.service.implementation;

import learning.spring.cvscreening.service.interfaces.JobService;
import learning.spring.cvscreening.payload.JobDTO;
import learning.spring.cvscreening.payload.JobResponse;
import learning.spring.cvscreening.repository.*;
import learning.spring.cvscreening.exception.ResourceNotFoundException;
import learning.spring.cvscreening.model.*;
import org.modelmapper.ModelMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class JobServiceImpl implements JobService {

    @Autowired
    private JobRepository jobRepository;

    @Autowired
    private CandidateRepository candidateRepository;

    @Autowired
    private BatchRepository batchRepository;

    @Autowired
    private CvFileRepository cvFileRepository;

    @Autowired
    private ScoreResultRepository scoreResultRepository;

    @Autowired
    private DecisionRepository decisionRepository;

    @Autowired
    private ModelMapper modelMapper;

    @Override
    public JobDTO createJob(JobDTO jobDTO) {
        Job job = modelMapper.map(jobDTO, Job.class);
        job.setStatus(JobStatus.OPEN);
        job.setDeleted(false);
        job.setShortlistedCount(0);
        job.setCurrentHired(0);
        Job savedJob = jobRepository.save(job);
        return modelMapper.map(savedJob, JobDTO.class);
    }

    private JobDTO toDTO(Job job) {
        JobDTO dto = modelMapper.map(job, JobDTO.class);
        Long count = candidateRepository.countByJobId(job.getJobId());
        dto.setCandidatesCount(count != null ? count : 0L);
        return dto;
    }

    @Override
    public JobResponse getAllJobs(Integer pageNumber, Integer pageSize, String sortBy, String sortOrder) {
        Sort sort = sortOrder.equalsIgnoreCase("asc") ? Sort.by(sortBy).ascending()
                : Sort.by(sortBy).descending();

        Pageable pageable = PageRequest.of(pageNumber, pageSize, sort);
        Page<Job> jobPage = jobRepository.findAll(pageable);

        List<JobDTO> jobDTOs = jobPage.getContent().stream()
                .filter(job -> !job.isDeleted())
                .map(this::toDTO)
                .collect(Collectors.toList());

        JobResponse jobResponse = new JobResponse();
        jobResponse.setContent(jobDTOs);
        jobResponse.setPageNumber(jobPage.getNumber());
        jobResponse.setPageSize(jobPage.getSize());
        jobResponse.setTotalElements(jobPage.getTotalElements());
        jobResponse.setTotalPages(jobPage.getTotalPages());
        jobResponse.setLastPage(jobPage.isLast());

        return jobResponse;
    }

    @Override
    public JobDTO getJobById(Long jobId) {
        Job job = jobRepository.findById(jobId)
                .orElseThrow(() -> new ResourceNotFoundException("Job", "jobId", jobId));
        if (job.isDeleted()) {
            throw new ResourceNotFoundException("Job", "jobId", jobId);
        }
        return toDTO(job);
    }

    @Override
    public JobDTO updateJob(Long jobId, JobDTO jobDTO) {
        Job job = jobRepository.findById(jobId)
                .orElseThrow(() -> new ResourceNotFoundException("Job", "jobId", jobId));

        job.setTitle(jobDTO.getTitle());
        job.setDepartment(jobDTO.getDepartment());
        job.setJobDescription(jobDTO.getJobDescription());
        if (jobDTO.getTopN() != null)
            job.setTopN(jobDTO.getTopN());
        if (jobDTO.getTargetQuota() != null)
            job.setTargetQuota(jobDTO.getTargetQuota());
        if (jobDTO.getCriteriaJson() != null)
            job.setCriteriaJson(jobDTO.getCriteriaJson());
        if (jobDTO.getStatus() != null)
            job.setStatus(JobStatus.valueOf(jobDTO.getStatus().toUpperCase()));

        Job updatedJob = jobRepository.save(job);
        return toDTO(updatedJob);
    }

    @Override
    public JobDTO updateJobStatus(Long jobId, String status) {
        Job job = jobRepository.findById(jobId)
                .orElseThrow(() -> new ResourceNotFoundException("Job", "jobId", jobId));
        
        job.setStatus(JobStatus.valueOf(status.toUpperCase()));
        Job updatedJob = jobRepository.save(job);
        return toDTO(updatedJob);
    }

    @Override
    public JobDTO updateJobQuota(Long jobId, Integer targetQuota) {
        Job job = jobRepository.findById(jobId)
                .orElseThrow(() -> new ResourceNotFoundException("Job", "jobId", jobId));

        job.setTargetQuota(targetQuota);
        Job updatedJob = jobRepository.save(job);
        return toDTO(updatedJob);
    }

    @Override
    public JobDTO deleteJob(Long jobId) {
        Job job = jobRepository.findById(jobId)
                .orElseThrow(() -> new ResourceNotFoundException("Job", "jobId", jobId));
        job.setDeleted(true);
        job.setDeletedAt(Instant.now());
        jobRepository.save(job);
        return modelMapper.map(job, JobDTO.class);
    }

    @Override
    public JobResponse getTrashJobs() {
        List<Job> trashedJobs = jobRepository.findByIsDeletedTrue();
        List<JobDTO> jobDTOs = trashedJobs.stream()
                .map(this::toDTO)
                .collect(Collectors.toList());

        JobResponse jobResponse = new JobResponse();
        jobResponse.setContent(jobDTOs);
        return jobResponse;
    }

    @Override
    public JobDTO restoreJob(Long jobId) {
        Job job = jobRepository.findById(jobId)
                .orElseThrow(() -> new ResourceNotFoundException("Job", "jobId", jobId));
        job.setDeleted(false);
        job.setDeletedAt(null);
        Job restoredJob = jobRepository.save(job);
        return modelMapper.map(restoredJob, JobDTO.class);
    }

    @Override
    public JobDTO cloneJob(Long jobId) {
        Job existingJob = jobRepository.findById(jobId)
                .orElseThrow(() -> new ResourceNotFoundException("Job", "jobId", jobId));
        
        Job newJob = new Job();
        newJob.setTitle(existingJob.getTitle());
        newJob.setDepartment(existingJob.getDepartment());
        newJob.setJobDescription(existingJob.getJobDescription());
        newJob.setTopN(existingJob.getTopN());
        newJob.setTargetQuota(existingJob.getTargetQuota());
        newJob.setShortlistedCount(0);
        newJob.setCurrentHired(0);
        newJob.setCriteriaJson(existingJob.getCriteriaJson());
        newJob.setStatus(JobStatus.OPEN);
        newJob.setDeleted(false);
        
        Job savedJob = jobRepository.save(newJob);
        return modelMapper.map(savedJob, JobDTO.class);
    }

    @Override
    @Transactional
    public void hardDeleteJob(Long jobId) {
        Job job = jobRepository.findById(jobId)
                .orElseThrow(() -> new ResourceNotFoundException("Job", "jobId", jobId));

        // 1. XÃ³a ScoreResult theo jobId (FK score_results.job_id)
        scoreResultRepository.deleteByJobJobId(jobId);

        // 2. TÃ¬m táº¥t cáº£ Batch â†’ CvFile â†’ Candidate Ä‘á»ƒ xÃ³a Decision
        List<Batch> batches = batchRepository.findByJobJobId(jobId);
        List<Long> batchIds = batches.stream().map(Batch::getBatchId).collect(Collectors.toList());

        if (!batchIds.isEmpty()) {
            // 3. TÃ¬m CvFile IDs
            List<CvFile> cvFiles = batchIds.stream()
                    .flatMap(bId -> cvFileRepository.findByBatchBatchId(bId).stream())
                    .collect(Collectors.toList());
            List<Long> cvFileIds = cvFiles.stream().map(CvFile::getCvFileId).collect(Collectors.toList());

            if (!cvFileIds.isEmpty()) {
                // 4. TÃ¬m Candidate IDs
                List<Candidate> candidates = candidateRepository.findByCvFileCvFileIdIn(cvFileIds);
                List<Long> candidateIds = candidates.stream().map(Candidate::getCandidateId).collect(Collectors.toList());

                if (!candidateIds.isEmpty()) {
                    // 5. XÃ³a Decision (FK decisions.candidate_id)
                    decisionRepository.deleteByCandidateCandidateIdIn(candidateIds);
                    // 6. XÃ³a Candidate
                    candidateRepository.deleteAllById(candidateIds);
                }

                // 7. XÃ³a CvFile
                cvFileRepository.deleteAllById(cvFileIds);
            }

            // 8. XÃ³a Batch
            batchRepository.deleteAllById(batchIds);
        }

        // 9. XÃ³a Job
        jobRepository.delete(job);
    }
}
