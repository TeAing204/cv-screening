package learning.spring.cvscreening.controller;

import learning.spring.cvscreening.payload.BatchDTO;
import learning.spring.cvscreening.payload.BatchDetailDTO;
import learning.spring.cvscreening.payload.CvFileDTO;
import learning.spring.cvscreening.repository.JobRepository;
import learning.spring.cvscreening.service.interfaces.BatchService;
import learning.spring.cvscreening.model.Batch;
import learning.spring.cvscreening.model.CvFile;
import org.modelmapper.ModelMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class BatchController {

    @Autowired
    private BatchService batchService;

    @Autowired
    private JobRepository jobRepository;

    @Autowired
    private ModelMapper modelMapper;

    @PostMapping("/admin/jobs/{jobId}/batches")
    @PreAuthorize("hasRole('ADMIN') or hasRole('HR')")
    public ResponseEntity<BatchDTO> createBatch(@PathVariable Long jobId) {
        Batch batch = batchService.createBatch(jobId);
        return new ResponseEntity<>(modelMapper.map(batch, BatchDTO.class), HttpStatus.CREATED);
    }

    @PostMapping("/batches/{batchId}/files")
    @PreAuthorize("hasRole('ADMIN') or hasRole('HR')")
    public ResponseEntity<List<CvFileDTO>> uploadFiles(@PathVariable Long batchId,
                                                       @RequestParam("files") List<MultipartFile> files) {
        List<CvFileDTO> fileDTOs = new ArrayList<>();
        for (MultipartFile file : files) {
            try {
                CvFile cvFile = batchService.uploadFile(batchId, file);
                fileDTOs.add(modelMapper.map(cvFile, CvFileDTO.class));
            } catch (Exception e) {
                // log error, skip or handle
            }
        }
        return new ResponseEntity<>(fileDTOs, HttpStatus.CREATED);
    }

    @GetMapping("/batches/{batchId}")
    @PreAuthorize("hasRole('ADMIN') or hasRole('HR')")
    public ResponseEntity<BatchDetailDTO> getBatchDetail(@PathVariable Long batchId) {
        Batch batch = batchService.getBatchById(batchId);
        return new ResponseEntity<>(modelMapper.map(batch, BatchDetailDTO.class), HttpStatus.OK);
    }

    @GetMapping("/batches/{batchId}/status")
    @PreAuthorize("hasRole('ADMIN') or hasRole('HR')")
    public ResponseEntity<Map<String, Object>> getBatchStatus(@PathVariable Long batchId) {
        Batch batch = batchService.getBatchById(batchId);
        return ResponseEntity.ok(Map.of(
                "batchId", batchId,
                "status", batch.getStatus().name(),
                "progressMessage", batch.getProgressMessage() != null ? batch.getProgressMessage() : ""
        ));
    }

    @PostMapping("/batches/{batchId}/start")
    @PreAuthorize("hasRole('ADMIN') or hasRole('HR')")
    public ResponseEntity<Map<String, String>> startProcessing(@PathVariable Long batchId) {
        batchService.processHybridPipeline(batchId);
        return ResponseEntity.accepted().body(Map.of(
                "message", "Batch processing started in background",
                "batchId", batchId.toString(),
                "statusUrl", "/api/batches/" + batchId + "/status"
        ));
    }
}
