package learning.spring.cvscreening.controller;

import learning.spring.cvscreening.exception.APIException;
import learning.spring.cvscreening.exception.ResourceNotFoundException;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import learning.spring.cvscreening.payload.JobDTO;
import learning.spring.cvscreening.payload.JobResponse;
import learning.spring.cvscreening.service.interfaces.JobService;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/public/jobs")
public class PublicJobController {

    @Autowired
    private JobService jobService;

    @Autowired
    private learning.spring.cvscreening.service.interfaces.CandidateService candidateService;

    @GetMapping
    public ResponseEntity<JobResponse> getPublicJobs(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "6") int size,
            @RequestParam(required = false) String department,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "desc") String sortOrder) {
        
        JobResponse response = jobService.getPublicJobs(page, size, department, sortBy, sortOrder);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/{jobId}")
    public ResponseEntity<JobDTO> getPublicJobDetail(@PathVariable Long jobId) {
        JobDTO dto = jobService.getPublicJobById(jobId);
        return ResponseEntity.ok(dto);
    }

    @PostMapping(value = "/{jobId}/apply", consumes = "multipart/form-data")
    public ResponseEntity<String> applyJob(
            @PathVariable("jobId") Long jobId,
            @RequestParam("file") MultipartFile file,
            @RequestParam("fullName") String fullName,
            @RequestParam("email") String email,
            @RequestParam("phone") String phone,
            @RequestParam(value = "linkedin", required = false) String linkedin,
            @RequestParam(value = "coverLetter", required = false) String coverLetter) {

        try {
            candidateService.applyJob(jobId, file, fullName, email, phone, linkedin, coverLetter);
            return new ResponseEntity<>("Ứng tuyển thành công! Chúng tôi sẽ liên hệ với bạn qua email.", HttpStatus.OK);
        } catch (APIException e) {
            return new ResponseEntity<>(e.getMessage(), HttpStatus.BAD_REQUEST);
        } catch (Exception e) {
            return new ResponseEntity<>("Lỗi khi ứng tuyển: " + e.getMessage(), HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
}
