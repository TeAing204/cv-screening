package learning.spring.cvscreening.config;

import learning.spring.cvscreening.Repositories.RoleRepository;
import learning.spring.cvscreening.model.AppRole;
import learning.spring.cvscreening.model.Role;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class DataSeeder {

    @Bean
    public CommandLineRunner seedRoles(RoleRepository roleRepository) {
        return args -> {
            if (roleRepository.findByRoleName(AppRole.ROLE_HR).isEmpty()) {
                roleRepository.save(new Role(null, AppRole.ROLE_HR));
            }
            if (roleRepository.findByRoleName(AppRole.ROLE_ADMIN).isEmpty()) {
                roleRepository.save(new Role(null, AppRole.ROLE_ADMIN));
            }
        };
    }
}
