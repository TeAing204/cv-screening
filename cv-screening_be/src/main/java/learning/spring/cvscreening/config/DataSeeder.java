package learning.spring.cvscreening.config;

import learning.spring.cvscreening.repository.OrganizationRepository;
import learning.spring.cvscreening.repository.RoleRepository;
import learning.spring.cvscreening.repository.UserRepository;
import learning.spring.cvscreening.model.AppRole;
import learning.spring.cvscreening.model.Organization;
import learning.spring.cvscreening.model.Role;
import learning.spring.cvscreening.model.User;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.HashSet;
import java.util.Set;

@Configuration
public class DataSeeder {

    private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);

    @Bean
    public CommandLineRunner seedRoles(RoleRepository roleRepository) {
        return args -> {
            if (roleRepository.findByRoleName(AppRole.ROLE_HR).isEmpty()) {
                roleRepository.save(new Role(null, AppRole.ROLE_HR));
            }
            if (roleRepository.findByRoleName(AppRole.ROLE_ADMIN).isEmpty()) {
                roleRepository.save(new Role(null, AppRole.ROLE_ADMIN));
            }
            if (roleRepository.findByRoleName(AppRole.ROLE_SUPER_ADMIN).isEmpty()) {
                roleRepository.save(new Role(null, AppRole.ROLE_SUPER_ADMIN));
                log.info("Đã tạo role ROLE_SUPER_ADMIN");
            }
        };
    }

    @Bean
    public CommandLineRunner seedDefaultOrganization(OrganizationRepository organizationRepository) {
        return args -> {
            if (organizationRepository.count() == 0) {
                Organization defaultOrg = new Organization("Default Organization", "default", "Tổ chức mặc định của hệ thống");
                organizationRepository.save(defaultOrg);
                log.info("Đã tạo Organization mặc định: {}", defaultOrg.getName());
            }
        };
    }

    @Bean
    public CommandLineRunner seedSuperAdmin(UserRepository userRepository,
                                            RoleRepository roleRepository,
                                            PasswordEncoder passwordEncoder) {
        return args -> {
            // Tạo Super Admin nếu chưa có
            if (userRepository.findByEmail("superadmin@recruitai.com").isEmpty()) {
                Role superAdminRole = roleRepository.findByRoleName(AppRole.ROLE_SUPER_ADMIN)
                        .orElse(null);
                if (superAdminRole == null) {
                    log.warn("ROLE_SUPER_ADMIN chưa tồn tại, bỏ qua tạo Super Admin");
                    return;
                }

                User superAdmin = new User("superadmin", "superadmin@recruitai.com",
                        passwordEncoder.encode("admin123"));
                superAdmin.setEnabled(true);
                superAdmin.setOrganization(null); // Super Admin không thuộc tổ chức nào
                superAdmin.setRoles(new HashSet<>(Set.of(superAdminRole)));
                userRepository.save(superAdmin);

                log.info("Đã tạo tài khoản Super Admin: superadmin@recruitai.com / admin123");
            }
        };
    }
}
