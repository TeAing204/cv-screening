package learning.spring.cvscreening.Repositories;

import learning.spring.cvscreening.model.Decision;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface DecisionRepository extends JpaRepository<Decision, Long> {
    List<Decision> findByCandidateCandidateId(Long candidateId);
    void deleteByCandidateCandidateIdIn(List<Long> candidateIds);
}
