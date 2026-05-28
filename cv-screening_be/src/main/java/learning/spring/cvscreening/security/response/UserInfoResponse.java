package learning.spring.cvscreening.security.response;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class UserInfoResponse {
    private Long id;
    private String jwtCookie;
    private String username;
    private String email;
    private List<String> roles;
    private Long organizationId;
    private String organizationName;
    private boolean mustChangePassword;

    // Constructor cho GET /api/auth/user (không có cookie)
    public UserInfoResponse(Long id, String username, String email, List<String> roles,
                            Long organizationId, String organizationName) {
        this.id = id;
        this.username = username;
        this.email = email;
        this.roles = roles;
        this.organizationId = organizationId;
        this.organizationName = organizationName;
        this.mustChangePassword = false;
    }

    // Constructor đầy đủ với mustChangePassword (dùng khi login)
    public UserInfoResponse(Long id, String username, String email, List<String> roles,
                            Long organizationId, String organizationName, boolean mustChangePassword) {
        this.id = id;
        this.username = username;
        this.email = email;
        this.roles = roles;
        this.organizationId = organizationId;
        this.organizationName = organizationName;
        this.mustChangePassword = mustChangePassword;
    }
}
