package learning.spring.cvscreening.service.implementation;

import learning.spring.cvscreening.service.interfaces.SearchService;

import learning.spring.cvscreening.payload.GlobalSearchDTO;
import learning.spring.cvscreening.repository.CandidateRepository;
import learning.spring.cvscreening.repository.JobRepository;
import learning.spring.cvscreening.repository.ScoreResultRepository;
import learning.spring.cvscreening.model.Candidate;
import learning.spring.cvscreening.model.Job;
import learning.spring.cvscreening.model.ScoreResult;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class SearchServiceImpl implements SearchService {

    @Autowired
    private JobRepository jobRepository;

    @Autowired
    private CandidateRepository candidateRepository;

    @Autowired
    private ScoreResultRepository scoreResultRepository;

    @Override
    public GlobalSearchDTO globalSearch(String keyword, int limit) {
        GlobalSearchDTO result = new GlobalSearchDTO();

        // Search jobs
        List<Job> jobs = jobRepository.searchByKeyword(keyword);
        List<GlobalSearchDTO.JobHit> jobHits = jobs.stream()
                .limit(limit)
                .map(j -> {
                    GlobalSearchDTO.JobHit hit = new GlobalSearchDTO.JobHit();
                    hit.setJobId(j.getJobId());
                    hit.setTitle(j.getTitle());
                    hit.setDepartment(j.getDepartment());
                    hit.setStatus(j.getStatus().name());
                    return hit;
                })
                .collect(Collectors.toList());
        result.setJobs(jobHits);

        // Search candidates by displayName or email
        List<Candidate> candidates = candidateRepository.searchByKeyword(keyword);
        List<GlobalSearchDTO.CandidateHit> candidateHits = candidates.stream()
                .limit(limit)
                .map(c -> {
                    GlobalSearchDTO.CandidateHit hit = new GlobalSearchDTO.CandidateHit();
                    hit.setCandidateId(c.getCandidateId());
                    hit.setDisplayName(c.getDisplayName());
                    hit.setEmail(c.getEmail());
                    hit.setStatus(c.getStatus().name());

                    // Get score and job info from ScoreResult
                    Optional<ScoreResult> sr = scoreResultRepository.findByCandidateCandidateId(c.getCandidateId());
                    sr.ifPresent(s -> {
                        hit.setTotalScore(s.getTotalScore());
                        if (s.getJob() != null) {
                            hit.setJobId(s.getJob().getJobId());
                            hit.setJobTitle(s.getJob().getTitle());
                        }
                    });

                    return hit;
                })
                .collect(Collectors.toList());
        result.setCandidates(candidateHits);

        return result;
    }
}
