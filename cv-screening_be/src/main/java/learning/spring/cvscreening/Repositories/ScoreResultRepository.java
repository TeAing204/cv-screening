package learning.spring.cvscreening.Repositories;

import learning.spring.cvscreening.model.ScoreResult;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface ScoreResultRepository extends JpaRepository<ScoreResult, Long> {
    Optional<ScoreResult> findByCandidateCandidateId(Long candidateId);
    void deleteByJobJobId(Long jobId);
    void deleteByCandidateCandidateIdIn(List<Long> candidateIds);

    long countByRecommendation(String recommendation);

    @Query("SELECT COALESCE(AVG(sr.skillsScore), 0), COALESCE(AVG(sr.expScore), 0), COALESCE(AVG(sr.eduScore), 0) FROM ScoreResult sr")
    Object[] findAvgScores();

    @Query("""
                SELECT CAST(sr.createdAt AS date) AS day, COUNT(sr) AS cnt
                FROM ScoreResult sr
                WHERE sr.createdAt >= :since
                GROUP BY CAST(sr.createdAt AS date)
                ORDER BY day
            """)
    List<Object[]> countDailyScoredSince(@Param("since") Instant since);

    @Query("""
                SELECT
                    CASE
                        WHEN sr.totalScore < 20 THEN '0-20'
                        WHEN sr.totalScore < 40 THEN '20-40'
                        WHEN sr.totalScore < 60 THEN '40-60'
                        WHEN sr.totalScore < 80 THEN '60-80'
                        ELSE '80-100'
                    END AS bucket,
                    COUNT(sr)
                FROM ScoreResult sr
                GROUP BY bucket
                ORDER BY bucket
            """)
    List<Object[]> findScoreDistribution();

    // === AI-HR Agreement Analytics ===

    @Query("""
                SELECT sr.recommendation, c.status, COUNT(c)
                FROM ScoreResult sr
                JOIN sr.candidate c
                WHERE c.isDeleted = false
                  AND c.status <> learning.spring.cvscreening.model.DecisionStatus.TO_REVIEW
                  AND sr.recommendation IS NOT NULL
                GROUP BY sr.recommendation, c.status
            """)
    List<Object[]> findAgreementMatrix();

    @Query("""
                SELECT sr.job.jobId, sr.job.title, sr.recommendation, c.status, COUNT(c)
                FROM ScoreResult sr
                JOIN sr.candidate c
                WHERE c.isDeleted = false
                  AND c.status <> learning.spring.cvscreening.model.DecisionStatus.TO_REVIEW
                  AND sr.recommendation IS NOT NULL
                GROUP BY sr.job.jobId, sr.job.title, sr.recommendation, c.status
            """)
    List<Object[]> findAgreementByJob();

    @Query("""
                SELECT c.candidateId, c.displayName, c.email, sr.recommendation,
                       c.status, sr.totalScore, sr.job.title, d.note, d.decidedAt
                FROM ScoreResult sr
                JOIN sr.candidate c
                JOIN Decision d ON d.candidate = c
                WHERE c.isDeleted = false
                  AND c.status <> learning.spring.cvscreening.model.DecisionStatus.TO_REVIEW
                  AND sr.recommendation IS NOT NULL
                  AND (
                    (sr.recommendation IN ('STRONG_YES', 'YES') AND c.status = learning.spring.cvscreening.model.DecisionStatus.FAILED)
                    OR
                    (sr.recommendation IN ('NO', 'STRONG_NO') AND c.status = learning.spring.cvscreening.model.DecisionStatus.PASSED)
                  )
                  AND d.decidedAt = (SELECT MAX(d2.decidedAt) FROM Decision d2 WHERE d2.candidate = c)
                ORDER BY d.decidedAt DESC
            """)
    List<Object[]> findDisagreementLog();
}
