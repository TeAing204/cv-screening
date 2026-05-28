package learning.spring.cvscreening.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import java.time.Instant;

@Entity
@Table(name = "candidates")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Candidate {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long candidateId;

    @OneToOne(optional = false)
    @JoinColumn(name = "cv_file_id", unique = true)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private CvFile cvFile;

    private String displayName;
    private String email;
    private String phone;
    private String linkedin;

    @Column(columnDefinition = "TEXT")
    private String coverLetter;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private CandidateSource source = CandidateSource.SOURCED;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private DecisionStatus status = DecisionStatus.TO_REVIEW;

    private Instant createdAt;

    @Column(nullable = false)
    private boolean isDeleted = false;
    
    private Instant deletedAt;

    @PrePersist
    public void prePersist() {
        this.createdAt = Instant.now();
        this.isDeleted = false;
    }
}
