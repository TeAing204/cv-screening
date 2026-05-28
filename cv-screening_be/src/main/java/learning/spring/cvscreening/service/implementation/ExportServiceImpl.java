package learning.spring.cvscreening.service.implementation;

import com.lowagie.text.Chunk;
import com.lowagie.text.Document;
import com.lowagie.text.Element;
import com.lowagie.text.Font;
import com.lowagie.text.Image;
import com.lowagie.text.PageSize;
import com.lowagie.text.Paragraph;
import com.lowagie.text.Phrase;
import com.lowagie.text.Rectangle;
import com.lowagie.text.pdf.BaseFont;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import learning.spring.cvscreening.model.Candidate;
import learning.spring.cvscreening.model.DecisionStatus;
import learning.spring.cvscreening.model.Job;
import learning.spring.cvscreening.model.ScoreResult;
import learning.spring.cvscreening.repository.CandidateRepository;
import learning.spring.cvscreening.repository.JobRepository;
import learning.spring.cvscreening.repository.ScoreResultRepository;
import learning.spring.cvscreening.service.interfaces.ExportService;
import learning.spring.cvscreening.util.ChartExportHelper;
import org.apache.poi.ss.usermodel.BorderStyle;
import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.CellStyle;
import org.apache.poi.ss.usermodel.FillPatternType;
import org.apache.poi.ss.usermodel.HorizontalAlignment;
import org.apache.poi.ss.usermodel.IndexedColors;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.VerticalAlignment;
import org.apache.poi.xssf.usermodel.XSSFCellStyle;
import org.apache.poi.xssf.usermodel.XSSFColor;
import org.apache.poi.xssf.usermodel.XSSFFont;
import org.apache.poi.xssf.usermodel.XSSFSheet;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import javax.imageio.ImageIO;
import java.awt.*;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class ExportServiceImpl implements ExportService {

    @Autowired private CandidateRepository candidateRepository;
    @Autowired private JobRepository jobRepository;
    @Autowired private ScoreResultRepository scoreResultRepository;

    private static final DateTimeFormatter DATE_FMT =
            DateTimeFormatter.ofPattern("dd/MM/yyyy").withZone(ZoneId.of("Asia/Ho_Chi_Minh"));

    // ==================== PDF ====================
    @Override
    public byte[] exportCandidatesToPdf(Long jobId, String statusFilter, String sortBy, boolean includeCharts) {
        Job job = jobRepository.findById(jobId).orElseThrow();
        List<Candidate> candidates = loadCandidates(jobId, statusFilter);
        Map<Candidate, ScoreResult> scoreMap = buildScoreMap(candidates);

        try (ByteArrayOutputStream bos = new ByteArrayOutputStream()) {
            Document doc = new Document(PageSize.A4, 36, 36, 50, 40);
            PdfWriter writer = PdfWriter.getInstance(doc, bos);
            // --- Font (Ưu tiên Times New Roman, fallback Unicode) ---
            BaseFont bf = loadBaseFont();
            Font fontTitle  = new Font(bf, 16, Font.BOLD, java.awt.Color.BLACK);
            Font fontH2     = new Font(bf, 13, Font.BOLD, java.awt.Color.BLACK);
            Font fontBody   = new Font(bf, 11, Font.NORMAL, java.awt.Color.BLACK);
            Font fontBodyBold = new Font(bf, 11, Font.BOLD, java.awt.Color.BLACK);
            Font fontSmall  = new Font(bf, 10, Font.ITALIC, java.awt.Color.DARK_GRAY);

            // --- Footer (Page Numbers) ---
            com.lowagie.text.HeaderFooter footer = new com.lowagie.text.HeaderFooter(
                    new Phrase("Trang ", fontSmall), true);
            footer.setAlignment(Element.ALIGN_CENTER);
            footer.setBorder(Rectangle.NO_BORDER);
            doc.setFooter(footer);

            doc.open();

            // --- Header (Tối giản) ---
            Paragraph orgP = new Paragraph();
            String orgName = job.getOrganization() != null ? job.getOrganization().getName().toUpperCase() : "RECRUITAI";
            orgP.add(new Phrase(orgName + "\n", fontBodyBold));
            orgP.setAlignment(Element.ALIGN_LEFT);
            doc.add(orgP);

            Paragraph titleP = new Paragraph();
            titleP.add(new Phrase("BÁO CÁO TUYỂN DỤNG\n", fontTitle));
            titleP.add(new Phrase("Vị trí: " + job.getTitle() + " — " + job.getDepartment() + "\n", fontH2));
            titleP.add(new Phrase("Ngày xuất báo cáo: " + DATE_FMT.format(java.time.Instant.now()) + "\n", fontSmall));
            titleP.setAlignment(Element.ALIGN_CENTER);
            titleP.setSpacingBefore(10);
            titleP.setSpacingAfter(10);
            doc.add(titleP);

            // Divider (Đường kẻ đen mỏng)
            PdfPTable divider = new PdfPTable(1);
            divider.setWidthPercentage(100);
            PdfPCell divCell = new PdfPCell();
            divCell.setFixedHeight(1);
            divCell.setBackgroundColor(java.awt.Color.BLACK);
            divCell.setBorder(Rectangle.NO_BORDER);
            divider.addCell(divCell);
            doc.add(divider);
            doc.add(new Paragraph("\n"));

            // --- Summary Stats (Tối giản) ---
            long total = candidates.size();
            long passed = candidates.stream().filter(c -> c.getStatus() == DecisionStatus.PASSED).count();
            long failed = candidates.stream().filter(c -> c.getStatus() == DecisionStatus.FAILED).count();
            long toReview = candidates.stream().filter(c -> c.getStatus() == DecisionStatus.TO_REVIEW).count();
            double avgScore = scoreMap.values().stream()
                    .mapToDouble(sr -> sr.getTotalScore() != null ? sr.getTotalScore() : 0)
                    .average().orElse(0);

            doc.add(new Phrase("THỐNG KÊ TỔNG QUAN\n", fontH2));
            
            PdfPTable statsTable = new PdfPTable(2);
            statsTable.setWidthPercentage(50);
            statsTable.setHorizontalAlignment(Element.ALIGN_LEFT);
            statsTable.setSpacingBefore(10);
            statsTable.setSpacingAfter(16);
            statsTable.getDefaultCell().setBorder(Rectangle.NO_BORDER);
            statsTable.getDefaultCell().setPaddingBottom(5);

            statsTable.addCell(new Phrase("Tổng số ứng viên:", fontBody));
            statsTable.addCell(new Phrase(String.valueOf(total), fontBody));
            
            statsTable.addCell(new Phrase("Đã đạt:", fontBody));
            statsTable.addCell(new Phrase(String.valueOf(passed), fontBody));
            
            statsTable.addCell(new Phrase("Không đạt:", fontBody));
            statsTable.addCell(new Phrase(String.valueOf(failed), fontBody));
            
            statsTable.addCell(new Phrase("Chờ xem xét:", fontBody));
            statsTable.addCell(new Phrase(String.valueOf(toReview), fontBody));
            
            statsTable.addCell(new Phrase("Điểm TB Hệ thống AI:", fontBody));
            statsTable.addCell(new Phrase(String.format("%.1f", avgScore), fontBody));

            doc.add(statsTable);

            // --- Charts ---
            if (includeCharts && !candidates.isEmpty()) {
                doc.add(new Phrase("BIỂU ĐỒ PHÂN TÍCH\n\n", fontH2));
                PdfPTable chartTable = new PdfPTable(1);
                chartTable.setWidthPercentage(100);
                chartTable.setSpacingAfter(16);

                List<Double> scores = scoreMap.values().stream()
                        .map(ScoreResult::getTotalScore).collect(Collectors.toList());

                BufferedImage chartImg = ChartExportHelper.createScoreDistributionChart(scores, 1200, 800);

                ByteArrayOutputStream imgBos = new ByteArrayOutputStream();
                ImageIO.write(chartImg, "png", imgBos);
                Image pdfImg = Image.getInstance(imgBos.toByteArray());
                pdfImg.scaleToFit(300, 200);
                
                PdfPCell imgCell = new PdfPCell(pdfImg);
                imgCell.setBorder(Rectangle.NO_BORDER);
                imgCell.setHorizontalAlignment(Element.ALIGN_CENTER);
                chartTable.addCell(imgCell);

                doc.add(chartTable);
            }

            // --- Candidate Table ---
            doc.add(new Phrase("DANH SÁCH ỨNG VIÊN\n\n", fontH2));
            PdfPTable table = new PdfPTable(8);
            table.setWidthPercentage(100);
            table.setWidths(new float[]{0.4f, 2f, 2f, 0.8f, 0.8f, 0.8f, 1f, 1.4f});
            
            Font tableHeaderFont = new Font(bf, 11, Font.BOLD, java.awt.Color.BLACK);
            Font tableBodyFont = new Font(bf, 11, Font.NORMAL, java.awt.Color.BLACK);

            String[] headers = {"#", "Họ tên", "Email", "Tổng điểm", "KN", "KHN", "HV", "Trạng thái"};
            for (String h : headers) {
                PdfPCell hCell = new PdfPCell(new Phrase(h, tableHeaderFont));
                hCell.setBackgroundColor(java.awt.Color.WHITE);
                hCell.setPadding(6);
                hCell.setBorderColor(java.awt.Color.BLACK);
                hCell.setHorizontalAlignment(Element.ALIGN_CENTER);
                hCell.setVerticalAlignment(Element.ALIGN_MIDDLE);
                table.addCell(hCell);
            }

            int idx = 1;
            for (Candidate c : candidates) {
                ScoreResult sr = scoreMap.get(c);
                java.awt.Color rowBg = java.awt.Color.WHITE; // Không dùng màu nền xen kẽ

                addTableCell(table, String.valueOf(idx++), tableBodyFont, rowBg, Element.ALIGN_CENTER);
                addTableCell(table, nvl(c.getDisplayName()), tableBodyFont, rowBg, Element.ALIGN_LEFT);
                addTableCell(table, nvl(c.getEmail()), tableBodyFont, rowBg, Element.ALIGN_LEFT);
                addTableCell(table, sr != null && sr.getTotalScore() != null ?
                        String.format("%.1f", sr.getTotalScore()) : "—", tableBodyFont, rowBg, Element.ALIGN_CENTER);
                addTableCell(table, sr != null && sr.getSkillsScore() != null ?
                        String.format("%.0f", sr.getSkillsScore()) : "—", tableBodyFont, rowBg, Element.ALIGN_CENTER);
                addTableCell(table, sr != null && sr.getExpScore() != null ?
                        String.format("%.0f", sr.getExpScore()) : "—", tableBodyFont, rowBg, Element.ALIGN_CENTER);
                addTableCell(table, sr != null && sr.getEduScore() != null ?
                        String.format("%.0f", sr.getEduScore()) : "—", tableBodyFont, rowBg, Element.ALIGN_CENTER);

                String status = c.getStatus() != null ? c.getStatus().name() : "—";
                addTableCell(table, translateStatus(status), tableBodyFont, rowBg, Element.ALIGN_CENTER);
            }
            doc.add(table);

            // Footer
            doc.add(Chunk.NEWLINE);
            Paragraph bottomFooter = new Paragraph("Báo cáo được tạo tự động bởi RecruitAI • " +
                    DATE_FMT.format(java.time.Instant.now()), fontSmall);
            bottomFooter.setAlignment(Element.ALIGN_CENTER);
            doc.add(bottomFooter);

            doc.close();
            return bos.toByteArray();
        } catch (Exception e) {
            throw new RuntimeException("Lỗi tạo file PDF: " + e.getMessage(), e);
        }
    }

    // ==================== EXCEL ====================
    @Override
    public byte[] exportCandidatesToExcel(Long jobId, String statusFilter, String sortBy) {
        Job job = jobRepository.findById(jobId).orElseThrow();
        List<Candidate> candidates = loadCandidates(jobId, statusFilter);
        Map<Candidate, ScoreResult> scoreMap = buildScoreMap(candidates);

        try (XSSFWorkbook wb = new XSSFWorkbook();
             ByteArrayOutputStream bos = new ByteArrayOutputStream()) {

            // ---- Styles ----
            XSSFCellStyle headerStyle = createHeaderStyle(wb, new byte[]{19, 127, (byte)236});
            XSSFCellStyle boldStyle   = createBoldStyle(wb);
            XSSFCellStyle normalStyle = createNormalStyle(wb);
            XSSFCellStyle greenStyle  = createColorStyle(wb, new byte[]{16, (byte)185, (byte)129});
            XSSFCellStyle redStyle    = createColorStyle(wb, new byte[]{(byte)239, 68, 68});
            XSSFCellStyle amberStyle  = createColorStyle(wb, new byte[]{(byte)245, (byte)158, 11});
            XSSFCellStyle numStyle    = createNumStyle(wb);

            // ---- Sheet 1: Summary ----
            XSSFSheet summary = wb.createSheet("Tổng quan");
            summary.setColumnWidth(0, 8000);
            summary.setColumnWidth(1, 5000);

            String orgName = job.getOrganization() != null ? job.getOrganization().getName() : "RecruitAI";
            addSummaryRow(summary, wb, 0, "Tổ chức", orgName, boldStyle, normalStyle);
            addSummaryRow(summary, wb, 1, "Vị trí tuyển dụng", job.getTitle(), boldStyle, normalStyle);
            addSummaryRow(summary, wb, 2, "Phòng ban", job.getDepartment(), boldStyle, normalStyle);
            addSummaryRow(summary, wb, 3, "Ngày xuất báo cáo",
                    DATE_FMT.format(java.time.Instant.now()), boldStyle, normalStyle);
            addSummaryRow(summary, wb, 4, "Bộ lọc", filterLabel(statusFilter), boldStyle, normalStyle);
            addSummaryRow(summary, wb, 5, "Tổng ứng viên",
                    String.valueOf(candidates.size()), boldStyle, normalStyle);
            addSummaryRow(summary, wb, 6, "Đã đạt",
                    String.valueOf(candidates.stream().filter(c -> c.getStatus() == DecisionStatus.PASSED).count()), boldStyle, normalStyle);
            addSummaryRow(summary, wb, 7, "Không đạt",
                    String.valueOf(candidates.stream().filter(c -> c.getStatus() == DecisionStatus.FAILED).count()), boldStyle, normalStyle);
            addSummaryRow(summary, wb, 8, "Chờ xem xét",
                    String.valueOf(candidates.stream().filter(c -> c.getStatus() == DecisionStatus.TO_REVIEW).count()), boldStyle, normalStyle);
            double avg = scoreMap.values().stream()
                    .mapToDouble(sr -> sr.getTotalScore() != null ? sr.getTotalScore() : 0)
                    .average().orElse(0);
            addSummaryRow(summary, wb, 9, "Điểm trung bình AI",
                    String.format("%.2f", avg), boldStyle, normalStyle);

            // ---- Sheet 2: Candidate List ----
            XSSFSheet sheet = wb.createSheet("Danh sách ứng viên");
            String[] cols = {"#", "Họ tên", "Email", "Tổng điểm AI", "Kỹ năng",
                    "Kinh nghiệm", "Học vấn", "Khuyến nghị AI", "Trạng thái", "Ngày ứng tuyển"};
            int[] widths = {2000, 7000, 8000, 4000, 4000, 4000, 4000, 5000, 5000, 5000};

            Row headerRow = sheet.createRow(0);
            for (int i = 0; i < cols.length; i++) {
                sheet.setColumnWidth(i, widths[i]);
                Cell cell = headerRow.createCell(i);
                cell.setCellValue(cols[i]);
                cell.setCellStyle(headerStyle);
            }
            sheet.createFreezePane(0, 1);

            int rowNum = 1;
            for (Candidate c : candidates) {
                ScoreResult sr = scoreMap.get(c);
                Row row = sheet.createRow(rowNum++);

                setCellValue(row, 0, String.valueOf(rowNum - 1), normalStyle);
                setCellValue(row, 1, nvl(c.getDisplayName()), boldStyle);
                setCellValue(row, 2, nvl(c.getEmail()), normalStyle);

                // Score cells with color
                setNumCell(row, 3, sr != null ? sr.getTotalScore() : null, wb, numStyle);
                setNumCell(row, 4, sr != null ? sr.getSkillsScore() : null, wb, numStyle);
                setNumCell(row, 5, sr != null ? sr.getExpScore() : null, wb, numStyle);
                setNumCell(row, 6, sr != null ? sr.getEduScore() : null, wb, numStyle);

                setCellValue(row, 7, sr != null ? translateRecommendation(sr.getRecommendation()) : "—", normalStyle);

                XSSFCellStyle statusStyle = switch (c.getStatus()) {
                    case PASSED -> greenStyle;
                    case FAILED -> redStyle;
                    default     -> amberStyle;
                };
                setCellValue(row, 8, translateStatus(c.getStatus().name()), statusStyle);
                setCellValue(row, 9, c.getCreatedAt() != null ? DATE_FMT.format(c.getCreatedAt()) : "—", normalStyle);
            }

            // AutoFilter
            if (!candidates.isEmpty()) {
                sheet.setAutoFilter(new org.apache.poi.ss.util.CellRangeAddress(0, rowNum - 1, 0, cols.length - 1));
            }

            wb.write(bos);
            return bos.toByteArray();
        } catch (Exception e) {
            throw new RuntimeException("Lỗi tạo file Excel: " + e.getMessage(), e);
        }
    }

    // ==================== Helpers ====================

    private List<Candidate> loadCandidates(Long jobId, String statusFilter) {
        DecisionStatus status = null;
        if (statusFilter != null && !statusFilter.equalsIgnoreCase("ALL")) {
            try { status = DecisionStatus.valueOf(statusFilter.toUpperCase()); } catch (Exception ignored) {}
        }
        return candidateRepository.findAllByJobForExport(jobId, status);
    }

    private Map<Candidate, ScoreResult> buildScoreMap(List<Candidate> candidates) {
        Map<Candidate, ScoreResult> map = new LinkedHashMap<>();
        for (Candidate c : candidates) {
            scoreResultRepository.findByCandidateCandidateId(c.getCandidateId())
                    .ifPresent(sr -> map.put(c, sr));
        }
        return map;
    }

    private BaseFont loadBaseFont() {
        // Ưu tiên 1: Lấy font times.ttf từ resources (nếu có)
        try (java.io.InputStream is = getClass().getResourceAsStream("/fonts/times.ttf")) {
            if (is != null) {
                byte[] fontBytes = is.readAllBytes();
                java.nio.file.Path tmpPath = java.nio.file.Files.createTempFile("times", ".ttf");
                java.nio.file.Files.write(tmpPath, fontBytes);
                tmpPath.toFile().deleteOnExit();
                return BaseFont.createFont(tmpPath.toString(), BaseFont.IDENTITY_H, BaseFont.EMBEDDED);
            }
        } catch (Exception ignored) {}

        // Ưu tiên 2: Lấy font times.ttf từ Windows
        java.io.File timesWin = new java.io.File("C:/Windows/Fonts/times.ttf");
        if (timesWin.exists()) {
            try {
                return BaseFont.createFont(timesWin.getAbsolutePath(), BaseFont.IDENTITY_H, BaseFont.EMBEDDED);
            } catch (Exception ignored) {}
        }

        // Ưu tiên 3: Lấy font NotoSans từ resources
        try (java.io.InputStream is = getClass().getResourceAsStream("/fonts/NotoSans-Regular.ttf")) {
            if (is != null) {
                byte[] fontBytes = is.readAllBytes();
                java.nio.file.Path tmpPath = java.nio.file.Files.createTempFile("notosans", ".ttf");
                java.nio.file.Files.write(tmpPath, fontBytes);
                tmpPath.toFile().deleteOnExit();
                return BaseFont.createFont(tmpPath.toString(), BaseFont.IDENTITY_H, BaseFont.EMBEDDED);
            }
        } catch (Exception ignored) {}
        
        throw new RuntimeException("Không tìm thấy font Times New Roman hoặc NotoSans trong hệ thống.");
    }



    private void addTableCell(PdfPTable t, String val, Font f,
                              java.awt.Color bg, int align) {
        PdfPCell cell = new PdfPCell(new Phrase(val, f));
        if (bg != null) {
            cell.setBackgroundColor(bg);
        }
        cell.setPadding(6);
        cell.setBorderColor(java.awt.Color.BLACK);
        cell.setHorizontalAlignment(align);
        cell.setVerticalAlignment(Element.ALIGN_MIDDLE); // Căn giữa chiều dọc
        t.addCell(cell);
    }

    private void addSummaryRow(XSSFSheet s, XSSFWorkbook wb, int rowIdx,
                               String key, String val,
                               XSSFCellStyle keyStyle, XSSFCellStyle valStyle) {
        Row row = s.createRow(rowIdx);
        Cell k = row.createCell(0); k.setCellValue(key); k.setCellStyle(keyStyle);
        Cell v = row.createCell(1); v.setCellValue(val); v.setCellStyle(valStyle);
    }

    private void setCellValue(Row row, int col, String val, CellStyle style) {
        Cell cell = row.createCell(col);
        cell.setCellValue(val);
        cell.setCellStyle(style);
    }

    private void setNumCell(Row row, int col, Double val, XSSFWorkbook wb, CellStyle base) {
        Cell cell = row.createCell(col);
        if (val == null) { cell.setCellValue("—"); cell.setCellStyle(base); return; }
        cell.setCellValue(val);
        cell.setCellStyle(base);
    }

    // ---- Excel style builders ----
    private XSSFCellStyle createHeaderStyle(XSSFWorkbook wb, byte[] rgb) {
        XSSFCellStyle s = wb.createCellStyle();
        XSSFFont f = wb.createFont();
        f.setBold(true); f.setColor(IndexedColors.WHITE.getIndex()); f.setFontHeightInPoints((short) 10);
        s.setFont(f);
        s.setFillForegroundColor(new XSSFColor(rgb, null));
        s.setFillPattern(FillPatternType.SOLID_FOREGROUND);
        s.setAlignment(HorizontalAlignment.CENTER);
        s.setVerticalAlignment(VerticalAlignment.CENTER);
        setBorder(s); return s;
    }

    private XSSFCellStyle createBoldStyle(XSSFWorkbook wb) {
        XSSFCellStyle s = wb.createCellStyle();
        XSSFFont f = wb.createFont(); f.setBold(true); f.setFontHeightInPoints((short) 10);
        s.setFont(f); s.setVerticalAlignment(VerticalAlignment.CENTER); setBorder(s); return s;
    }

    private XSSFCellStyle createNormalStyle(XSSFWorkbook wb) {
        XSSFCellStyle s = wb.createCellStyle();
        XSSFFont f = wb.createFont(); f.setFontHeightInPoints((short) 10);
        s.setFont(f); s.setVerticalAlignment(VerticalAlignment.CENTER); setBorder(s); return s;
    }

    private XSSFCellStyle createNumStyle(XSSFWorkbook wb) {
        XSSFCellStyle s = wb.createCellStyle();
        XSSFFont f = wb.createFont(); f.setBold(true); f.setFontHeightInPoints((short) 10);
        s.setFont(f); s.setAlignment(HorizontalAlignment.CENTER);
        s.setVerticalAlignment(VerticalAlignment.CENTER); setBorder(s); return s;
    }

    private XSSFCellStyle createColorStyle(XSSFWorkbook wb, byte[] rgb) {
        XSSFCellStyle s = wb.createCellStyle();
        XSSFFont f = wb.createFont();
        f.setBold(true); f.setColor(IndexedColors.WHITE.getIndex()); f.setFontHeightInPoints((short) 10);
        s.setFont(f);
        s.setFillForegroundColor(new XSSFColor(rgb, null));
        s.setFillPattern(FillPatternType.SOLID_FOREGROUND);
        s.setAlignment(HorizontalAlignment.CENTER);
        s.setVerticalAlignment(VerticalAlignment.CENTER);
        setBorder(s); return s;
    }

    private void setBorder(CellStyle s) {
        s.setBorderBottom(BorderStyle.THIN); s.setBorderTop(BorderStyle.THIN);
        s.setBorderLeft(BorderStyle.THIN);  s.setBorderRight(BorderStyle.THIN);
    }

    private String nvl(String s) { return s != null ? s : "—"; }

    private String filterLabel(String f) {
        if (f == null || f.equalsIgnoreCase("ALL")) return "Tất cả ứng viên";
        return switch (f.toUpperCase()) {
            case "PASSED"    -> "Đã đạt";
            case "FAILED"    -> "Không đạt";
            case "TO_REVIEW" -> "Chờ xem xét";
            default          -> f;
        };
    }

    private String translateStatus(String s) {
        if (s == null) return "—";
        return switch (s.toUpperCase()) {
            case "PASSED"    -> "Đã đạt";
            case "FAILED"    -> "Không đạt";
            case "TO_REVIEW" -> "Chờ xem xét";
            default          -> s;
        };
    }

    private String translateRecommendation(String r) {
        if (r == null) return "—";
        return switch (r.toUpperCase()) {
            case "STRONG_YES" -> "Rất phù hợp";
            case "YES"        -> "Phù hợp";
            case "MAYBE"      -> "Cần xem xét";
            case "NO"         -> "Không phù hợp";
            case "STRONG_NO"  -> "Hoàn toàn không";
            default           -> r;
        };
    }
}
