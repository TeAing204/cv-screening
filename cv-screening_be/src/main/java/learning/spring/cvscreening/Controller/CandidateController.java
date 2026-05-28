package learning.spring.cvscreening.controller;

import learning.spring.cvscreening.payload.CandidateDetailDTO;
import learning.spring.cvscreening.payload.CandidateResponse;
import learning.spring.cvscreening.service.interfaces.CandidateService;
import learning.spring.cvscreening.config.AppConstants;
import learning.spring.cvscreening.model.DecisionStatus;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import learning.spring.cvscreening.payload.DecisionDTO;

@RestController
@RequestMapping("/api")
@PreAuthorize("hasRole('ADMIN') or hasRole('HR')")
public class CandidateController {

    @Autowired
    private CandidateService candidateService;

    @GetMapping("/jobs/{jobId}/candidates")
    public ResponseEntity<CandidateResponse> listByJob(
            @PathVariable Long jobId,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) DecisionStatus status,
            @RequestParam(required = false) String skillsLevel,
            @RequestParam(required = false) String expLevel,
            @RequestParam(required = false) String eduLevel,
            @RequestParam(required = false) Double minScore,
            @RequestParam(required = false) Double maxScore,
            @RequestParam(name = "pageNumber", defaultValue = AppConstants.PAGE_NUMBER, required = false) Integer pageNumber,
            @RequestParam(name = "pageSize", defaultValue = AppConstants.PAGE_SIZE, required = false) Integer pageSize,
            @RequestParam(name = "sortBy", defaultValue = "createdAt", required = false) String sortBy,
            @RequestParam(name = "sortOrder", defaultValue = AppConstants.SORT_DIR, required = false) String sortOrder
    ) {
        CandidateResponse response = candidateService.listCandidatesByJob(
                jobId, search, status, skillsLevel, expLevel, eduLevel,
                minScore, maxScore, pageNumber, pageSize, sortBy, sortOrder
        );
        return new ResponseEntity<>(response, HttpStatus.OK);
    }

    @GetMapping("/candidates/{candidateId}")
    public ResponseEntity<CandidateDetailDTO> getCandidateDetail(@PathVariable Long candidateId) {
        return new ResponseEntity<>(candidateService.getCandidateDetail(candidateId), HttpStatus.OK);
    }

    @PostMapping("/candidates/{candidateId}/decision")
    public ResponseEntity<DecisionDTO> makeDecision(
            @PathVariable Long candidateId, 
            @RequestBody DecisionDTO decisionDTO) {
        DecisionDTO response = candidateService.makeDecision(candidateId, decisionDTO);
        return new ResponseEntity<>(response, HttpStatus.OK);
    }

    @PostMapping("/candidates/{candidateId}/re-evaluate")
    public ResponseEntity<java.util.Map<String, String>> reEvaluateCandidate(@PathVariable Long candidateId) {
        candidateService.reEvaluateCandidate(candidateId);
        return ResponseEntity.accepted().body(java.util.Map.of(
                "message", "Đang tiến hành đánh giá lại CV trong nền",
                "candidateId", candidateId.toString()
        ));
    }

    // --- TRASH & BULK ACTIONS ---
    @GetMapping("/jobs/{jobId}/candidates/trash")
    public ResponseEntity<CandidateResponse> getTrashCandidates(
            @PathVariable Long jobId,
            @RequestParam(name = "pageNumber", defaultValue = AppConstants.PAGE_NUMBER, required = false) Integer pageNumber,
            @RequestParam(name = "pageSize", defaultValue = AppConstants.PAGE_SIZE, required = false) Integer pageSize
    ) {
        CandidateResponse response = candidateService.getTrashCandidates(jobId, pageNumber, pageSize);
        return new ResponseEntity<>(response, HttpStatus.OK);
    }

    @DeleteMapping("/candidates/bulk/soft")
    public ResponseEntity<String> softDeleteBulk(@RequestBody List<Long> candidateIds) {
        candidateService.softDeleteCandidates(candidateIds);
        return new ResponseEntity<>("Candidates moved to trash successfully", HttpStatus.OK);
    }

    @PatchMapping("/candidates/bulk/restore")
    public ResponseEntity<String> restoreBulk(@RequestBody List<Long> candidateIds) {
        candidateService.restoreCandidates(candidateIds);
        return new ResponseEntity<>("Candidates restored successfully", HttpStatus.OK);
    }

    @DeleteMapping("/candidates/bulk/hard")
    public ResponseEntity<String> hardDeleteBulk(@RequestBody List<Long> candidateIds) {
        candidateService.hardDeleteCandidates(candidateIds);
        return new ResponseEntity<>("Candidates deleted permanently", HttpStatus.OK);
    }
}
