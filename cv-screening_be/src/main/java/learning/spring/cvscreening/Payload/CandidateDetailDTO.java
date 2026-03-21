package learning.spring.cvscreening.Payload;

import lombok.Data;

import java.util.List;

@Data
public class CandidateDetailDTO {
    private Long candidateId;
    private String displayName;
    private String email;
    private String status;
    private String createdAt;
    private String parsedText;
    private String cvFileName;
    private String breakdownJson;

    // Job info for navigation
    private Long jobId;
    private String jobTitle;

    // Score info
    private Double skillsScore;
    private Double expScore;
    private Double eduScore;
    private Double totalScore;
    private String skillsLevel;
    private String expLevel;
    private String eduLevel;
    private Double similarityScore;
    private String scoringMethod;
    private String recommendation;

    private List<DecisionDTO> decisions;
}
