package learning.spring.cvscreening.security.request;

import lombok.Data;

@Data
public class VerifyCodeRequest {
    private String email;
    private String code;
}
