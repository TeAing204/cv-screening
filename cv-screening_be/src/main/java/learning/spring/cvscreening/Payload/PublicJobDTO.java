package learning.spring.cvscreening.payload;

import lombok.Data;
import java.util.List;

@Data
public class PublicJobDTO {
    private Long jobId;
    private String title;
    private String department;
    private String jobDescription;
    private List<String> requirements;
    private List<String> niceToHave;
    private String status;
    private Integer targetQuota;
    private String organizationName;
    private String location;
    private String salaryRange;
    private String employmentType;
    private String deadline;
    private String createdAt;
}
