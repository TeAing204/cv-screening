package learning.spring.cvscreening.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import java.time.Instant;

@Entity
@Table(name = "score_results")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class ScoreResult {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long scoreResultId;

    @ManyToOne(optional = false)
    @JoinColumn(name = "job_id")
    @OnDelete(action = OnDeleteAction.CASCADE)
    private Job job;

    @OneToOne(optional = false)
    @JoinColumn(name = "candidate_id", unique = true)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private Candidate candidate;

    private Double skillsScore;
    private Double expScore;
    private Double eduScore;
    private Double totalScore;

    private String skillsLevel;
    private String expLevel;
    private String eduLevel;

    private Double similarityScore;   // 0.0 — 1.0, từ embedding cosine similarity
    private String scoringMethod;     // "hybrid" | "embedding_only"

    @Column(columnDefinition = "LONGTEXT")
    private String breakdownJson;

    private String recommendation;  // STRONG_YES, YES, MAYBE, NO, STRONG_NO

    private Instant createdAt;

    @PrePersist
    public void prePersist() {
        this.createdAt = Instant.now();
    }
}
