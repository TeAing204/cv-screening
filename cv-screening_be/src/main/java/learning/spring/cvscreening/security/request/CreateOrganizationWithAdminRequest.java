package learning.spring.cvscreening.security.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class CreateOrganizationWithAdminRequest {
    // Thông tin Organization
    @NotBlank
    private String orgName;
    @NotBlank
    private String orgSlug;
    private String orgDescription;

    // Thông tin Admin
    @NotBlank
    @Size(min = 3, max = 20)
    private String adminUsername;

    @NotBlank
    @Size(max = 50)
    @Email
    private String adminEmail;

    @NotBlank
    @Size(min = 6, max = 40)
    private String adminPassword;
}
