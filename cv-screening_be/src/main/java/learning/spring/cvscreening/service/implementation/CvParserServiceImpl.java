package learning.spring.cvscreening.service.implementation;

import learning.spring.cvscreening.service.interfaces.CvParserService;

import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.apache.poi.xwpf.extractor.XWPFWordExtractor;
import org.apache.poi.xwpf.usermodel.XWPFDocument;
import org.springframework.stereotype.Service;

import java.io.File;
import java.io.FileInputStream;

@Service
public class CvParserServiceImpl implements CvParserService {
    
    @Override
    public String parseText(String filePath, String mimeType) throws Exception {
        File file = new File(filePath);
        if (!file.exists()) {
            throw new Exception("File not found at " + filePath);
        }

        if (mimeType.contains("pdf")) {
            return parsePdf(file);
        } else if (mimeType.contains("wordprocessingml") || mimeType.contains("docx")) {
            return parseDocx(file);
        } else {
            throw new Exception("Unsupported file type: " + mimeType);
        }
    }

    private String parsePdf(File file) throws Exception {
        try (PDDocument document = PDDocument.load(file)) {
            PDFTextStripper stripper = new PDFTextStripper();
            return stripper.getText(document);
        }
    }

    private String parseDocx(File file) throws Exception {
        try (FileInputStream fis = new FileInputStream(file);
             XWPFDocument document = new XWPFDocument(fis);
             XWPFWordExtractor extractor = new XWPFWordExtractor(document)) {
            return extractor.getText();
        }
    }
}
