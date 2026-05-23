package learning.spring.cvscreening.Payload;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.Map;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class DashboardDTO {

    // KPI Cards
    private long totalOpenJobs;
    private long totalCandidates;
    private long totalScored;
    private long totalPassed;

    // Bar Chart: candidates by job (top 8)
    private List<JobCandidateCount> candidatesByJob;

    // Funnel
    private long funnelUploaded;
    private long funnelScored;
    private long funnelToReview;
    private long funnelPassed;
    private long funnelFailed;

    // Area Chart: daily trends (30 days)
    private List<DailyCount> candidateTrend;
    private List<DailyCount> scoreTrend;

    // Histogram: score distribution
    private List<ScoreBucket> scoreDistribution;

    // Donut: recommendation breakdown
    private Map<String, Long> recommendationBreakdown;

    // Avg AI scores
    private double avgSkillsScore;
    private double avgExpScore;
    private double avgEduScore;

    // Recent activities
    private List<RecentActivity> recentActivities;

    // AI-HR Agreement Analytics
    private AgreementSummary agreementSummary;
    private List<AgreementByJob> agreementByJob;
    private List<DisagreementEntry> disagreementLog;

    // --- Inner DTOs ---

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class JobCandidateCount {
        private String jobTitle;
        private String department;
        private String status;
        private long candidateCount;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class DailyCount {
        private String date;
        private long count;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ScoreBucket {
        private String range;
        private long count;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class RecentActivity {
        private String timestamp;
        private String action;
        private String jobTitle;
        private String detail;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class AgreementSummary {
        private long totalDecided;
        private long totalAgreed;
        private long aiOverPositive;   // AI said PASS, HR said FAIL
        private long aiOverNegative;   // AI said FAIL, HR said PASS
        private long aiUncertain;      // AI said MAYBE
        private double agreementRate;
        // Confusion matrix
        private long aiPassHrPass;
        private long aiPassHrFail;
        private long aiFailHrPass;
        private long aiFailHrFail;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class AgreementByJob {
        private Long jobId;
        private String jobTitle;
        private long totalDecided;
        private long totalAgreed;
        private double agreementRate;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class DisagreementEntry {
        private Long candidateId;
        private String displayName;
        private String email;
        private String aiRecommendation;
        private String hrDecision;
        private Double totalScore;
        private String jobTitle;
        private String hrNote;
        private String decidedAt;
    }
}
