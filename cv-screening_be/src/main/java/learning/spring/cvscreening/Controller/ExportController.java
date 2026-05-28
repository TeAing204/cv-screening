package learning.spring.cvscreening.controller;

import learning.spring.cvscreening.service.interfaces.ExportService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;

@RestController
@RequestMapping("/api")
@PreAuthorize("hasRole('ADMIN') or hasRole('HR')")
public class ExportController {

    @Autowired
    private ExportService exportService;

    @GetMapping("/jobs/{jobId}/export/pdf")
    public ResponseEntity<byte[]> exportPdf(
            @PathVariable Long jobId,
            @RequestParam(defaultValue = "ALL") String status,
            @RequestParam(defaultValue = "totalScore") String sortBy,
            @RequestParam(defaultValue = "true") boolean includeCharts) {

        byte[] data = exportService.exportCandidatesToPdf(jobId, status, sortBy, includeCharts);
        String filename = "bao-cao-ung-vien-" + jobId + "-" + LocalDate.now() + ".pdf";

        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                .body(data);
    }

    @GetMapping("/jobs/{jobId}/export/excel")
    public ResponseEntity<byte[]> exportExcel(
            @PathVariable Long jobId,
            @RequestParam(defaultValue = "ALL") String status,
            @RequestParam(defaultValue = "totalScore") String sortBy) {

        byte[] data = exportService.exportCandidatesToExcel(jobId, status, sortBy);
        String filename = "bao-cao-ung-vien-" + jobId + "-" + LocalDate.now() + ".xlsx";
        String contentType = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(contentType))
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                .body(data);
    }
}
