package learning.spring.cvscreening.service.implementation;

import learning.spring.cvscreening.service.interfaces.DashboardService;

import learning.spring.cvscreening.payload.DashboardDTO;
import learning.spring.cvscreening.payload.DashboardDTO.*;
import learning.spring.cvscreening.repository.*;
import learning.spring.cvscreening.model.*;
import learning.spring.cvscreening.security.TenantContext;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class DashboardServiceImpl implements DashboardService {

    @Autowired
    private JobRepository jobRepository;

    @Autowired
    private CandidateRepository candidateRepository;

    @Autowired
    private ScoreResultRepository scoreResultRepository;

    @Autowired
    private BatchRepository batchRepository;

    private static final DateTimeFormatter DATE_FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd")
            .withZone(ZoneId.systemDefault());

    @Override
    public DashboardDTO getDashboard() {
        Long orgId = TenantContext.getCurrentOrganizationId();
        DashboardDTO dto = new DashboardDTO();

        // === KPI Cards ===
        long openJobs, totalCandidates, totalScored, totalPassed;

        if (orgId != null) {
            openJobs = jobRepository.countByStatusAndIsDeletedFalseAndOrganizationOrganizationId(JobStatus.OPEN, orgId);
            totalCandidates = candidateRepository.countByIsDeletedFalseAndOrgId(orgId);
            totalScored = scoreResultRepository.countByOrgId(orgId);
            totalPassed = candidateRepository.countByStatusAndIsDeletedFalseAndOrgId(DecisionStatus.PASSED, orgId);
        } else {
            openJobs = jobRepository.countByStatusAndIsDeletedFalse(JobStatus.OPEN);
            totalCandidates = candidateRepository.countByIsDeletedFalse();
            totalScored = scoreResultRepository.count();
            totalPassed = candidateRepository.countByStatusAndIsDeletedFalse(DecisionStatus.PASSED);
        }

        dto.setTotalOpenJobs(openJobs);
        dto.setTotalCandidates(totalCandidates);
        dto.setTotalScored(totalScored);
        dto.setTotalPassed(totalPassed);

        // === Bar Chart: Candidates by Job (top 8) ===
        List<Job> activeJobs = orgId != null
                ? jobRepository.findByOrganizationOrganizationIdAndIsDeletedFalse(orgId)
                : jobRepository.findByIsDeletedFalse();

        List<JobCandidateCount> candidatesByJob = activeJobs.stream()
                .map(job -> {
                    Long count = candidateRepository.countByJobId(job.getJobId());
                    return new JobCandidateCount(
                            job.getTitle(),
                            job.getDepartment(),
                            job.getStatus().name(),
                            count != null ? count : 0L
                    );
                })
                .sorted((a, b) -> Long.compare(b.getCandidateCount(), a.getCandidateCount()))
                .limit(8)
                .collect(Collectors.toList());
        dto.setCandidatesByJob(candidatesByJob);

        // === Funnel ===
        long toReview, failed;
        if (orgId != null) {
            toReview = candidateRepository.countByStatusAndIsDeletedFalseAndOrgId(DecisionStatus.TO_REVIEW, orgId);
            failed = candidateRepository.countByStatusAndIsDeletedFalseAndOrgId(DecisionStatus.FAILED, orgId);
        } else {
            toReview = candidateRepository.countByStatusAndIsDeletedFalse(DecisionStatus.TO_REVIEW);
            failed = candidateRepository.countByStatusAndIsDeletedFalse(DecisionStatus.FAILED);
        }
        dto.setFunnelUploaded(totalCandidates);
        dto.setFunnelScored(totalScored);
        dto.setFunnelToReview(toReview);
        dto.setFunnelPassed(totalPassed);
        dto.setFunnelFailed(failed);

        // === Area Chart: Daily trends (30 days) ===
        Instant since30Days = Instant.now().minus(Duration.ofDays(30));

        List<Object[]> dailyCandidates = orgId != null
                ? candidateRepository.countDailyCreatedSinceAndOrgId(since30Days, orgId)
                : candidateRepository.countDailyCreatedSince(since30Days);
        dto.setCandidateTrend(toDailyCounts(dailyCandidates));

        List<Object[]> dailyScores = orgId != null
                ? scoreResultRepository.countDailyScoredSinceAndOrgId(since30Days, orgId)
                : scoreResultRepository.countDailyScoredSince(since30Days);
        dto.setScoreTrend(toDailyCounts(dailyScores));

        // === Histogram: Score distribution ===
        List<Object[]> distRows = orgId != null
                ? scoreResultRepository.findScoreDistributionByOrgId(orgId)
                : scoreResultRepository.findScoreDistribution();
        List<ScoreBucket> scoreBuckets = distRows.stream()
                .map(row -> new ScoreBucket((String) row[0], (Long) row[1]))
                .collect(Collectors.toList());
        dto.setScoreDistribution(scoreBuckets);

        // === Donut: Recommendation breakdown ===
        Map<String, Long> recMap = new LinkedHashMap<>();
        for (String rec : List.of("STRONG_YES", "YES", "MAYBE", "NO", "STRONG_NO")) {
            recMap.put(rec, orgId != null
                    ? scoreResultRepository.countByRecommendationAndOrgId(rec, orgId)
                    : scoreResultRepository.countByRecommendation(rec));
        }
        dto.setRecommendationBreakdown(recMap);

        // === Avg Scores ===
        Object[] avgScores = orgId != null
                ? scoreResultRepository.findAvgScoresByOrgId(orgId)
                : scoreResultRepository.findAvgScores();
        if (avgScores != null && avgScores.length == 3) {
            dto.setAvgSkillsScore(toDouble(avgScores[0]));
            dto.setAvgExpScore(toDouble(avgScores[1]));
            dto.setAvgEduScore(toDouble(avgScores[2]));
        }

        // === Recent Activities (from batches) ===
        List<Batch> recentBatches = orgId != null
                ? batchRepository.findTop10ByJobOrganizationOrganizationIdOrderByCreatedAtDesc(orgId)
                : batchRepository.findTop10ByOrderByCreatedAtDesc();

        List<RecentActivity> activities = recentBatches.stream()
                .map(batch -> {
                    String action;
                    switch (batch.getStatus()) {
                        case DONE:
                            action = "Hoàn tất đánh giá AI";
                            break;
                        case PROCESSING:
                            action = "Đang xử lý CV";
                            break;
                        case FAILED:
                            action = "Lỗi xử lý batch";
                            break;
                        default:
                            action = "Tải lên CV";
                    }
                    String detail = batch.getProgressMessage() != null
                            ? batch.getProgressMessage()
                            : "Batch #" + batch.getBatchId();
                    return new RecentActivity(
                            batch.getCreatedAt() != null ? batch.getCreatedAt().toString() : "",
                            action,
                            batch.getJob() != null ? batch.getJob().getTitle() : "N/A",
                            detail
                    );
                })
                .collect(Collectors.toList());
        dto.setRecentActivities(activities);

        // === AI-HR Agreement Analytics ===
        buildAgreementAnalytics(dto, orgId);

        return dto;
    }

    private static final Set<String> AI_PASS_RECS = Set.of("STRONG_YES", "YES");
    private static final Set<String> AI_FAIL_RECS = Set.of("NO", "STRONG_NO");

    private void buildAgreementAnalytics(DashboardDTO dto, Long orgId) {
        // 1. Agreement Matrix
        List<Object[]> matrixRows = orgId != null
                ? scoreResultRepository.findAgreementMatrixByOrgId(orgId)
                : scoreResultRepository.findAgreementMatrix();

        long aiPassHrPass = 0, aiPassHrFail = 0, aiFailHrPass = 0, aiFailHrFail = 0, aiUncertain = 0;

        for (Object[] row : matrixRows) {
            String recommendation = (String) row[0];
            DecisionStatus hrStatus = (DecisionStatus) row[1];
            long count = (Long) row[2];

            if ("MAYBE".equals(recommendation)) {
                aiUncertain += count;
            } else if (AI_PASS_RECS.contains(recommendation)) {
                if (hrStatus == DecisionStatus.PASSED) aiPassHrPass += count;
                else if (hrStatus == DecisionStatus.FAILED) aiPassHrFail += count;
            } else if (AI_FAIL_RECS.contains(recommendation)) {
                if (hrStatus == DecisionStatus.PASSED) aiFailHrPass += count;
                else if (hrStatus == DecisionStatus.FAILED) aiFailHrFail += count;
            }
        }

        long totalAgreed = aiPassHrPass + aiFailHrFail;
        long totalDisagreed = aiPassHrFail + aiFailHrPass;
        long totalDecided = totalAgreed + totalDisagreed + aiUncertain;
        long totalClearDecided = totalAgreed + totalDisagreed;
        double agreementRate = totalClearDecided > 0
                ? Math.round((double) totalAgreed / totalClearDecided * 1000.0) / 10.0
                : 0.0;

        DashboardDTO.AgreementSummary summary = new DashboardDTO.AgreementSummary(
                totalDecided, totalAgreed, aiPassHrFail, aiFailHrPass, aiUncertain,
                agreementRate, aiPassHrPass, aiPassHrFail, aiFailHrPass, aiFailHrFail
        );
        dto.setAgreementSummary(summary);

        // 2. Agreement By Job
        List<Object[]> jobRows = orgId != null
                ? scoreResultRepository.findAgreementByJobAndOrgId(orgId)
                : scoreResultRepository.findAgreementByJob();
        Map<Long, DashboardDTO.AgreementByJob> jobMap = new LinkedHashMap<>();

        for (Object[] row : jobRows) {
            Long jobId = (Long) row[0];
            String jobTitle = (String) row[1];
            String recommendation = (String) row[2];
            DecisionStatus hrStatus = (DecisionStatus) row[3];
            long count = (Long) row[4];

            DashboardDTO.AgreementByJob entry = jobMap.computeIfAbsent(jobId,
                    k -> new DashboardDTO.AgreementByJob(jobId, jobTitle, 0, 0, 0.0));

            if (!"MAYBE".equals(recommendation)) {
                entry.setTotalDecided(entry.getTotalDecided() + count);

                boolean isAgreed = (AI_PASS_RECS.contains(recommendation) && hrStatus == DecisionStatus.PASSED)
                        || (AI_FAIL_RECS.contains(recommendation) && hrStatus == DecisionStatus.FAILED);
                if (isAgreed) {
                    entry.setTotalAgreed(entry.getTotalAgreed() + count);
                }
            }
        }

        List<DashboardDTO.AgreementByJob> agreementByJob = jobMap.values().stream()
                .peek(entry -> {
                    if (entry.getTotalDecided() > 0) {
                        entry.setAgreementRate(
                                Math.round((double) entry.getTotalAgreed() / entry.getTotalDecided() * 1000.0) / 10.0
                        );
                    }
                })
                .sorted((a, b) -> Long.compare(b.getTotalDecided(), a.getTotalDecided()))
                .limit(8)
                .collect(Collectors.toList());
        dto.setAgreementByJob(agreementByJob);

        // 3. Disagreement Log (with HR notes)
        List<Object[]> logRows = orgId != null
                ? scoreResultRepository.findDisagreementLogByOrgId(orgId)
                : scoreResultRepository.findDisagreementLog();
        List<DashboardDTO.DisagreementEntry> disagreementLog = logRows.stream()
                .limit(10)
                .map(row -> new DashboardDTO.DisagreementEntry(
                        (Long) row[0],                          // candidateId
                        (String) row[1],                        // displayName
                        (String) row[2],                        // email
                        (String) row[3],                        // aiRecommendation
                        row[4] != null ? row[4].toString() : "",// hrDecision
                        row[5] instanceof Number ? ((Number) row[5]).doubleValue() : null, // totalScore
                        (String) row[6],                        // jobTitle
                        (String) row[7],                        // hrNote
                        row[8] != null ? row[8].toString() : "" // decidedAt
                ))
                .collect(Collectors.toList());
        dto.setDisagreementLog(disagreementLog);
    }

    private List<DailyCount> toDailyCounts(List<Object[]> rows) {
        return rows.stream()
                .map(row -> {
                    String dateStr;
                    if (row[0] instanceof java.sql.Date) {
                        dateStr = ((java.sql.Date) row[0]).toLocalDate().toString();
                    } else if (row[0] instanceof java.time.LocalDate) {
                        dateStr = row[0].toString();
                    } else {
                        dateStr = row[0].toString();
                    }
                    long count = (Long) row[1];
                    return new DailyCount(dateStr, count);
                })
                .collect(Collectors.toList());
    }

    private double toDouble(Object val) {
        if (val instanceof Number) return ((Number) val).doubleValue();
        return 0.0;
    }
}
