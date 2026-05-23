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

import java.time.Instant;
import java.util.List;
import java.util.stream.Collectors;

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
    private ModelMapper modelMapper;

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

        Sort sort = sortOrder.equalsIgnoreCase("asc") ? Sort.by(sortProperty).ascending()
                : Sort.by(sortProperty).descending();
        Pageable pageable = PageRequest.of(pageNumber, pageSize, sort);

        Page<Candidate> page = candidateRepository.findByJobWithFilters(
                jobId, search, status, skillsLevel, expLevel, eduLevel, minScore, maxScore, pageable);

        List<CandidateDTO> dtos = page.getContent().stream().map(c -> {
            CandidateDTO dto = modelMapper.map(c, CandidateDTO.class);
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
}
