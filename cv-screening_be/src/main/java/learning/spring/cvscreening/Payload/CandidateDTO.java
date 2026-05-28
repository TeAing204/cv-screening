package learning.spring.cvscreening.payload;

import lombok.Data;

@Data
public class CandidateDTO {
    private Long candidateId;
    private String displayName;
    private String email;
    private String status;
    private String createdAt;
    
    private String phone;
    private String linkedin;
    private String coverLetter;
    private String source;

    // CvFile info
    private String cvFileStatus;
    private String cvFileErrorMessage;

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
    private String breakdownJson;

    private boolean isDeleted;
    private String deletedAt;
}
