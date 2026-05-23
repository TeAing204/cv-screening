package learning.spring.cvscreening.payload;

import lombok.Data;
import java.util.List;

@Data
public class GlobalSearchDTO {

    private List<JobHit> jobs;
    private List<CandidateHit> candidates;

    @Data
    public static class JobHit {
        private Long jobId;
        private String title;
        private String department;
        private String status;
        private Long candidatesCount;
    }

    @Data
    public static class CandidateHit {
        private Long candidateId;
        private String displayName;
        private String email;
        private Double totalScore;
        private String status;
        private Long jobId;
        private String jobTitle;
    }
}
