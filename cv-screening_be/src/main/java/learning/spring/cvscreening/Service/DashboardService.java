package learning.spring.cvscreening.Service;

import learning.spring.cvscreening.Payload.DashboardDTO;
import learning.spring.cvscreening.Payload.DashboardDTO.*;
import learning.spring.cvscreening.Repositories.*;
import learning.spring.cvscreening.model.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class DashboardService {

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

    public DashboardDTO getDashboard() {
        DashboardDTO dto = new DashboardDTO();

        // === KPI Cards ===
        long openJobs = jobRepository.countByStatusAndIsDeletedFalse(JobStatus.OPEN);
        long totalCandidates = candidateRepository.countByIsDeletedFalse();
        long totalScored = scoreResultRepository.count();
        long totalPassed = candidateRepository.countByStatusAndIsDeletedFalse(DecisionStatus.PASSED);

        dto.setTotalOpenJobs(openJobs);
        dto.setTotalCandidates(totalCandidates);
        dto.setTotalScored(totalScored);
        dto.setTotalPassed(totalPassed);

        // === Bar Chart: Candidates by Job (top 8) ===
        List<Job> activeJobs = jobRepository.findByIsDeletedFalse();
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
        long toReview = candidateRepository.countByStatusAndIsDeletedFalse(DecisionStatus.TO_REVIEW);
        long failed = candidateRepository.countByStatusAndIsDeletedFalse(DecisionStatus.FAILED);
        dto.setFunnelUploaded(totalCandidates);
        dto.setFunnelScored(totalScored);
        dto.setFunnelToReview(toReview);
        dto.setFunnelPassed(totalPassed);
        dto.setFunnelFailed(failed);

        // === Area Chart: Daily trends (30 days) ===
        Instant since30Days = Instant.now().minus(Duration.ofDays(30));

        List<Object[]> dailyCandidates = candidateRepository.countDailyCreatedSince(since30Days);
        dto.setCandidateTrend(toDailyCounts(dailyCandidates));

        List<Object[]> dailyScores = scoreResultRepository.countDailyScoredSince(since30Days);
        dto.setScoreTrend(toDailyCounts(dailyScores));

        // === Histogram: Score distribution ===
        List<Object[]> distRows = scoreResultRepository.findScoreDistribution();
        List<ScoreBucket> scoreBuckets = distRows.stream()
                .map(row -> new ScoreBucket((String) row[0], (Long) row[1]))
                .collect(Collectors.toList());
        dto.setScoreDistribution(scoreBuckets);

        // === Donut: Recommendation breakdown ===
        Map<String, Long> recMap = new LinkedHashMap<>();
        for (String rec : List.of("STRONG_YES", "YES", "MAYBE", "NO", "STRONG_NO")) {
            recMap.put(rec, scoreResultRepository.countByRecommendation(rec));
        }
        dto.setRecommendationBreakdown(recMap);

        // === Avg Scores ===
        Object[] avgScores = scoreResultRepository.findAvgScores();
        if (avgScores != null && avgScores.length == 3) {
            dto.setAvgSkillsScore(toDouble(avgScores[0]));
            dto.setAvgExpScore(toDouble(avgScores[1]));
            dto.setAvgEduScore(toDouble(avgScores[2]));
        }

        // === Recent Activities (from batches) ===
        List<Batch> recentBatches = batchRepository.findTop10ByOrderByCreatedAtDesc();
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

        return dto;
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
