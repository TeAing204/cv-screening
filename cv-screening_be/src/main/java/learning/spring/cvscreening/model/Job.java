package learning.spring.cvscreening.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import java.time.Instant;

@Entity
@Table(name = "jobs")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Job {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long jobId;

    @ManyToOne(optional = false)
    @JoinColumn(name = "organization_id")
    @OnDelete(action = OnDeleteAction.CASCADE)
    private Organization organization;

    @Column(nullable = false)
    private String title;

    @Column(nullable = false)
    private String department;

    @Column(columnDefinition = "TEXT")
    private String jobDescription;

    private Integer topN = 10;

    @Column(nullable = false)
    private Integer targetQuota = 1;

    @Column(name = "shortlisted_count", nullable = false)
    private Integer shortlistedCount = 0;

    @Column(name = "current_hired", nullable = false)
    private Integer currentHired = 0;

    @Column(columnDefinition = "LONGTEXT")
    private String criteriaJson;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private JobStatus status = JobStatus.OPEN;

    // Soft delete
    @Column(nullable = false)
    private boolean isDeleted = false;

    private Instant deletedAt;

    // Audit
    private Instant createdAt;
    private Instant updatedAt;

    @PrePersist
    public void prePersist() {
        this.createdAt = Instant.now();
        this.updatedAt = Instant.now();
    }

    @PreUpdate
    public void preUpdate() {
        this.updatedAt = Instant.now();
    }
}
