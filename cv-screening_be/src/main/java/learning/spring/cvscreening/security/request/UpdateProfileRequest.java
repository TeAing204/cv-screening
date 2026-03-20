package learning.spring.cvscreening.security.request;

import lombok.Data;

@Data
public class UpdateProfileRequest {
    private String username;
    private String email;
}
