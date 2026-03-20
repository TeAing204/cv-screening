package learning.spring.cvscreening.Service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import learning.spring.cvscreening.Repositories.BatchRepository;
import learning.spring.cvscreening.Repositories.CandidateRepository;
import learning.spring.cvscreening.Repositories.CvFileRepository;
import learning.spring.cvscreening.Repositories.ScoreResultRepository;
import learning.spring.cvscreening.exception.ResourceNotFoundException;
import learning.spring.cvscreening.model.*;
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
    private CvParserService cvParserService;

    @Autowired
    private EmbeddingService embeddingService;

    @Autowired
    private LlmEvaluationService llmEvaluationService;

    @Value("${project.image}")
    private String imagePath;

    private final ObjectMapper objectMapper = new ObjectMapper();

    // ========== BATCH CRUD ==========

    @Override
    public Batch createBatch(Long jobId, learning.spring.cvscreening.Repositories.JobRepository jobRepository) {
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

        // Lưu file vật lý (dùng absolute path để tránh lỗi relative path trên Windows)
        String originalName = file.getOriginalFilename();
        Path uploadDir = Paths.get(imagePath).toAbsolutePath();
        if (!Files.exists(uploadDir)) Files.createDirectories(uploadDir);
        String storedName = UUID.randomUUID() + "_" + originalName;
        Path filePath = uploadDir.resolve(storedName);
        Files.copy(file.getInputStream(), filePath);

        // Tạo CvFile record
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

        log.info("=== BẮT ĐẦU PIPELINE AI ===");
        log.info("Batch #{}, {} files, Job: {}", batchId, totalFiles, job.getTitle());

        try {
            // ──────────── PHASE 1: TEXT PARSING ────────────
            log.info("Phase 1/4: Parsing CV files...");
            batch.setProgressMessage("Đang trích xuất văn bản từ CV...");
            batchRepository.save(batch);

            for (CvFile cvFile : cvFiles) {
                try {
                    log.info("  → Parsing file: {}, storagePath: {}, mimeType: {}",
                            cvFile.getOriginalFilename(), cvFile.getStoragePath(), cvFile.getMimeType());

                    // Kiểm tra file có tồn tại không
                    java.io.File physicalFile = new java.io.File(cvFile.getStoragePath());
                    if (!physicalFile.exists()) {
                        log.error("  ✗ File NOT FOUND on disk: {}", cvFile.getStoragePath());
                        throw new Exception("File not found at: " + cvFile.getStoragePath());
                    }

                    String parsedText = cvParserService.parseText(cvFile.getStoragePath(), cvFile.getMimeType());
                    if (parsedText == null || parsedText.isBlank()) {
                        log.warn("  ⚠ File parsed but content empty: {}", cvFile.getOriginalFilename());
                    }
                    cvFile.setParsedText(parsedText);
                    cvFile.setStatus(ProcessingStatus.DONE);
                    cvFileRepository.save(cvFile);
                    log.info("  ✓ Parsed OK: {} ({} chars)", cvFile.getOriginalFilename(),
                            parsedText != null ? parsedText.length() : 0);
                } catch (Exception e) {
                    log.error("  ✗ Failed to parse: {} - {}", cvFile.getOriginalFilename(), e.getMessage());
                    cvFile.setStatus(ProcessingStatus.FAILED);
                    cvFile.setErrorMessage("Parse error: " + e.getMessage());
                    cvFileRepository.save(cvFile);
                }
            }

            // Lọc ra các file đã parse thành công
            List<CvFile> parsedFiles = cvFiles.stream()
                    .filter(f -> f.getStatus() == ProcessingStatus.DONE && f.getParsedText() != null)
                    .collect(Collectors.toList());

            if (parsedFiles.isEmpty()) {
                batch.setStatus(ProcessingStatus.DONE);
                batch.setProgressMessage("Không có file nào parse được.");
                batchRepository.save(batch);
                return;
            }

            // ──────────── PHASE 2: EMBEDDING SIMILARITY (BATCH) ────────────
            // Thay vì gọi embed() từng CV một (N request riêng lẻ), ta dùng batchEmbed()
            // để gửi TẤT CẢ text CV lên API trong 1 request duy nhất → nhanh hơn 20-40 lần.
            log.info("Phase 2/4: Batch Embedding... ({} files)", parsedFiles.size());
            batch.setProgressMessage("Đang tính toán embedding similarity (batch)...");
            batchRepository.save(batch);

            // Tạo JD text & embedding (chỉ 1 text → dùng embed() đơn lẻ)
            String jdText = embeddingService.buildJdText(job.getTitle(), job.getJobDescription(), job.getCriteriaJson());
            double[] jdVector = null;
            try {
                jdVector = embeddingService.embed(jdText);
                log.info("  ✓ JD Embedding generated");
            } catch (Exception e) {
                log.warn("  ⚠ JD Embedding failed: {}", e.getMessage());
            }

            // Batch embed tất cả CV cùng lúc
            Map<Long, Double> similarityMap = new HashMap<>();

            if (jdVector != null) {
                try {
                    // Chuẩn bị danh sách text CV theo đúng thứ tự parsedFiles
                    List<String> cvTexts = parsedFiles.stream()
                            .map(CvFile::getParsedText)
                            .collect(Collectors.toList());

                    // GỌI BATCH EMBEDDING API: 1 request duy nhất cho tất cả CV
                    List<double[]> cvVectors = embeddingService.batchEmbed(cvTexts);

                    // Tính cosine similarity cho từng CV
                    for (int i = 0; i < parsedFiles.size(); i++) {
                        CvFile cvFile = parsedFiles.get(i);
                        if (i < cvVectors.size() && cvVectors.get(i).length > 0) {
                            double similarity = embeddingService.cosineSimilarity(jdVector, cvVectors.get(i));
                            similarityMap.put(cvFile.getCvFileId(), similarity);
                            log.info("  ✓ Similarity {}/{}: {} → {}", i + 1, parsedFiles.size(),
                                    cvFile.getOriginalFilename(), String.format("%.3f", similarity));
                        } else {
                            similarityMap.put(cvFile.getCvFileId(), 0.0);
                        }
                    }
                    log.info("  ✓ Batch embedding hoàn tất: {} vectors", cvVectors.size());

                } catch (Exception e) {
                    log.warn("  ⚠ Batch embedding failed, tất cả CV nhận similarity = 0: {}", e.getMessage());
                    for (CvFile cvFile : parsedFiles) {
                        similarityMap.put(cvFile.getCvFileId(), 0.0);
                    }
                }
            } else {
                // JD embedding thất bại → tất cả CV nhận similarity = 0
                for (CvFile cvFile : parsedFiles) {
                    similarityMap.put(cvFile.getCvFileId(), 0.0);
                }
            }

            // Sort by similarity (highest first) cho Phase 3
            parsedFiles.sort((a, b) -> Double.compare(
                    similarityMap.getOrDefault(b.getCvFileId(), 0.0),
                    similarityMap.getOrDefault(a.getCvFileId(), 0.0)));

            // ──────────── NGƯỠNG LỌC SIMILARITY (CUTOFF) ────────────
            // Mục đích: Chỉ đưa những CV có độ tương đồng đủ cao vào Phase 3 (LLM).
            // CV có similarity quá thấp (dưới ngưỡng) sẽ KHÔNG gọi LLM → tiết kiệm tiền + thời gian.
            //
            // CÁCH HOẠT ĐỘNG:
            // - SIMILARITY_CUTOFF = 0.3 → CV có similarity < 30% sẽ bị bỏ qua khỏi LLM.
            //   (Ví dụ: nộp CV kế toán cho job IT → similarity thường < 0.2 → tự động loại)
            // - MAX_LLM_CANDIDATES = 50 → Tối đa 50 CV được đưa vào LLM đánh giá chi tiết.
            //   (Phòng trường hợp có 500 CV đều vượt ngưỡng → giới hạn chi phí API)
            //
            // NẾU MUỐN TẮT NGƯỠNG LỌC (cho tất cả CV đi vào LLM):
            //   Đặt SIMILARITY_CUTOFF = 0.0 và MAX_LLM_CANDIDATES = Integer.MAX_VALUE
            //   Hoặc comment (//) toàn bộ block "Ngưỡng Lọc" bên dưới và đổi qualifiedFiles → parsedFiles
            double SIMILARITY_CUTOFF = 0.3;   // Ngưỡng tối thiểu để CV được LLM đánh giá
            int MAX_LLM_CANDIDATES = 50;       // Số CV tối đa đi vào Phase 3

            // Lọc: chỉ lấy CV có similarity >= ngưỡng, giới hạn tối đa MAX_LLM_CANDIDATES
            List<CvFile> qualifiedFiles = parsedFiles.stream()
                    .filter(f -> similarityMap.getOrDefault(f.getCvFileId(), 0.0) >= SIMILARITY_CUTOFF)
                    .limit(MAX_LLM_CANDIDATES)
                    .collect(Collectors.toList());

            // Những CV KHÔNG đạt ngưỡng → vẫn tạo Candidate nhưng KHÔNG gọi LLM
            // Điểm dựa trên similarity (quy về thang 100), ghi nhận scoringMethod = "EMBEDDING_ONLY"
            List<CvFile> disqualifiedFiles = parsedFiles.stream()
                    .filter(f -> similarityMap.getOrDefault(f.getCvFileId(), 0.0) < SIMILARITY_CUTOFF)
                    .collect(Collectors.toList());

            for (CvFile cvFile : disqualifiedFiles) {
                double sim = similarityMap.getOrDefault(cvFile.getCvFileId(), 0.0);
                createEmbeddingOnlyCandidate(cvFile, sim);
            }

            log.info("  → Cutoff: {} CV đạt ngưỡng (similarity >= {}), {} CV bị lọc (EMBEDDING_ONLY)",
                    qualifiedFiles.size(), SIMILARITY_CUTOFF, disqualifiedFiles.size());

            if (qualifiedFiles.isEmpty()) {
                batch.setStatus(ProcessingStatus.DONE);
                batch.setProgressMessage("Không có CV nào đạt ngưỡng similarity " + SIMILARITY_CUTOFF + " để đánh giá chi tiết.");
                batchRepository.save(batch);
                log.info("=== PIPELINE HOÀN TẤT (không CV nào đạt ngưỡng) ===");
                return;
            }

            // ──────────── PHASE 3: LLM EVALUATION ────────────
            // Chỉ đánh giá những CV qualifiedFiles (đã vượt ngưỡng cutoff)
            log.info("Phase 3/4: LLM Evaluation... ({} files, bỏ qua {} files)", qualifiedFiles.size(), disqualifiedFiles.size());

            // Parse criteria & weights
            Map<String, Double> weights = parseCriteriaWeights(job.getCriteriaJson());
            AtomicInteger processedCount = new AtomicInteger(0);
            long llmDelayMs = 4000; // Adaptive: bắt đầu 4s

            for (CvFile cvFile : qualifiedFiles) {
                int current = processedCount.incrementAndGet();
                batch.setProgressMessage(String.format("Đang AI đánh giá CV %d/%d...", current, qualifiedFiles.size()));
                batchRepository.save(batch);

                try {
                    if (current > 1) Thread.sleep(llmDelayMs);

                    // Gọi LLM
                    JsonNode evaluation = llmEvaluationService.evaluateAndExtract(
                            cvFile.getParsedText(), jdText, job.getCriteriaJson(), weights);

                    // Tạo Candidate
                    Candidate candidate = createOrGetCandidate(cvFile, evaluation);

                    // Phase 4: Tính Hybrid Score & Save
                    double similarity = similarityMap.getOrDefault(cvFile.getCvFileId(), 0.0);
                    computeHybridScoreAndSave(candidate, evaluation, weights, similarity);

                    log.info("  ✓ LLM {}/{}: {} → Score: {}", current, qualifiedFiles.size(),
                            cvFile.getOriginalFilename(), evaluation.path("skillsScore").asInt());

                } catch (Exception e) {
                    log.error("  ✗ LLM failed {}/{}: {} - {}", current, qualifiedFiles.size(),
                            cvFile.getOriginalFilename(), e.getMessage());

                    // Nếu rate limit → tăng delay
                    if (e.getMessage() != null && e.getMessage().contains("429")) {
                        llmDelayMs = Math.min(llmDelayMs * 2, 15000);
                        log.warn("  ⚠ Rate limited, tăng delay lên {}ms", llmDelayMs);
                    }

                    // Vẫn tạo Candidate với score = 0
                    createFallbackCandidate(cvFile, similarityMap.getOrDefault(cvFile.getCvFileId(), 0.0));
                }
            }

            // ──────────── HOÀN TẤT ────────────
            batch.setStatus(ProcessingStatus.DONE);
            int totalProcessed = qualifiedFiles.size() + disqualifiedFiles.size();
            batch.setProgressMessage(String.format("Hoàn tất: %d CV (LLM: %d, Embedding-only: %d)",
                    totalProcessed, qualifiedFiles.size(), disqualifiedFiles.size()));
            batchRepository.save(batch);
            log.info("=== PIPELINE HOÀN TẤT ===");

        } catch (Exception e) {
            log.error("Pipeline error: {}", e.getMessage(), e);
            batch.setStatus(ProcessingStatus.FAILED);
            batch.setProgressMessage("Lỗi pipeline: " + e.getMessage());
            batchRepository.save(batch);
        }
    }

    // ========== HELPER METHODS ==========

    private Candidate createOrGetCandidate(CvFile cvFile, JsonNode evaluation) {
        // Kiểm tra candidate đã tồn tại chưa
        List<Candidate> existing = candidateRepository.findByCvFileCvFileId(cvFile.getCvFileId());
        Candidate candidate;

        if (!existing.isEmpty()) {
            candidate = existing.get(0);
        } else {
            candidate = new Candidate();
            candidate.setCvFile(cvFile);
        }

        // Cập nhật thông tin từ LLM
        String detectedName = evaluation.path("candidateName").asText("N/A");
        if (detectedName != null && !detectedName.equals("N/A") && !detectedName.isEmpty()) {
            candidate.setDisplayName(detectedName);
        } else {
            candidate.setDisplayName(getNameFromFilename(cvFile.getOriginalFilename()));
        }

        // Cập nhật email từ LLM (nếu detect được)
        String detectedEmail = evaluation.path("candidateEmail").asText(null);
        if (detectedEmail != null && !detectedEmail.isEmpty() && detectedEmail.contains("@")) {
            candidate.setEmail(detectedEmail);
        } else if (candidate.getEmail() == null) {
            candidate.setEmail("candidate_" + cvFile.getCvFileId() + "@cv.local");
        }

        candidate.setStatus(DecisionStatus.TO_REVIEW);
        return candidateRepository.save(candidate);
    }

    private void computeHybridScoreAndSave(Candidate candidate, JsonNode evaluation,
                                           Map<String, Double> weights, double similarity) {
        // Đọc scores từ LLM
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

        // Tính level cho mỗi category
        String skillsLevel = getScoreLevel(skillsScore);
        String expLevel = getScoreLevel(expScore);
        String eduLevel = getScoreLevel(eduScore);

        // Lấy recommendation từ LLM (hoặc tính nếu thiếu)
        String recommendation = evaluation.path("recommendation").asText(null);
        if (recommendation == null || recommendation.isEmpty()) {
            recommendation = computeRecommendation(totalScore);
        }

        // Xóa ScoreResult cũ nếu có
        scoreResultRepository.findByCandidateCandidateId(candidate.getCandidateId())
                .ifPresent(scoreResultRepository::delete);

        // Tạo ScoreResult mới
        ScoreResult sr = new ScoreResult();
        sr.setCandidate(candidate);
        sr.setJob(candidate.getCvFile().getBatch().getJob());
        sr.setSkillsScore(skillsScore);
        sr.setExpScore(expScore);
        sr.setEduScore(eduScore);
        sr.setTotalScore(Math.round(totalScore * 10.0) / 10.0); // Làm tròn 1 decimal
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
        Candidate candidate = new Candidate();
        candidate.setCvFile(cvFile);
        candidate.setDisplayName(getNameFromFilename(cvFile.getOriginalFilename()));
        candidate.setEmail("candidate_" + cvFile.getCvFileId() + "@cv.local");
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

    /**
     * Tạo Candidate cho các CV KHÔNG đạt ngưỡng similarity cutoff.
     * Những CV này KHÔNG được gọi LLM (tiết kiệm thời gian + chi phí API).
     * Điểm dựa trên similarity score (quy về thang 0-100).
     * scoringMethod = "EMBEDDING_ONLY" để phân biệt với "HYBRID" (đã qua LLM).
     *
     * Nếu muốn tắt ngưỡng lọc, comment (//) phần gọi method này trong processHybridPipeline().
     */
    private void createEmbeddingOnlyCandidate(CvFile cvFile, double similarity) {
        // Kiểm tra candidate đã tồn tại chưa (tránh duplicate nếu chạy lại batch)
        List<Candidate> existing = candidateRepository.findByCvFileCvFileId(cvFile.getCvFileId());
        Candidate candidate;

        if (!existing.isEmpty()) {
            candidate = existing.get(0);
        } else {
            candidate = new Candidate();
            candidate.setCvFile(cvFile);
        }

        candidate.setDisplayName(getNameFromFilename(cvFile.getOriginalFilename()));
        if (candidate.getEmail() == null) {
            candidate.setEmail("candidate_" + cvFile.getCvFileId() + "@cv.local");
        }
        candidate.setStatus(DecisionStatus.TO_REVIEW);
        candidate = candidateRepository.save(candidate);

        // Quy similarity (0.0 - 1.0) về thang điểm 100
        // Ví dụ: similarity = 0.25 → totalScore = 25.0
        double totalScore = Math.round(similarity * 1000.0) / 10.0;

        // Xóa ScoreResult cũ nếu có
        scoreResultRepository.findByCandidateCandidateId(candidate.getCandidateId())
                .ifPresent(scoreResultRepository::delete);

        ScoreResult sr = new ScoreResult();
        sr.setCandidate(candidate);
        sr.setJob(cvFile.getBatch().getJob());
        sr.setSkillsScore(0.0);  // Không có dữ liệu LLM → 0
        sr.setExpScore(0.0);
        sr.setEduScore(0.0);
        sr.setTotalScore(totalScore);
        sr.setSkillsLevel("N/A");  // Chưa được LLM đánh giá
        sr.setExpLevel("N/A");
        sr.setEduLevel("N/A");
        sr.setSimilarityScore(Math.round(similarity * 1000.0) / 1000.0);
        sr.setScoringMethod("EMBEDDING_ONLY");  // Đánh dấu: chỉ dùng embedding, không qua LLM
        sr.setRecommendation(similarity >= 0.2 ? "MAYBE" : "NO");
        sr.setBreakdownJson("{\"note\": \"CV không đạt ngưỡng similarity cutoff, không được LLM đánh giá chi tiết.\"}");
        scoreResultRepository.save(sr);

        log.info("  → EMBEDDING_ONLY: {} (similarity={}, totalScore={})",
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
}
