package learning.spring.cvscreening.payload;

import lombok.Data;

@Data
public class CvFileDTO {
    private Long cvFileId;
    private String originalFilename;
    private String mimeType;
    private String status;
    private String errorMessage;
    private String createdAt;
}
