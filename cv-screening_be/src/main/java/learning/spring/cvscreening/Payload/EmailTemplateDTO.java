package learning.spring.cvscreening.payload;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class EmailTemplateDTO {
    private Long templateId;
    private String name;
    private String subject;
    private String body;
    private String type;
}
