package learning.spring.cvscreening.service.implementation;

import learning.spring.cvscreening.service.interfaces.SearchService;

import learning.spring.cvscreening.payload.GlobalSearchDTO;
import learning.spring.cvscreening.repository.CandidateRepository;
import learning.spring.cvscreening.repository.JobRepository;
import learning.spring.cvscreening.repository.ScoreResultRepository;
import learning.spring.cvscreening.repository.OrganizationRepository;
import learning.spring.cvscreening.repository.UserRepository;
import learning.spring.cvscreening.model.Candidate;
import learning.spring.cvscreening.model.Job;
import learning.spring.cvscreening.model.ScoreResult;
import learning.spring.cvscreening.model.Organization;
import learning.spring.cvscreening.model.User;
import learning.spring.cvscreening.security.TenantContext;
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

    @Autowired
    private OrganizationRepository organizationRepository;

    @Autowired
    private UserRepository userRepository;

    @Override
    public GlobalSearchDTO globalSearch(String keyword, int limit) {
        Long orgId = TenantContext.getCurrentOrganizationId();
        GlobalSearchDTO result = new GlobalSearchDTO();

        if (orgId == null) {
            // Context Super Admin: Không trả về công việc/ứng viên, chỉ trả về Doanh nghiệp/Người dùng
            result.setJobs(java.util.Collections.emptyList());
            result.setCandidates(java.util.Collections.emptyList());

            List<Organization> orgs = organizationRepository.searchByKeyword(keyword);
            List<GlobalSearchDTO.OrganizationHit> orgHits = orgs.stream()
                    .limit(limit)
                    .map(o -> {
                        GlobalSearchDTO.OrganizationHit hit = new GlobalSearchDTO.OrganizationHit();
                        hit.setOrganizationId(o.getOrganizationId());
                        hit.setName(o.getName());
                        hit.setSlug(o.getSlug());
                        hit.setPlanType(o.getPlanType() != null ? o.getPlanType().name() : null);
                        return hit;
                    })
                    .collect(Collectors.toList());
            result.setOrganizations(orgHits);

            List<User> users = userRepository.searchByKeyword(keyword);
            List<GlobalSearchDTO.UserHit> userHits = users.stream()
                    .limit(limit)
                    .map(u -> {
                        GlobalSearchDTO.UserHit hit = new GlobalSearchDTO.UserHit();
                        hit.setUserId(u.getUserId());
                        hit.setUsername(u.getUsername());
                        hit.setEmail(u.getEmail());
                        hit.setRoles(u.getRoles().stream().map(r -> r.getRoleName().name()).collect(Collectors.joining(", ")));
                        if (u.getOrganization() != null) {
                            hit.setOrganizationName(u.getOrganization().getName());
                        }
                        return hit;
                    })
                    .collect(Collectors.toList());
            result.setUsers(userHits);

        } else {
            // Context HR/Enterprise: Trả về công việc/ứng viên, không trả về Doanh nghiệp/Người dùng
            result.setOrganizations(java.util.Collections.emptyList());
            result.setUsers(java.util.Collections.emptyList());

            List<Job> jobs = jobRepository.searchByKeywordAndOrganization(keyword, orgId);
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

            List<Candidate> candidates = candidateRepository.searchByKeywordAndOrgId(keyword, orgId);
            List<GlobalSearchDTO.CandidateHit> candidateHits = candidates.stream()
                    .limit(limit)
                    .map(c -> {
                        GlobalSearchDTO.CandidateHit hit = new GlobalSearchDTO.CandidateHit();
                        hit.setCandidateId(c.getCandidateId());
                        hit.setDisplayName(c.getDisplayName());
                        hit.setEmail(c.getEmail());
                        hit.setStatus(c.getStatus().name());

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
        }

        return result;
    }
}
