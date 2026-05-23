package learning.spring.cvscreening.payload;

import lombok.Data;

import java.util.List;

@Data
public class BatchDetailDTO {
    private Long batchId;
    private Long jobId;
    private String jobTitle;
    private String status;
    private String createdAt;
    private List<CvFileDTO> files;
}
