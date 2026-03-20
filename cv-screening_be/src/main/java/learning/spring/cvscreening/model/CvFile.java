package learning.spring.cvscreening.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import java.time.Instant;

@Entity
@Table(name = "cv_files")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class CvFile {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long cvFileId;

    @ManyToOne(optional = false)
    @JoinColumn(name = "batch_id")
    @OnDelete(action = OnDeleteAction.CASCADE)
    private Batch batch;

    private String originalFilename;
    private String storagePath;
    private String mimeType;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ProcessingStatus status = ProcessingStatus.QUEUED;

    @Column(columnDefinition = "TEXT")
    private String errorMessage;

    @Column(columnDefinition = "LONGTEXT")
    private String parsedText;

    private Instant createdAt;

    @PrePersist
    public void prePersist() {
        this.createdAt = Instant.now();
    }
}
