package learning.spring.cvscreening.payload;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.Map;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class SuperAdminDashboardDTO {

    // === KPI Cards ===
    private long totalOrganizations;
    private long totalUsers;
    private long totalJobs;
    private long totalCandidates;

    // === Tăng trưởng org theo ngày (30 ngày gần nhất) ===
    private List<DailyCount> orgGrowthTrend;

    // === Phân bổ Gói cước ===
    private Map<String, Long> planDistribution;

    // === Top Tổ chức hoạt động ===
    private List<TopOrgEntry> topOrganizations;

    // === Hoạt động gần đây toàn hệ thống ===
    private List<SystemActivity> recentActivities;

    // ─── Inner Classes ───────────────────────────────────────────────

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
    public static class TopOrgEntry {
        private Long organizationId;
        private String name;
        private String slug;
        private String planType;
        private long userCount;
        private long jobCount;
        private long candidateCount;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class SystemActivity {
        private String timestamp;
        private String action;
        private String organizationName;
        private String jobTitle;
        private String detail;
    }
}
