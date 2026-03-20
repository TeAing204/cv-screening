package learning.spring.cvscreening.Repositories;

import learning.spring.cvscreening.model.ScoreResult;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface ScoreResultRepository extends JpaRepository<ScoreResult, Long> {
    Optional<ScoreResult> findByCandidateCandidateId(Long candidateId);
    void deleteByJobJobId(Long jobId);
    void deleteByCandidateCandidateIdIn(java.util.List<Long> candidateIds);
}
