package learning.spring.cvscreening.service.implementation;

import learning.spring.cvscreening.model.*;
import learning.spring.cvscreening.payload.SuperAdminDashboardDTO;
import learning.spring.cvscreening.payload.SuperAdminDashboardDTO.*;
import learning.spring.cvscreening.repository.*;
import learning.spring.cvscreening.service.interfaces.SuperAdminDashboardService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class SuperAdminDashboardServiceImpl implements SuperAdminDashboardService {

    @Autowired
    private OrganizationRepository organizationRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private JobRepository jobRepository;

    @Autowired
    private CandidateRepository candidateRepository;

    @Autowired
    private BatchRepository batchRepository;

    private static final DateTimeFormatter DATE_FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd")
            .withZone(ZoneId.systemDefault());

    @Override
    public SuperAdminDashboardDTO getDashboard() {
        SuperAdminDashboardDTO dto = new SuperAdminDashboardDTO();

        // === KPI Cards ===
        dto.setTotalOrganizations(organizationRepository.count());
        dto.setTotalUsers(userRepository.count());
        dto.setTotalJobs(jobRepository.countByIsDeletedFalse());
        dto.setTotalCandidates(candidateRepository.countByIsDeletedFalse());

        // === Tăng trưởng Org theo ngày (30 ngày) ===
        Instant since30 = Instant.now().minus(Duration.ofDays(30));
        List<Object[]> orgGrowthRows = organizationRepository.countDailyCreatedSince(since30);
        dto.setOrgGrowthTrend(toDailyCounts(orgGrowthRows));

        // === Phân bổ Gói cước ===
        Map<String, Long> planDist = new LinkedHashMap<>();
        for (PlanType plan : PlanType.values()) {
            planDist.put(plan.name(), organizationRepository.countByPlanType(plan));
        }
        dto.setPlanDistribution(planDist);

        // === Top 5 Tổ chức hoạt động nhiều nhất (dùng count riêng, không loop N+1) ===
        List<Object[]> topOrgStats = organizationRepository.findTopOrganizationsStats(org.springframework.data.domain.PageRequest.of(0, 5));
        List<TopOrgEntry> topOrgs = topOrgStats.stream().map(row -> {
            Long orgId = (Long) row[0];
            String name = (String) row[1];
            String slug = (String) row[2];
            PlanType planType = (PlanType) row[3];
            long userCount = ((Number) row[4]).longValue();
            long jobCount = ((Number) row[5]).longValue();
            long candidateCount = ((Number) row[6]).longValue();
            return new TopOrgEntry(
                    orgId,
                    name,
                    slug,
                    planType != null ? planType.name() : "FREE",
                    userCount,
                    jobCount,
                    candidateCount
            );
        }).collect(Collectors.toList());
        dto.setTopOrganizations(topOrgs);

        // === Hoạt động gần đây toàn hệ thống (top 10 batch mới nhất) ===
        List<Batch> recentBatches = batchRepository.findTop10ByOrderByCreatedAtDesc();
        List<SystemActivity> activities = recentBatches.stream()
                .map(batch -> {
                    String action;
                    switch (batch.getStatus()) {
                        case DONE: action = "Hoàn tất đánh giá AI"; break;
                        case PROCESSING: action = "Đang xử lý CV"; break;
                        case FAILED: action = "Lỗi xử lý batch"; break;
                        default: action = "Tải lên CV";
                    }
                    String orgName = (batch.getJob() != null && batch.getJob().getOrganization() != null)
                            ? batch.getJob().getOrganization().getName()
                            : "N/A";
                    String jobTitle = batch.getJob() != null ? batch.getJob().getTitle() : "N/A";
                    String detail = batch.getProgressMessage() != null
                            ? batch.getProgressMessage()
                            : "Batch #" + batch.getBatchId();
                    String timestamp = batch.getCreatedAt() != null ? batch.getCreatedAt().toString() : "";
                    return new SystemActivity(timestamp, action, orgName, jobTitle, detail);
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
                    long count = ((Number) row[1]).longValue();
                    return new DailyCount(dateStr, count);
                })
                .collect(Collectors.toList());
    }
}
