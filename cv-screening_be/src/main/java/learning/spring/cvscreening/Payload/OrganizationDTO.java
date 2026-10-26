package learning.spring.cvscreening.payload;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class OrganizationDTO {
    private Long organizationId;
    private String name;
    private String slug;
    private String description;
    private String logoUrl;
    private String planType;
    private Integer cvQuota;
    private Instant createdAt;
    private boolean suspended;
    private Instant suspendedAt;

    // Thống kê — chỉ dùng trong response (Super Admin dashboard)
    private Long userCount;
    private Long jobCount;
    private Long candidateCount;
}
