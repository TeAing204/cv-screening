package learning.spring.cvscreening.service.interfaces;

import learning.spring.cvscreening.payload.CandidateDetailDTO;
import learning.spring.cvscreening.payload.CandidateResponse;
import learning.spring.cvscreening.payload.DecisionDTO;
import learning.spring.cvscreening.model.DecisionStatus;
import java.util.List;

public interface CandidateService {
    CandidateResponse listCandidatesByJob(Long jobId, String search, DecisionStatus status, 
                                        String skillsLevel, String expLevel, String eduLevel, 
                                        Double minScore, Double maxScore, 
                                        Integer pageNumber, Integer pageSize, 
                                        String sortBy, String sortOrder);
    CandidateDetailDTO getCandidateDetail(Long candidateId);
    DecisionDTO makeDecision(Long candidateId, DecisionDTO decisionDTO);
    
    CandidateResponse getTrashCandidates(Long jobId, Integer pageNumber, Integer pageSize);
    void softDeleteCandidates(List<Long> candidateIds);
    void restoreCandidates(List<Long> candidateIds);
    void hardDeleteCandidates(List<Long> candidateIds);
}
