package learning.spring.cvscreening.Service;

import learning.spring.cvscreening.Payload.CandidateDetailDTO;
import learning.spring.cvscreening.Payload.CandidateResponse;
import learning.spring.cvscreening.model.DecisionStatus;

public interface CandidateService {
    CandidateResponse listCandidatesByJob(Long jobId, String search, DecisionStatus status, 
                                        String skillsLevel, String expLevel, String eduLevel, 
                                        Double minScore, Double maxScore, 
                                        Integer pageNumber, Integer pageSize, 
                                        String sortBy, String sortOrder);
    CandidateDetailDTO getCandidateDetail(Long candidateId);
    learning.spring.cvscreening.Payload.DecisionDTO makeDecision(Long candidateId, learning.spring.cvscreening.Payload.DecisionDTO decisionDTO);
    
    CandidateResponse getTrashCandidates(Long jobId, Integer pageNumber, Integer pageSize);
    void softDeleteCandidates(java.util.List<Long> candidateIds);
    void restoreCandidates(java.util.List<Long> candidateIds);
    void hardDeleteCandidates(java.util.List<Long> candidateIds);
}
