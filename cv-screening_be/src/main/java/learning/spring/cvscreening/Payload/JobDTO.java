package learning.spring.cvscreening.Payload;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class JobDTO {
    private Long jobId;

    @NotBlank(message = "Title is required")
    private String title;

    @NotBlank(message = "Department is required")
    private String department;

    private String jobDescription;
    private Integer topN;
    private Integer targetQuota;
    private Integer shortlistedCount;
    private String criteriaJson;
    private String status;
    private String createdAt;
    private String updatedAt;

    // Computed field - not mapped from entity
    private Long candidatesCount;
}
