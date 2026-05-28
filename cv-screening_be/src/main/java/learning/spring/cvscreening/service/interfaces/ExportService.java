package learning.spring.cvscreening.service.interfaces;

public interface ExportService {
    byte[] exportCandidatesToPdf(Long jobId, String statusFilter, String sortBy, boolean includeCharts);
    byte[] exportCandidatesToExcel(Long jobId, String statusFilter, String sortBy);
}
