package learning.spring.cvscreening.repository;

import learning.spring.cvscreening.model.Candidate;
import learning.spring.cvscreening.model.DecisionStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.time.Instant;

public interface CandidateRepository extends JpaRepository<Candidate, Long> {

    List<Candidate> findByCvFileCvFileId(Long cvFileId);
    List<Candidate> findByCvFileCvFileIdIn(List<Long> cvFileIds);

    @Query("""
                SELECT c FROM Candidate c
                JOIN ScoreResult sr ON sr.candidate = c
                WHERE sr.job.jobId = :jobId
                  AND c.isDeleted = false
                  AND (:search IS NULL OR LOWER(c.displayName) LIKE LOWER(CONCAT('%', :search, '%'))
                       OR LOWER(c.email) LIKE LOWER(CONCAT('%', :search, '%')))
                  AND (:status IS NULL OR c.status = :status)
                  AND (:skillsLevel IS NULL OR sr.skillsLevel = :skillsLevel)
                  AND (:expLevel IS NULL OR sr.expLevel = :expLevel)
                  AND (:eduLevel IS NULL OR sr.eduLevel = :eduLevel)
                  AND (:minScore IS NULL OR sr.totalScore >= :minScore)
                  AND (:maxScore IS NULL OR sr.totalScore <= :maxScore)
            """)
    Page<Candidate> findByJobWithFilters(
            @Param("jobId") Long jobId,
            @Param("search") String search,
            @Param("status") DecisionStatus status,
            @Param("skillsLevel") String skillsLevel,
            @Param("expLevel") String expLevel,
            @Param("eduLevel") String eduLevel,
            @Param("minScore") Double minScore,
            @Param("maxScore") Double maxScore,
            Pageable pageable);

    @Query("""
                SELECT COUNT(c) FROM Candidate c
                JOIN ScoreResult sr ON sr.candidate = c
                WHERE sr.job.jobId = :jobId
                  AND c.isDeleted = false
            """)
    Long countByJobId(@Param("jobId") Long jobId);

    @Query("""
                SELECT c FROM Candidate c
                JOIN ScoreResult sr ON sr.candidate = c
                WHERE sr.job.jobId = :jobId
                  AND c.isDeleted = true
            """)
    Page<Candidate> findByJobIdAndIsDeletedTrue(@Param("jobId") Long jobId, Pageable pageable);

    long countByIsDeletedFalse();
    long countByStatusAndIsDeletedFalse(DecisionStatus status);

    @Query("""
        SELECT c FROM Candidate c
        WHERE c.isDeleted = false
          AND (LOWER(c.displayName) LIKE LOWER(CONCAT('%', :q, '%'))
               OR LOWER(c.email) LIKE LOWER(CONCAT('%', :q, '%')))
        ORDER BY c.createdAt DESC
    """)
    List<Candidate> searchByKeyword(@Param("q") String keyword);

    @Query("""
                SELECT CAST(c.createdAt AS date) AS day, COUNT(c) AS cnt
                FROM Candidate c
                WHERE c.isDeleted = false AND c.createdAt >= :since
                GROUP BY CAST(c.createdAt AS date)
                ORDER BY day
            """)
    List<Object[]> countDailyCreatedSince(@Param("since") Instant since);

    // === Tenant-scoped queries ===

    @Query("""
        SELECT COUNT(c) FROM Candidate c
        JOIN c.cvFile cf
        JOIN cf.batch b
        JOIN b.job j
        WHERE c.isDeleted = false AND j.organization.organizationId = :orgId
    """)
    long countByIsDeletedFalseAndOrgId(@Param("orgId") Long orgId);

    @Query("""
        SELECT COUNT(c) FROM Candidate c
        JOIN c.cvFile cf
        JOIN cf.batch b
        JOIN b.job j
        WHERE c.isDeleted = false AND c.status = :status AND j.organization.organizationId = :orgId
    """)
    long countByStatusAndIsDeletedFalseAndOrgId(@Param("status") DecisionStatus status, @Param("orgId") Long orgId);

    @Query("""
        SELECT c FROM Candidate c
        JOIN c.cvFile cf
        JOIN cf.batch b
        JOIN b.job j
        WHERE c.isDeleted = false
          AND j.organization.organizationId = :orgId
          AND (LOWER(c.displayName) LIKE LOWER(CONCAT('%', :q, '%'))
               OR LOWER(c.email) LIKE LOWER(CONCAT('%', :q, '%')))
        ORDER BY c.createdAt DESC
    """)
    List<Candidate> searchByKeywordAndOrgId(@Param("q") String keyword, @Param("orgId") Long orgId);

    @Query("""
        SELECT CAST(c.createdAt AS date) AS day, COUNT(c) AS cnt
        FROM Candidate c
        JOIN c.cvFile cf
        JOIN cf.batch b
        JOIN b.job j
        WHERE c.isDeleted = false AND c.createdAt >= :since AND j.organization.organizationId = :orgId
        GROUP BY CAST(c.createdAt AS date)
        ORDER BY day
    """)
    List<Object[]> countDailyCreatedSinceAndOrgId(@Param("since") Instant since, @Param("orgId") Long orgId);

    // === Export (no pagination) ===

    @Query("""
        SELECT c FROM Candidate c
        JOIN ScoreResult sr ON sr.candidate = c
        WHERE sr.job.jobId = :jobId
          AND c.isDeleted = false
          AND (:status IS NULL OR c.status = :status)
        ORDER BY sr.totalScore DESC
    """)
    List<Candidate> findAllByJobForExport(
            @Param("jobId") Long jobId,
            @Param("status") DecisionStatus status);
}
