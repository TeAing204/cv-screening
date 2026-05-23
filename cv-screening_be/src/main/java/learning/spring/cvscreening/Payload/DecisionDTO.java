package learning.spring.cvscreening.payload;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class DecisionDTO {
    private Long decisionId;

    @NotNull(message = "Status is required")
    private String status;

    private String note;
    private String decidedAt;
}
