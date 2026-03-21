package learning.spring.cvscreening.Repositories;

import learning.spring.cvscreening.model.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByUsername(String username);
    Optional<User> findByEmail(String email);
    Optional<User> findByVerificationToken(String verificationToken);
    Boolean existsByUsername(String username);
    Boolean existsByEmail(String email);
}
