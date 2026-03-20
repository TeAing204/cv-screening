package learning.spring.cvscreening.security.request;

import lombok.Data;

@Data
public class CreateUserRequest {
    private String username;
    private String email;
    private String password;
    private String role; // "ROLE_ADMIN" hoặc "ROLE_HR"
}
