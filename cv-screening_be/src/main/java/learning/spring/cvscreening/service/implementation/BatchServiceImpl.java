package learning.spring.cvscreening.service.implementation;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import learning.spring.cvscreening.repository.*;
import learning.spring.cvscreening.service.interfaces.BatchService;
import learning.spring.cvscreening.service.interfaces.CvParserService;
import learning.spring.cvscreening.service.interfaces.EmbeddingService;
import learning.spring.cvscreening.service.interfaces.LlmEvaluationService;
import learning.spring.cvscreening.service.interfaces.NotificationService;
import learning.spring.cvscreening.exception.APIException;
import learning.spring.cvscreening.exception.ResourceNotFoundException;
import learning.spring.cvscreening.model.*;
import learning.spring.cvscreening.security.TenantContext;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.*;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.stream.Collectors;

@Service
public class BatchServiceImpl implements BatchService {

    private static final Logger log = LoggerFactory.getLogger(BatchServiceImpl.class);

    @Autowired
    private BatchRepository batchRepository;

    @Autowired
    private CvFileRepository cvFileRepository;

    @Autowired
    private CandidateRepository candidateRepository;

    @Autowired
    private ScoreResultRepository scoreResultRepository;

    @Autowired
    private JobRepository jobRepository;

    @Autowired
    private CvParserService cvParserService;

    @Autowired
    private EmbeddingService embeddingService;

    @Autowired
    private LlmEvaluationService llmEvaluationService;
    
    @Autowired
    private NotificationService notificationService;

    @Value("${project.image}")
    private String imagePath;

    private final ObjectMapper objectMapper = new ObjectMapper();

    // ========== BATCH CRUD ==========

    @Override
    public Batch createBatch(Long jobId) {
        Job job = jobRepository.findById(jobId)
                .orElseThrow(() -> new ResourceNotFoundException("Job", "id", jobId));

        Batch batch = new Batch();
        batch.setJob(job);
        batch.setStatus(ProcessingStatus.CREATED);
        return batchRepository.save(batch);
    }

    @Override
    public Batch getBatchById(Long batchId) {
        return batchRepository.findById(batchId)
                .orElseThrow(() -> new ResourceNotFoundException("Batch", "id", batchId));
    }

    @Override
    public List<Batch> getByJobId(Long jobId) {
        return batchRepository.findByJobJobId(jobId);
    }

    // ========== FILE UPLOAD ==========

    @Override
    public CvFile uploadFile(Long batchId, MultipartFile file) throws IOException {
        Batch batch = getBatchById(batchId);

        // LÆ°u file váº­t lÃ½ (dÃ¹ng absolute path Ä‘á»ƒ trÃ¡nh lá»—i relative path trÃªn Windows)
        String originalName = file.getOriginalFilename();
        Path uploadDir = Paths.get(imagePath).toAbsolutePath();
        if (!Files.exists(uploadDir)) Files.createDirectories(uploadDir);
        String storedName = UUID.randomUUID() + "_" + originalName;
        Path filePath = uploadDir.resolve(storedName);
        Files.copy(file.getInputStream(), filePath);

        // Táº¡o CvFile record
        CvFile cvFile = new CvFile();
        cvFile.setBatch(batch);
        cvFile.setOriginalFilename(originalName);
        cvFile.setStoragePath(filePath.toString());
        cvFile.setMimeType(getFileExtension(originalName));
        cvFile.setStatus(ProcessingStatus.QUEUED);
        return cvFileRepository.save(cvFile);
    }

    // ========== HYBRID SCORING PIPELINE ==========

    @Override
    @Async
    public void processHybridPipeline(Long batchId) {
        Batch batch = getBatchById(batchId);
        Job job = batch.getJob();

        batch.setStatus(ProcessingStatus.PROCESSING);
        batchRepository.save(batch);

        List<CvFile> cvFiles = cvFileRepository.findByBatchBatchId(batchId);
        int totalFiles = cvFiles.size();

        log.info("=== Báº®T Ä áº¦U PIPELINE AI ===");
        log.info("Batch #{}, {} files, Job: {}", batchId, totalFiles, job.getTitle());

        try {
            // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ PHASE 1: TEXT PARSING â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
            log.info("Phase 1/4: Parsing CV files...");
            batch.setProgressMessage("Đang trích xuất văn bản từ CV...");
            batchRepository.save(batch);

            for (CvFile cvFile : cvFiles) {
                try {
                    log.info("Parsing file: {}, storagePath: {}, mimeType: {}",
                            cvFile.getOriginalFilename(), cvFile.getStoragePath(), cvFile.getMimeType());

                    // Kiá»ƒm tra file cÃ³ tá»“n táº¡i khÃ´ng
                    java.io.File physicalFile = new java.io.File(cvFile.getStoragePath());
                    if (!physicalFile.exists()) {
                        log.error("File NOT FOUND on disk: {}", cvFile.getStoragePath());
                        throw new Exception("File not found at: " + cvFile.getStoragePath());
                    }

                    String parsedText = cvParserService.parseText(cvFile.getStoragePath(), cvFile.getMimeType());
                    if (parsedText == null || parsedText.isBlank()) {
                        log.warn("File parsed but content empty: {}", cvFile.getOriginalFilename());
                    }
                    cvFile.setParsedText(parsedText);
                    cvFile.setStatus(ProcessingStatus.DONE);
                    cvFileRepository.save(cvFile);
                    log.info(" Parsed OK: {} ({} chars)", cvFile.getOriginalFilename(),
                            parsedText != null ? parsedText.length() : 0);
                } catch (Exception e) {
                    log.error(" Failed to parse: {} - {}", cvFile.getOriginalFilename(), e.getMessage());
                    cvFile.setStatus(ProcessingStatus.FAILED);
                    cvFile.setErrorMessage("Parse error: " + e.getMessage());
                    cvFileRepository.save(cvFile);
                }
            }

            // Lá» c ra cÃ¡c file Ä‘Ã£ parse thÃ nh cÃ´ng
            List<CvFile> parsedFiles = cvFiles.stream()
                    .filter(f -> f.getStatus() == ProcessingStatus.DONE && f.getParsedText() != null)
                    .collect(Collectors.toList());

            if (parsedFiles.isEmpty()) {
                batch.setStatus(ProcessingStatus.DONE);
                batch.setProgressMessage("Không có file nào parse được.");
                batchRepository.save(batch);
                return;
            }

            // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ PHASE 2: EMBEDDING SIMILARITY (BATCH) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
            // Thay vÃ¬ gá» i embed() tá»«ng CV má»™t (N request riÃªng láº$), dÃ¹ng batchEmbed()
            // Ä‘á»ƒ gá»­i Táº¤T Cáº¢ text CV lÃªn API trong 1 request duy nháº¥t
            log.info("Phase 2/4: Batch Embedding... ({} files)", parsedFiles.size());
            batch.setProgressMessage("Đang tính toán embedding similarity...");
            batchRepository.save(batch);

            // Táº¡o JD text & embedding (chá»‰ 1 text â†’ dÃ¹ng embed() Ä‘Æ¡n láº»)
            String jdText = embeddingService.buildJdText(job.getTitle(), job.getJobDescription(), job.getCriteriaJson());
            double[] jdVector = null;
            try {
                jdVector = embeddingService.embed(jdText);
                log.info("JD Embedding generated");
            } catch (Exception e) {
                log.warn("JD Embedding failed: {}", e.getMessage());
            }

            // Batch embed táº¥t cáº£ CV cÃ¹ng lÃºc
            Map<Long, Double> similarityMap = new HashMap<>();

            if (jdVector != null) {
                try {
                    // Chuáº©n bá»‹ danh sÃ¡ch text CV theo Ä‘Ãºng thá»© tá»± parsedFiles
                    List<String> cvTexts = parsedFiles.stream()
                            .map(CvFile::getParsedText)
                            .collect(Collectors.toList());

                    // Gá»ŒI BATCH EMBEDDING API: 1 request duy nháº¥t cho táº¥t cáº£ CV
                    List<double[]> cvVectors = embeddingService.batchEmbed(cvTexts);

                    // TÃ­nh cosine similarity cho tá»«ng CV
                    for (int i = 0; i < parsedFiles.size(); i++) {
                        CvFile cvFile = parsedFiles.get(i);
                        if (i < cvVectors.size() && cvVectors.get(i).length > 0) {
                            double similarity = embeddingService.cosineSimilarity(jdVector, cvVectors.get(i));
                            similarityMap.put(cvFile.getCvFileId(), similarity);
                            log.info(" Similarity {}/{}: {} â†’ {}", i + 1, parsedFiles.size(),
                                    cvFile.getOriginalFilename(), String.format("%.3f", similarity));
                        } else {
                            similarityMap.put(cvFile.getCvFileId(), 0.0);
                        }
                    }
                    log.info("Batch embedding hoÃ n táº¥t: {} vectors", cvVectors.size());

                } catch (Exception e) {
                    log.warn(" Batch embedding failed, táº¥t cáº£ CV nháº­n similarity = 0: {}", e.getMessage());
                    for (CvFile cvFile : parsedFiles) {
                        similarityMap.put(cvFile.getCvFileId(), 0.0);
                    }
                }
            } else {
                // JD embedding tháº¥t báº¡i â†’ táº¥t cáº£ CV nháº­n similarity = 0
                for (CvFile cvFile : parsedFiles) {
                    similarityMap.put(cvFile.getCvFileId(), 0.0);
                }
            }

            // Sort by similarity (highest first) cho Phase 3
            parsedFiles.sort((a, b) -> Double.compare(
                    similarityMap.getOrDefault(b.getCvFileId(), 0.0),
                    similarityMap.getOrDefault(a.getCvFileId(), 0.0)));

            // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ NGÆ¯á» NG Lá»ŒC SIMILARITY (CUTOFF) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
            double SIMILARITY_CUTOFF = 0.3;   // NgÆ°á»¡ng tá»‘i thiá»ƒu Ä‘á»ƒ CV Ä‘Æ°á»£c LLM Ä‘Ã¡nh giÃ¡
            int MAX_LLM_CANDIDATES = 50;       // Sá»‘ CV tá»‘i Ä‘a Ä‘i vÃ o Phase 3

            // Lá» c: chá»‰ láº¥y CV cÃ³ similarity >= ngÆ°á»¡ng, giá»›i háº¡n tá»‘i Ä‘a MAX_LLM_CANDIDATES
            List<CvFile> qualifiedFiles = parsedFiles.stream()
                    .filter(f -> similarityMap.getOrDefault(f.getCvFileId(), 0.0) >= SIMILARITY_CUTOFF)
                    .limit(MAX_LLM_CANDIDATES)
                    .collect(Collectors.toList());

            // Nhá»¯ng CV KHÃ”NG Ä‘áº¡t ngÆ°á»¡ng â†’ váº«n táº¡o Candidate nhÆ°ng KHÃ”NG gá» i LLM
            List<CvFile> disqualifiedFiles = parsedFiles.stream()
                    .filter(f -> similarityMap.getOrDefault(f.getCvFileId(), 0.0) < SIMILARITY_CUTOFF)
                    .collect(Collectors.toList());

            for (CvFile cvFile : disqualifiedFiles) {
                double sim = similarityMap.getOrDefault(cvFile.getCvFileId(), 0.0);
                createEmbeddingOnlyCandidate(cvFile, sim);
            }

            log.info("  â†’ Cutoff: {} CV Ä‘áº¡t ngÆ°á»¡ng (similarity >= {}), {} CV bá»‹ lá» c (EMBEDDING_ONLY)",
                    qualifiedFiles.size(), SIMILARITY_CUTOFF, disqualifiedFiles.size());

            if (qualifiedFiles.isEmpty()) {
                batch.setStatus(ProcessingStatus.DONE);
                batch.setProgressMessage("Không có CV nào đạt ngưỡng similarity " + SIMILARITY_CUTOFF + " để đánh giá chi tiết.");
                batchRepository.save(batch);
                log.info("=== PIPELINE HOÃ€N Táº¤T (khÃ´ng CV nÃ o Ä‘áº¡t ngÆ°á»¡ng) ===");
                return;
            }

            // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ PHASE 3: LLM EVALUATION â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
            log.info("Phase 3/4: LLM Evaluation... ({} files, bá»  qua {} files)", qualifiedFiles.size(), disqualifiedFiles.size());

            // Parse criteria & weights
            Map<String, Double> weights = parseCriteriaWeights(job.getCriteriaJson());
            AtomicInteger processedCount = new AtomicInteger(0);
            long llmDelayMs = 4000; // Adaptive: báº¯t Ä‘áº§u 4s

            for (CvFile cvFile : qualifiedFiles) {
                int current = processedCount.incrementAndGet();
                batch.setProgressMessage(String.format("AI đang đánh giá CV %d/%d...", current, qualifiedFiles.size()));
                batchRepository.save(batch);

                try {
                    if (current > 1) Thread.sleep(llmDelayMs);

                    // Gá» i LLM
                    JsonNode evaluation = llmEvaluationService.evaluateAndExtract(
                            cvFile.getParsedText(), jdText, job.getCriteriaJson(), weights);

                    // Táº¡o Candidate
                    Candidate candidate = createOrGetCandidate(cvFile, evaluation);

                    // Phase 4: TÃ­nh Hybrid Score & Save
                    double similarity = similarityMap.getOrDefault(cvFile.getCvFileId(), 0.0);
                    computeHybridScoreAndSave(candidate, evaluation, weights, similarity);

                    log.info("  LLM {}/{}: {} â†’ Score: {}", current, qualifiedFiles.size(),
                            cvFile.getOriginalFilename(), evaluation.path("skillsScore").asInt());

                } catch (Exception e) {
                    log.error("  âœ— LLM failed {}/{}: {} - {}", current, qualifiedFiles.size(),
                            cvFile.getOriginalFilename(), e.getMessage());

                    // Náº¿u rate limit â†’ tÄƒng delay
                    if (e.getMessage() != null && e.getMessage().contains("429")) {
                        llmDelayMs = Math.min(llmDelayMs * 2, 15000);
                        log.warn("  âš  Rate limited, tÄƒng delay lÃªn {}ms", llmDelayMs);
                    }

                    // Váº«n táº¡o Candidate vá»›i score = 0
                    createFallbackCandidate(cvFile, similarityMap.getOrDefault(cvFile.getCvFileId(), 0.0));
                }
            }

            // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ HOÃ€N Táº¤T â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
            batch.setStatus(ProcessingStatus.DONE);
            int totalProcessed = qualifiedFiles.size() + disqualifiedFiles.size();
            batch.setProgressMessage(String.format("Hoàn tất: %d CV (LLM: %d, Embedding-only: %d)",
                    totalProcessed, qualifiedFiles.size(), disqualifiedFiles.size()));
            batchRepository.save(batch);
            log.info("=== PIPELINE HOÃ€N Táº¤T ===");

        } catch (Exception e) {
            log.error("Pipeline error: {}", e.getMessage(), e);
            batch.setStatus(ProcessingStatus.FAILED);
            batch.setProgressMessage("Lỗi pipeline: " + e.getMessage());
            batchRepository.save(batch);
        }
    }

    // ========== HELPER METHODS ==========

    private Candidate createOrGetCandidate(CvFile cvFile, JsonNode evaluation) {
        // Kiá»ƒm tra candidate Ä‘Ã£ tá»“n táº¡i chÆ°a
        List<Candidate> existing = candidateRepository.findByCvFileCvFileId(cvFile.getCvFileId());
        Candidate candidate;

        if (!existing.isEmpty()) {
            candidate = existing.get(0);
        } else {
            candidate = new Candidate();
            candidate.setCvFile(cvFile);
        }

        // Cáº­p nháº­t thÃ´ng tin tá»« LLM
        if (candidate.getSource() != CandidateSource.APPLIED) {
            String detectedName = evaluation.path("candidateName").asText("N/A");
            if (detectedName != null && !detectedName.equals("N/A") && !detectedName.isEmpty()) {
                candidate.setDisplayName(detectedName);
            } else {
                candidate.setDisplayName(getNameFromFilename(cvFile.getOriginalFilename()));
            }

            String detectedEmail = evaluation.path("candidateEmail").asText(null);
            if (detectedEmail != null && !detectedEmail.isEmpty() && detectedEmail.contains("@")) {
                candidate.setEmail(detectedEmail);
            } else if (candidate.getEmail() == null) {
                candidate.setEmail("candidate_" + cvFile.getCvFileId() + "@cv.local");
            }
        }

        candidate.setStatus(DecisionStatus.TO_REVIEW);
        return candidateRepository.save(candidate);
    }

    private void computeHybridScoreAndSave(Candidate candidate, JsonNode evaluation,
                                           Map<String, Double> weights, double similarity) {
        // Ä á» c scores tá»« LLM
        double skillsScore = evaluation.path("skillsScore").asDouble(0);
        double expScore = evaluation.path("expScore").asDouble(0);
        double eduScore = evaluation.path("eduScore").asDouble(0);

        // Clamp scores 0-100
        skillsScore = Math.max(0, Math.min(100, skillsScore));
        expScore = Math.max(0, Math.min(100, expScore));
        eduScore = Math.max(0, Math.min(100, eduScore));

        // Weighted average
        double wSkills = weights.getOrDefault("skills", 0.5);
        double wExp = weights.getOrDefault("experience", 0.3);
        double wEdu = weights.getOrDefault("education", 0.2);
        double totalWeight = wSkills + wExp + wEdu;

        double totalScore = 0;
        if (totalWeight > 0) {
            totalScore = (skillsScore * wSkills + expScore * wExp + eduScore * wEdu) / totalWeight;
        }

        // TÃ­nh level cho má»—i category
        String skillsLevel = getScoreLevel(skillsScore);
        String expLevel = getScoreLevel(expScore);
        String eduLevel = getScoreLevel(eduScore);

        // Láº¥y recommendation tá»« LLM (hoáº·c tÃ­nh náº¿u thiáº¿u)
        String recommendation = evaluation.path("recommendation").asText(null);
        if (recommendation == null || recommendation.isEmpty()) {
            recommendation = computeRecommendation(totalScore);
        }

        // XÃ³a ScoreResult cÅ© náº¿u cÃ³
        scoreResultRepository.findByCandidateCandidateId(candidate.getCandidateId())
                .ifPresent(scoreResultRepository::delete);

        // Táº¡o ScoreResult má»›i
        ScoreResult sr = new ScoreResult();
        sr.setCandidate(candidate);
        sr.setJob(candidate.getCvFile().getBatch().getJob());
        sr.setSkillsScore(skillsScore);
        sr.setExpScore(expScore);
        sr.setEduScore(eduScore);
        sr.setTotalScore(Math.round(totalScore * 10.0) / 10.0); // LÃ m trÃ²n 1 decimal
        sr.setSkillsLevel(skillsLevel);
        sr.setExpLevel(expLevel);
        sr.setEduLevel(eduLevel);
        sr.setSimilarityScore(Math.round(similarity * 1000.0) / 1000.0);
        sr.setScoringMethod("HYBRID");
        sr.setRecommendation(recommendation);

        // Serialize breakdown JSON
        try {
            sr.setBreakdownJson(objectMapper.writeValueAsString(evaluation));
        } catch (Exception e) {
            sr.setBreakdownJson("{}");
        }

        scoreResultRepository.save(sr);
    }

    private void createFallbackCandidate(CvFile cvFile, double similarity) {
        List<Candidate> existing = candidateRepository.findByCvFileCvFileId(cvFile.getCvFileId());
        Candidate candidate;

        if (!existing.isEmpty()) {
            candidate = existing.get(0);
        } else {
            candidate = new Candidate();
            candidate.setCvFile(cvFile);
        }

        if (candidate.getSource() != CandidateSource.APPLIED) {
            candidate.setDisplayName(getNameFromFilename(cvFile.getOriginalFilename()));
            candidate.setEmail("candidate_" + cvFile.getCvFileId() + "@cv.local");
        }
        
        candidate.setStatus(DecisionStatus.TO_REVIEW);
        candidate = candidateRepository.save(candidate);

        ScoreResult sr = new ScoreResult();
        sr.setCandidate(candidate);
        sr.setJob(cvFile.getBatch().getJob());
        sr.setSkillsScore(0.0);
        sr.setExpScore(0.0);
        sr.setEduScore(0.0);
        sr.setTotalScore(0.0);
        sr.setSkillsLevel("WEAK");
        sr.setExpLevel("WEAK");
        sr.setEduLevel("WEAK");
        sr.setSimilarityScore(similarity);
        sr.setScoringMethod("FALLBACK");
        sr.setRecommendation("NO");
        sr.setBreakdownJson("{\"error\": \"AI evaluation failed\"}");
        scoreResultRepository.save(sr);
    }

    private void createEmbeddingOnlyCandidate(CvFile cvFile, double similarity) {
        // Kiá»ƒm tra candidate Ä‘Ã£ tá»“n táº¡i chÆ°a (trÃ¡nh duplicate náº¿u cháº¡y láº¡i batch)
        List<Candidate> existing = candidateRepository.findByCvFileCvFileId(cvFile.getCvFileId());
        Candidate candidate;

        if (!existing.isEmpty()) {
            candidate = existing.get(0);
        } else {
            candidate = new Candidate();
            candidate.setCvFile(cvFile);
        }

        if (candidate.getSource() != CandidateSource.APPLIED) {
            candidate.setDisplayName(getNameFromFilename(cvFile.getOriginalFilename()));
            if (candidate.getEmail() == null) {
                candidate.setEmail("candidate_" + cvFile.getCvFileId() + "@cv.local");
            }
        }
        candidate.setStatus(DecisionStatus.TO_REVIEW);
        candidate = candidateRepository.save(candidate);

        // Quy similarity (0.0 - 1.0) vá»  thang Ä‘iá»ƒm 100
        double totalScore = Math.round(similarity * 1000.0) / 10.0;

        // XÃ³a ScoreResult cÅ© náº¿u cÃ³
        scoreResultRepository.findByCandidateCandidateId(candidate.getCandidateId())
                .ifPresent(scoreResultRepository::delete);

        ScoreResult sr = new ScoreResult();
        sr.setCandidate(candidate);
        sr.setJob(cvFile.getBatch().getJob());
        sr.setSkillsScore(0.0);  // KhÃ´ng cÃ³ dá»¯ liá»‡u LLM â†’ 0
        sr.setExpScore(0.0);
        sr.setEduScore(0.0);
        sr.setTotalScore(totalScore);
        sr.setSkillsLevel("N/A");  // ChÆ°a Ä‘Æ°á»£c LLM Ä‘Ã¡nh giÃ¡
        sr.setExpLevel("N/A");
        sr.setEduLevel("N/A");
        sr.setSimilarityScore(Math.round(similarity * 1000.0) / 1000.0);
        sr.setScoringMethod("EMBEDDING_ONLY");  // Ä Ä‚ánh dấu: chỉ dùng embedding, không qua LLM
        sr.setRecommendation(similarity >= 0.2 ? "MAYBE" : "NO");
        sr.setBreakdownJson("{\"note\": \"CV khÃ´ng Ä‘áº¡t ngÆ°á»¡ng similarity cutoff, khÃ´ng Ä‘Æ°á»£c LLM Ä‘Ã¡nh giÃ¡ chi tiáº¿t.\"}");
        scoreResultRepository.save(sr);

        log.info("  â†’ EMBEDDING_ONLY: {} (similarity={}, totalScore={})",
                cvFile.getOriginalFilename(), String.format("%.3f", similarity), totalScore);
    }

    private Map<String, Double> parseCriteriaWeights(String criteriaJson) {
        Map<String, Double> weights = new HashMap<>();
        weights.put("skills", 0.5);
        weights.put("experience", 0.3);
        weights.put("education", 0.2);

        if (criteriaJson == null || criteriaJson.isBlank()) return weights;

        try {
            JsonNode criteria = objectMapper.readTree(criteriaJson);
            JsonNode weightsNode = criteria.path("weights");
            if (!weightsNode.isMissingNode()) {
                weights.put("skills", weightsNode.path("skills").asDouble(0.5));
                weights.put("experience", weightsNode.path("experience").asDouble(0.3));
                weights.put("education", weightsNode.path("education").asDouble(0.2));
            }
        } catch (Exception e) {
            log.warn("Failed to parse criteria weights, using defaults");
        }

        return weights;
    }

    private String computeRecommendation(double totalScore) {
        if (totalScore >= 80) return "STRONG_YES";
        if (totalScore >= 65) return "YES";
        if (totalScore >= 45) return "MAYBE";
        if (totalScore >= 25) return "NO";
        return "STRONG_NO";
    }

    private String getScoreLevel(double score) {
        if (score >= 70) return "STRONG";
        if (score >= 40) return "POTENTIAL";
        return "WEAK";
    }

    private String getNameFromFilename(String filename) {
        if (filename == null) return "Unknown";
        String name = filename.replaceAll("\\.(pdf|docx|doc)$", "")
                .replaceAll("[_\\-]", " ")
                .replaceAll("\\s+", " ")
                .trim();
        // Capitalize
        if (!name.isEmpty()) {
            return Arrays.stream(name.split(" "))
                    .map(w -> w.isEmpty() ? w : Character.toUpperCase(w.charAt(0)) + w.substring(1).toLowerCase())
                    .collect(Collectors.joining(" "));
        }
        return name.isEmpty() ? "Unknown" : name;
    }

    private String getFileExtension(String filename) {
        if (filename == null) return "";
        int dotIndex = filename.lastIndexOf('.');
        return dotIndex >= 0 ? filename.substring(dotIndex + 1).toLowerCase() : "";
    }

    @Override
    @Async
    public void processSingleCvPipeline(Long cvFileId) {
        try {
            CvFile cvFile = cvFileRepository.findById(cvFileId)
                    .orElseThrow(() -> new RuntimeException("CV File not found with id: " + cvFileId));
            Job job = cvFile.getBatch().getJob();

            log.info("=== BẮT ĐẦU PIPELINE AI (SINGLE CV) cho CV: {} ===", cvFile.getOriginalFilename());

            // PHASE 1: TEXT PARSING
            log.info("Phase 1/4 (Single CV): Parsing CV file...");
            if (cvFile.getParsedText() == null || cvFile.getParsedText().isEmpty()) {
                String text = cvParserService.parseText(cvFile.getStoragePath(), cvFile.getMimeType());
                if (text == null || text.isEmpty()) {
                    cvFile.setStatus(learning.spring.cvscreening.model.ProcessingStatus.FAILED);
                    cvFile.setErrorMessage("Không thể trích xuất văn bản từ CV.");
                    cvFileRepository.save(cvFile);
                    throw new RuntimeException("Không thể trích xuất văn bản từ CV.");
                }
                cvFile.setParsedText(text);
                cvFile.setStatus(learning.spring.cvscreening.model.ProcessingStatus.DONE);
                cvFileRepository.save(cvFile);
            }

            // PHASE 2: EMBEDDING SIMILARITY
            log.info("Phase 2/4 (Single CV): Embedding Similarity...");
            String jdText = embeddingService.buildJdText(job.getTitle(), job.getJobDescription(), job.getCriteriaJson());
            double[] jdVector = embeddingService.embed(jdText);
            double[] cvVector = embeddingService.embed(cvFile.getParsedText());
            double similarity = embeddingService.cosineSimilarity(jdVector, cvVector);
            
            log.info("Similarity cho CV {}: {}", cvFile.getOriginalFilename(), similarity);

            double SIMILARITY_CUTOFF = 0.3;

            if (similarity < SIMILARITY_CUTOFF) {
                createEmbeddingOnlyCandidate(cvFile, similarity);
                log.info("=== PIPELINE HOÀN TẤT (SINGLE CV): Bị lọc (EMBEDDING_ONLY) ===");
                return;
            }

            // PHASE 3: LLM EVALUATION
            log.info("Phase 3/4 (Single CV): LLM Evaluation...");
            Map<String, Double> weights = parseCriteriaWeights(job.getCriteriaJson());

            try {
                JsonNode evaluation = llmEvaluationService.evaluateAndExtract(
                        cvFile.getParsedText(), jdText, job.getCriteriaJson(), weights);

                Candidate candidate = createOrGetCandidate(cvFile, evaluation);
                computeHybridScoreAndSave(candidate, evaluation, weights, similarity);
                
                log.info("=== PIPELINE HOÀN TẤT (SINGLE CV) ===");
                
                // Notify HR
                try {
                    String title = "AI Đánh giá xong: " + candidate.getDisplayName();
                    String message = "CV " + cvFile.getOriginalFilename() + " đã có kết quả điểm AI.";
                    String link = "/candidates/" + candidate.getCandidateId();
                    notificationService.createNotification(job.getOrganization().getOrganizationId(), title, message, link);
                } catch (Exception e) {
                    log.error("Failed to create notification", e);
                }

            } catch (Exception e) {
                log.error("LLM failed cho CV {}: {}", cvFile.getOriginalFilename(), e.getMessage());
                createFallbackCandidate(cvFile, similarity);
            }

        } catch (Exception e) {
            log.error("Pipeline (Single CV) error: {}", e.getMessage(), e);
            try {
                java.util.Optional<learning.spring.cvscreening.model.CvFile> fileOpt = cvFileRepository.findById(cvFileId);
                if (fileOpt.isPresent()) {
                    learning.spring.cvscreening.model.CvFile f = fileOpt.get();
                    f.setStatus(learning.spring.cvscreening.model.ProcessingStatus.FAILED);
                    f.setErrorMessage(e.getMessage() != null ? e.getMessage() : "Unknown pipeline error");
                    cvFileRepository.save(f);
                }
            } catch (Exception ex) {
                log.error("Could not update CV File status to FAILED: {}", ex.getMessage());
            }
        }
    }
}
