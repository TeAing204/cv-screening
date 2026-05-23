package learning.spring.cvscreening.payload;

import lombok.Data;

@Data
public class BatchDTO {
    private Long batchId;
    private Long jobId;
    private String jobTitle;
    private String status;
    private String createdAt;
}
