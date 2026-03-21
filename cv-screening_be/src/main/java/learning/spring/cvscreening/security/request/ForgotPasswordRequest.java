package learning.spring.cvscreening.security.request;

import lombok.Data;

@Data
public class ForgotPasswordRequest {
    private String email;
}
