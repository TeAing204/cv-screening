package learning.spring.cvscreening.controller;

import jakarta.validation.Valid;
import learning.spring.cvscreening.payload.JobDTO;
import learning.spring.cvscreening.payload.JobResponse;
import learning.spring.cvscreening.service.interfaces.JobService;
import learning.spring.cvscreening.config.AppConstants;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class JobController {

    @Autowired
    private JobService jobService;

    // ─── Admin endpoints (cần đăng nhập) ──────────────────────────────────────

    /** Endpoint cho admin portal: lấy jobs của tenant mình (cả OPEN/CLOSED/PAUSED) */
    @GetMapping("/admin/jobs")
    @PreAuthorize("hasAnyRole('ADMIN', 'HR')")
    public ResponseEntity<JobResponse> getAdminJobs(
            @RequestParam(name = "pageNumber", defaultValue = AppConstants.PAGE_NUMBER, required = false) Integer pageNumber,
            @RequestParam(name = "pageSize", defaultValue = AppConstants.PAGE_SIZE, required = false) Integer pageSize,
            @RequestParam(name = "sortBy", defaultValue = AppConstants.SORT_BY, required = false) String sortBy,
            @RequestParam(name = "sortOrder", defaultValue = AppConstants.SORT_DIR, required = false) String sortOrder) {

        JobResponse jobResponse = jobService.getAllJobs(pageNumber, pageSize, sortBy, sortOrder);
        return new ResponseEntity<>(jobResponse, HttpStatus.OK);
    }

    @GetMapping("/admin/jobs/{jobId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'HR')")
    public ResponseEntity<JobDTO> getAdminJobById(@PathVariable("jobId") Long jobId) {
        return new ResponseEntity<>(jobService.getJobById(jobId), HttpStatus.OK);
    }

    @PostMapping("/admin/jobs")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<JobDTO> createJob(@Valid @RequestBody JobDTO jobDTO) {
        JobDTO createdJob = jobService.createJob(jobDTO);
        return new ResponseEntity<>(createdJob, HttpStatus.CREATED);
    }

    @PutMapping("/admin/jobs/{jobId}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<JobDTO> updateJob(@PathVariable("jobId") Long jobId, @Valid @RequestBody JobDTO jobDTO) {
        JobDTO updatedJob = jobService.updateJob(jobId, jobDTO);
        return new ResponseEntity<>(updatedJob, HttpStatus.OK);
    }

    @DeleteMapping("/admin/jobs/{jobId}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<JobDTO> deleteJob(@PathVariable("jobId") Long jobId) {
        JobDTO deletedJob = jobService.deleteJob(jobId);
        return new ResponseEntity<>(deletedJob, HttpStatus.OK);
    }

    @GetMapping("/admin/jobs/trash")
    @PreAuthorize("hasAnyRole('ADMIN', 'HR')")
    public ResponseEntity<JobResponse> getTrashJobs() {
        return new ResponseEntity<>(jobService.getTrashJobs(), HttpStatus.OK);
    }

    @PatchMapping("/admin/jobs/{jobId}/restore")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<JobDTO> restoreJob(@PathVariable("jobId") Long jobId) {
        return new ResponseEntity<>(jobService.restoreJob(jobId), HttpStatus.OK);
    }

    @PatchMapping("/admin/jobs/{jobId}/status")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<JobDTO> updateJobStatus(@PathVariable("jobId") Long jobId, @RequestParam String status) {
        JobDTO updatedJob = jobService.updateJobStatus(jobId, status);
        return new ResponseEntity<>(updatedJob, HttpStatus.OK);
    }

    @PatchMapping("/admin/jobs/{jobId}/quota")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<JobDTO> updateJobQuota(@PathVariable("jobId") Long jobId, @RequestParam Integer targetQuota) {
        JobDTO updatedJob = jobService.updateJobQuota(jobId, targetQuota);
        return new ResponseEntity<>(updatedJob, HttpStatus.OK);
    }

    @PostMapping("/admin/jobs/{jobId}/clone")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<JobDTO> cloneJob(@PathVariable("jobId") Long jobId) {
        JobDTO clonedJob = jobService.cloneJob(jobId);
        return new ResponseEntity<>(clonedJob, HttpStatus.CREATED);
    }

    @DeleteMapping("/admin/jobs/{jobId}/hard")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<String> hardDeleteJob(@PathVariable("jobId") Long jobId) {
        jobService.hardDeleteJob(jobId);
        return new ResponseEntity<>("Job permanently deleted", HttpStatus.OK);
    }
}
