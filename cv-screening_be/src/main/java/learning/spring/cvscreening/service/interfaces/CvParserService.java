package learning.spring.cvscreening.service.interfaces;

public interface CvParserService {
    String parseText(String filePath, String mimeType) throws Exception;
}
