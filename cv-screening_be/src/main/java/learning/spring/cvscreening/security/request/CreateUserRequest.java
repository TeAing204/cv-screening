package learning.spring.cvscreening.security.request;

import lombok.Data;

@Data
public class CreateUserRequest {
    private String username;
    private String email;
    private String password;
    private String role; // "ROLE_ADMIN" hoặc "ROLE_HR"
    private Long organizationId; // Tùy chọn, dùng cho Super Admin
}
