package learning.spring.cvscreening.service.implementation;

import learning.spring.cvscreening.service.interfaces.JobService;
import learning.spring.cvscreening.payload.JobDTO;
import learning.spring.cvscreening.payload.JobResponse;
import learning.spring.cvscreening.repository.*;
import learning.spring.cvscreening.exception.APIException;
import learning.spring.cvscreening.exception.ResourceNotFoundException;
import learning.spring.cvscreening.model.*;
import learning.spring.cvscreening.security.TenantContext;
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
    private OrganizationRepository organizationRepository;

    @Autowired
    private ModelMapper modelMapper;

    @Override
    public JobDTO createJob(JobDTO jobDTO) {
        Job job = modelMapper.map(jobDTO, Job.class);
        job.setStatus(JobStatus.OPEN);
        job.setDeleted(false);
        job.setShortlistedCount(0);
        job.setCurrentHired(0);

        // Gán Organization từ tenant context
        Long orgId = TenantContext.requireOrganizationId();
        Organization org = organizationRepository.findById(orgId)
                .orElseThrow(() -> new ResourceNotFoundException("Organization", "id", orgId));
        job.setOrganization(org);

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
        Long orgId = TenantContext.getCurrentOrganizationId();

        Sort sort = sortOrder.equalsIgnoreCase("asc") ? Sort.by(sortBy).ascending()
                : Sort.by(sortBy).descending();

        Pageable pageable = PageRequest.of(pageNumber, pageSize, sort);

        Page<Job> jobPage;
        if (orgId != null) {
            // Tenant user: chỉ thấy jobs của organization mình
            jobPage = jobRepository.findByOrganizationOrganizationIdAndIsDeletedFalse(orgId, pageable);
        } else {
            // Super Admin: thấy tất cả (fallback)
            jobPage = jobRepository.findAll(pageable);
        }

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
    public JobResponse getPublicJobs(Integer pageNumber, Integer pageSize, String department, String sortBy, String sortOrder) {
        // Dùng "createdAt" nếu sortBy không hợp lệ
        String safeSortBy = (sortBy != null && !sortBy.isBlank()) ? sortBy : "createdAt";
        Sort sort = (sortOrder != null && sortOrder.equalsIgnoreCase("asc"))
                ? Sort.by(safeSortBy).ascending()
                : Sort.by(safeSortBy).descending();

        Pageable pageable = PageRequest.of(pageNumber, pageSize, sort);

        // DB-level filter: chỉ lấy job OPEN + chưa xóa → pagination đúng
        Page<Job> jobPage = jobRepository.findByIsDeletedFalseAndStatus(JobStatus.OPEN, pageable);

        List<JobDTO> jobDTOs = jobPage.getContent().stream()
                .filter(job -> department == null || department.isBlank() ||
                        department.equalsIgnoreCase(job.getDepartment()))
                .map(this::toPublicDTO)
                .collect(Collectors.toList());

        JobResponse jobResponse = new JobResponse();
        jobResponse.setContent(jobDTOs);
        jobResponse.setPageNumber(jobPage.getNumber());
        jobResponse.setPageSize(jobPage.getSize());
        jobResponse.setTotalElements(jobPage.getTotalElements()); // Chính xác từ DB
        jobResponse.setTotalPages(jobPage.getTotalPages());
        jobResponse.setLastPage(jobPage.isLast());

        return jobResponse;
    }

    @Override
    public JobDTO getPublicJobById(Long jobId) {
        Job job = jobRepository.findById(jobId)
                .orElseThrow(() -> new ResourceNotFoundException("Job", "jobId", jobId));
        // Chỉ cho xem job OPEN, chưa xóa
        if (job.isDeleted() || job.getStatus() != JobStatus.OPEN) {
            throw new ResourceNotFoundException("Job", "jobId", jobId);
        }
        return toPublicDTO(job);
    }

    /** DTO rút gọn cho API public — không lộ criteriaJson, topN, candidatesCount */
    private JobDTO toPublicDTO(Job job) {
        JobDTO dto = new JobDTO();
        dto.setJobId(job.getJobId());
        dto.setTitle(job.getTitle());
        dto.setDepartment(job.getDepartment());
        dto.setJobDescription(job.getJobDescription());
        dto.setStatus(job.getStatus().name());
        dto.setTargetQuota(job.getTargetQuota());
        dto.setCreatedAt(job.getCreatedAt() != null ? job.getCreatedAt().toString() : null);
        // Không set criteriaJson, topN, shortlistedCount, candidatesCount
        return dto;
    }

    @Override
    public JobDTO getJobById(Long jobId) {
        Job job = jobRepository.findById(jobId)
                .orElseThrow(() -> new ResourceNotFoundException("Job", "jobId", jobId));
        if (job.isDeleted()) {
            throw new ResourceNotFoundException("Job", "jobId", jobId);
        }
        // Kiểm tra ownership (bỏ qua nếu Super Admin)
        verifyJobOwnership(job);
        return toDTO(job);
    }

    @Override
    public JobDTO updateJob(Long jobId, JobDTO jobDTO) {
        Job job = jobRepository.findById(jobId)
                .orElseThrow(() -> new ResourceNotFoundException("Job", "jobId", jobId));
        verifyJobOwnership(job);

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
        verifyJobOwnership(job);
        
        job.setStatus(JobStatus.valueOf(status.toUpperCase()));
        Job updatedJob = jobRepository.save(job);
        return toDTO(updatedJob);
    }

    @Override
    public JobDTO updateJobQuota(Long jobId, Integer targetQuota) {
        Job job = jobRepository.findById(jobId)
                .orElseThrow(() -> new ResourceNotFoundException("Job", "jobId", jobId));
        verifyJobOwnership(job);

        job.setTargetQuota(targetQuota);
        Job updatedJob = jobRepository.save(job);
        return toDTO(updatedJob);
    }

    @Override
    public JobDTO deleteJob(Long jobId) {
        Job job = jobRepository.findById(jobId)
                .orElseThrow(() -> new ResourceNotFoundException("Job", "jobId", jobId));
        verifyJobOwnership(job);
        job.setDeleted(true);
        job.setDeletedAt(Instant.now());
        jobRepository.save(job);
        return modelMapper.map(job, JobDTO.class);
    }

    @Override
    public JobResponse getTrashJobs() {
        Long orgId = TenantContext.getCurrentOrganizationId();

        List<Job> trashedJobs;
        if (orgId != null) {
            trashedJobs = jobRepository.findByOrganizationOrganizationIdAndIsDeletedTrue(orgId);
        } else {
            trashedJobs = jobRepository.findByIsDeletedTrue();
        }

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
        verifyJobOwnership(job);
        job.setDeleted(false);
        job.setDeletedAt(null);
        Job restoredJob = jobRepository.save(job);
        return modelMapper.map(restoredJob, JobDTO.class);
    }

    @Override
    public JobDTO cloneJob(Long jobId) {
        Job existingJob = jobRepository.findById(jobId)
                .orElseThrow(() -> new ResourceNotFoundException("Job", "jobId", jobId));
        verifyJobOwnership(existingJob);
        
        Job newJob = new Job();
        newJob.setOrganization(existingJob.getOrganization());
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
        verifyJobOwnership(job);

        // 1. Xóa ScoreResult theo jobId (FK score_results.job_id)
        scoreResultRepository.deleteByJobJobId(jobId);

        // 2. Tìm tất cả Batch → CvFile → Candidate để xóa Decision
        List<Batch> batches = batchRepository.findByJobJobId(jobId);
        List<Long> batchIds = batches.stream().map(Batch::getBatchId).collect(Collectors.toList());

        if (!batchIds.isEmpty()) {
            // 3. Tìm CvFile IDs
            List<CvFile> cvFiles = batchIds.stream()
                    .flatMap(bId -> cvFileRepository.findByBatchBatchId(bId).stream())
                    .collect(Collectors.toList());
            List<Long> cvFileIds = cvFiles.stream().map(CvFile::getCvFileId).collect(Collectors.toList());

            if (!cvFileIds.isEmpty()) {
                // 4. Tìm Candidate IDs
                List<Candidate> candidates = candidateRepository.findByCvFileCvFileIdIn(cvFileIds);
                List<Long> candidateIds = candidates.stream().map(Candidate::getCandidateId).collect(Collectors.toList());

                if (!candidateIds.isEmpty()) {
                    // 5. Xóa Decision (FK decisions.candidate_id)
                    decisionRepository.deleteByCandidateCandidateIdIn(candidateIds);
                    // 6. Xóa Candidate
                    candidateRepository.deleteAllById(candidateIds);
                }

                // 7. Xóa CvFile
                cvFileRepository.deleteAllById(cvFileIds);
            }

            // 8. Xóa Batch
            batchRepository.deleteAllById(batchIds);
        }

        // 9. Xóa Job
        jobRepository.delete(job);
    }

    /**
     * Kiểm tra Job có thuộc Organization của user hiện tại không.
     * Super Admin được phép bỏ qua.
     */
    private void verifyJobOwnership(Job job) {
        if (TenantContext.isSuperAdmin()) {
            return; // Super Admin có quyền trên tất cả
        }
        Long orgId = TenantContext.requireOrganizationId();
        if (!job.getOrganization().getOrganizationId().equals(orgId)) {
            throw new APIException("Bạn không có quyền truy cập job này!");
        }
    }
}
