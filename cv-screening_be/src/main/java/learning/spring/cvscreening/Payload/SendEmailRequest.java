package learning.spring.cvscreening.payload;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class SendEmailRequest {
    private Long templateId;
    private List<Long> candidateIds;
    private String customSubject;
    private String customBody;
}
