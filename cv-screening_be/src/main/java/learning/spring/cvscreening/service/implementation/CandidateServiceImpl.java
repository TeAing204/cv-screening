package learning.spring.cvscreening.service.implementation;

import learning.spring.cvscreening.service.interfaces.CandidateService;
import learning.spring.cvscreening.payload.CandidateDTO;
import learning.spring.cvscreening.payload.CandidateDetailDTO;
import learning.spring.cvscreening.payload.CandidateResponse;
import learning.spring.cvscreening.payload.DecisionDTO;
import learning.spring.cvscreening.repository.CandidateRepository;
import learning.spring.cvscreening.repository.DecisionRepository;
import learning.spring.cvscreening.repository.JobRepository;
import learning.spring.cvscreening.repository.ScoreResultRepository;
import learning.spring.cvscreening.exception.APIException;
import learning.spring.cvscreening.exception.ResourceNotFoundException;
import learning.spring.cvscreening.model.Candidate;
import learning.spring.cvscreening.model.Decision;
import learning.spring.cvscreening.model.DecisionStatus;
import learning.spring.cvscreening.model.Job;
import learning.spring.cvscreening.model.JobStatus;
import learning.spring.cvscreening.model.ScoreResult;
import org.modelmapper.ModelMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;
import java.util.Arrays;

@Service
public class CandidateServiceImpl implements CandidateService {

    @Autowired
    private CandidateRepository candidateRepository;

    @Autowired
    private JobRepository jobRepository;

    @Autowired
    private ScoreResultRepository scoreResultRepository;

    @Autowired
    private DecisionRepository decisionRepository;

    @Autowired
    private learning.spring.cvscreening.repository.CvFileRepository cvFileRepository;

    @Autowired
    private learning.spring.cvscreening.service.interfaces.BatchService batchService;

    @Autowired
    private learning.spring.cvscreening.repository.BatchRepository batchRepository;

    @Autowired
    private learning.spring.cvscreening.service.interfaces.NotificationService notificationService;

    @Autowired
    private ModelMapper modelMapper;

    private static final long MAX_FILE_SIZE = 10 * 1024 * 1024L; // 10MB
    private static final List<String> ALLOWED_TYPES = Arrays.asList(
            "application/pdf",
            "application/msword",
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    );

    @Override
    public CandidateResponse listCandidatesByJob(Long jobId, String search, DecisionStatus status,
            String skillsLevel, String expLevel, String eduLevel,
            Double minScore, Double maxScore,
            Integer pageNumber, Integer pageSize,
            String sortBy, String sortOrder) {
        String sortProperty = sortBy;
        if (sortBy.equals("totalScore") || sortBy.equals("skillsScore") || sortBy.equals("expScore") || sortBy.equals("eduScore")) {
            sortProperty = "sr." + sortBy;
        } else {
            sortProperty = "c." + sortBy;
        }

        Sort sort = sortOrder.equalsIgnoreCase("asc") ? org.springframework.data.jpa.domain.JpaSort.unsafe(Sort.Direction.ASC, sortProperty)
                : org.springframework.data.jpa.domain.JpaSort.unsafe(Sort.Direction.DESC, sortProperty);
        Pageable pageable = PageRequest.of(pageNumber, pageSize, sort);

        Page<Candidate> page = candidateRepository.findByJobWithFilters(
                jobId, search, status, skillsLevel, expLevel, eduLevel, minScore, maxScore, pageable);

        List<CandidateDTO> dtos = page.getContent().stream().map(c -> {
            CandidateDTO dto = modelMapper.map(c, CandidateDTO.class);
            if (c.getCvFile() != null) {
                dto.setCvFileStatus(c.getCvFile().getStatus() != null ? c.getCvFile().getStatus().name() : null);
                dto.setCvFileErrorMessage(c.getCvFile().getErrorMessage());
            }
            ScoreResult sr = scoreResultRepository.findByCandidateCandidateId(c.getCandidateId()).orElse(null);
            if (sr != null) {
                dto.setSkillsScore(sr.getSkillsScore());
                dto.setExpScore(sr.getExpScore());
                dto.setEduScore(sr.getEduScore());
                dto.setTotalScore(sr.getTotalScore());
                dto.setSkillsLevel(sr.getSkillsLevel());
                dto.setExpLevel(sr.getExpLevel());
                dto.setEduLevel(sr.getEduLevel());
                dto.setSimilarityScore(sr.getSimilarityScore());
                dto.setScoringMethod(sr.getScoringMethod());
                dto.setRecommendation(sr.getRecommendation());
                dto.setBreakdownJson(sr.getBreakdownJson());
            }
            return dto;
        }).collect(Collectors.toList());

        CandidateResponse response = new CandidateResponse();
        response.setContent(dtos);
        response.setPageNumber(page.getNumber());
        response.setPageSize(page.getSize());
        response.setTotalElements(page.getTotalElements());
        response.setTotalPages(page.getTotalPages());
        response.setLastPage(page.isLast());

        return response;
    }

    @Override
    public CandidateDetailDTO getCandidateDetail(Long candidateId) {
        Candidate candidate = candidateRepository.findById(candidateId)
                .orElseThrow(() -> new ResourceNotFoundException("Candidate", "candidateId", candidateId));

        CandidateDetailDTO dto = modelMapper.map(candidate, CandidateDetailDTO.class);
        dto.setParsedText(candidate.getCvFile().getParsedText());
        String storagePath = candidate.getCvFile().getStoragePath();
        if (storagePath != null) {
            dto.setCvFileName(new java.io.File(storagePath).getName());
        }

        ScoreResult sr = scoreResultRepository.findByCandidateCandidateId(candidateId).orElse(null);
        if (sr != null) {
            dto.setSkillsScore(sr.getSkillsScore());
            dto.setExpScore(sr.getExpScore());
            dto.setEduScore(sr.getEduScore());
            dto.setTotalScore(sr.getTotalScore());
            dto.setSkillsLevel(sr.getSkillsLevel());
            dto.setExpLevel(sr.getExpLevel());
            dto.setEduLevel(sr.getEduLevel());
            dto.setSimilarityScore(sr.getSimilarityScore());
            dto.setScoringMethod(sr.getScoringMethod());
            dto.setBreakdownJson(sr.getBreakdownJson());
            dto.setRecommendation(sr.getRecommendation());
            if (sr.getJob() != null) {
                dto.setJobId(sr.getJob().getJobId());
                dto.setJobTitle(sr.getJob().getTitle());
            }
        }

        List<Decision> decisions = decisionRepository.findByCandidateCandidateId(candidateId);
        List<DecisionDTO> decisionDTOs = decisions.stream()
                .map(d -> modelMapper.map(d, DecisionDTO.class))
                .collect(Collectors.toList());
        dto.setDecisions(decisionDTOs);

        return dto;
    }

    @Override
    public DecisionDTO makeDecision(Long candidateId, DecisionDTO decisionDTO) {
        Candidate candidate = candidateRepository.findById(candidateId)
                .orElseThrow(() -> new ResourceNotFoundException("Candidate", "candidateId", candidateId));

        DecisionStatus newStatus = DecisionStatus.valueOf(decisionDTO.getStatus().toUpperCase());

        Decision decision = new Decision();
        decision.setCandidate(candidate);
        decision.setStatus(newStatus);
        decision.setNote(decisionDTO.getNote());
        decisionRepository.save(decision);

        boolean justPassed = (candidate.getStatus() != DecisionStatus.PASSED && newStatus == DecisionStatus.PASSED);
        boolean justUnpassed = (candidate.getStatus() == DecisionStatus.PASSED && newStatus != DecisionStatus.PASSED);

        candidate.setStatus(newStatus);
        candidateRepository.save(candidate);

        Job job = candidate.getCvFile().getBatch().getJob();
        boolean jobChanged = false;

        if (justPassed) {
            job.setShortlistedCount(job.getShortlistedCount() + 1);
            jobChanged = true;
        } else if (justUnpassed) {
            if (job.getShortlistedCount() > 0) {
                job.setShortlistedCount(job.getShortlistedCount() - 1);
                jobChanged = true;
            }
        }

        if (jobChanged) {
            jobRepository.save(job);
        }

        return modelMapper.map(decision, DecisionDTO.class);
    }

    @Override
    public CandidateResponse getTrashCandidates(Long jobId, Integer pageNumber, Integer pageSize) {
        Pageable pageable = PageRequest.of(pageNumber, pageSize, Sort.by("deletedAt").descending());
        Page<Candidate> candidatePage = candidateRepository.findByJobIdAndIsDeletedTrue(jobId, pageable);

        List<CandidateDTO> content = candidatePage.getContent().stream()
                .map(c -> {
                    CandidateDTO dto = modelMapper.map(c, CandidateDTO.class);
                    if (c.getDeletedAt() != null) {
                        dto.setDeletedAt(c.getDeletedAt().toString());
                    }
                    return dto;
                })
                .collect(Collectors.toList());

        CandidateResponse response = new CandidateResponse();
        response.setContent(content);
        response.setPageNumber(candidatePage.getNumber());
        response.setPageSize(candidatePage.getSize());
        response.setTotalElements(candidatePage.getTotalElements());
        response.setTotalPages(candidatePage.getTotalPages());
        response.setLastPage(candidatePage.isLast());

        return response;
    }

    @Override
    public void softDeleteCandidates(List<Long> candidateIds) {
        List<Candidate> candidates = candidateRepository.findAllById(candidateIds);
        for (Candidate c : candidates) {
            if (!c.isDeleted()) {
                c.setDeleted(true);
                c.setDeletedAt(Instant.now());
                if (c.getStatus() == DecisionStatus.PASSED) {
                    Job job = c.getCvFile().getBatch().getJob();
                    if (job.getShortlistedCount() > 0) {
                        job.setShortlistedCount(job.getShortlistedCount() - 1);
                        jobRepository.save(job);
                    }
                }
            }
        }
        candidateRepository.saveAll(candidates);
    }

    @Override
    public void restoreCandidates(List<Long> candidateIds) {
        List<Candidate> candidates = candidateRepository.findAllById(candidateIds);
        for (Candidate c : candidates) {
            if (c.isDeleted()) {
                c.setDeleted(false);
                c.setDeletedAt(null);
                if (c.getStatus() == DecisionStatus.PASSED) {
                    Job job = c.getCvFile().getBatch().getJob();
                    job.setShortlistedCount(job.getShortlistedCount() + 1);
                    jobRepository.save(job);
                }
            }
        }
        candidateRepository.saveAll(candidates);
    }

    @Override
    @Transactional
    public void hardDeleteCandidates(List<Long> candidateIds) {
        if (candidateIds == null || candidateIds.isEmpty()) return;

        // 1. XÃ³a Decision (FK decisions.candidate_id)
        decisionRepository.deleteByCandidateCandidateIdIn(candidateIds);

        // 2. XÃ³a ScoreResult (FK score_results.candidate_id)
        scoreResultRepository.deleteByCandidateCandidateIdIn(candidateIds);

        // 3. XÃ³a Candidate
        candidateRepository.deleteAllById(candidateIds);
    }

    @Override
    public void reEvaluateCandidate(Long candidateId) {
        Candidate candidate = candidateRepository.findById(candidateId)
                .orElseThrow(() -> new ResourceNotFoundException("Candidate", "candidateId", candidateId));

        learning.spring.cvscreening.model.CvFile cvFile = candidate.getCvFile();
        if (cvFile == null) {
            throw new learning.spring.cvscreening.exception.APIException("Ứng viên không có CV file đính kèm.");
        }

        // Reset status
        cvFile.setStatus(learning.spring.cvscreening.model.ProcessingStatus.QUEUED);
        cvFile.setErrorMessage(null);
        cvFileRepository.save(cvFile);

        // Remove previous ScoreResult
        scoreResultRepository.findByCandidateCandidateId(candidateId)
                .ifPresent(scoreResultRepository::delete);

        // Trigger pipeline again
        batchService.processSingleCvPipeline(cvFile.getCvFileId());
    }

    @Override
    public void applyJob(Long jobId, MultipartFile file, String fullName, String email, String phone, String linkedin, String coverLetter) {
        // 1. Validate job tồn tại và đang OPEN
        Job job = jobRepository.findById(jobId)
                .orElseThrow(() -> new ResourceNotFoundException("Job", "id", jobId));

        if (job.isDeleted() || job.getStatus() != JobStatus.OPEN) {
            throw new APIException("Vị trí tuyển dụng này hiện không nhận hồ sơ.");
        }

        // 2. Validate file upload
        if (file == null || file.isEmpty()) {
            throw new APIException("Vui lòng đính kèm file CV.");
        }
        if (file.getSize() > MAX_FILE_SIZE) {
            throw new APIException("File CV không được vượt quá 10MB.");
        }
        String contentType = file.getContentType();
        if (contentType == null || !ALLOWED_TYPES.contains(contentType)) {
            throw new APIException("Chỉ chấp nhận file PDF hoặc Word (.doc, .docx).");
        }

        // 3. Tìm hoặc tạo "Public Applications" batch cho job này
        learning.spring.cvscreening.model.Batch applyBatch;
        List<learning.spring.cvscreening.model.Batch> jobBatches = batchRepository.findByJobJobId(jobId);
        Optional<learning.spring.cvscreening.model.Batch> existingApplyBatch = jobBatches.stream()
                .filter(b -> "Public Applications".equals(b.getProgressMessage())
                        && b.getStatus() != learning.spring.cvscreening.model.ProcessingStatus.FAILED)
                .findFirst();

        if (existingApplyBatch.isPresent()) {
            applyBatch = existingApplyBatch.get();
            if (applyBatch.getStatus() == learning.spring.cvscreening.model.ProcessingStatus.DONE) {
                applyBatch.setStatus(learning.spring.cvscreening.model.ProcessingStatus.CREATED);
                batchRepository.save(applyBatch);
            }
        } else {
            applyBatch = new learning.spring.cvscreening.model.Batch();
            applyBatch.setJob(job);
            applyBatch.setStatus(learning.spring.cvscreening.model.ProcessingStatus.CREATED);
            applyBatch.setProgressMessage("Public Applications");
            applyBatch = batchRepository.save(applyBatch);
        }

        try {
            // 4. Upload file vào batch
            learning.spring.cvscreening.model.CvFile cvFile = batchService.uploadFile(applyBatch.getBatchId(), file);

            // 5. Lưu thông tin ứng viên
            Candidate candidate = new Candidate();
            candidate.setCvFile(cvFile);
            candidate.setDisplayName(fullName);
            candidate.setEmail(email);
            candidate.setPhone(phone);
            candidate.setLinkedin(linkedin);
            candidate.setCoverLetter(coverLetter);
            candidate.setSource(learning.spring.cvscreening.model.CandidateSource.APPLIED);
            candidate.setStatus(DecisionStatus.TO_REVIEW);
            candidateRepository.save(candidate);

            // 6. Kích hoạt AI Pipeline độc lập cho CV này (@Async)
            batchService.processSingleCvPipeline(cvFile.getCvFileId());

            // 7. Tạo thông báo cho HR
            String title = "Ứng viên mới: " + fullName;
            String message = "Vừa ứng tuyển vào vị trí " + job.getTitle();
            String link = "/candidates/" + candidate.getCandidateId();
            notificationService.createNotification(job.getOrganization().getOrganizationId(), title, message, link);
        } catch (Exception e) {
            throw new APIException("Lỗi khi xử lý file tải lên: " + e.getMessage());
        }
    }
}
