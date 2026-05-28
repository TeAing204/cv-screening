package learning.spring.cvscreening.repository;

import learning.spring.cvscreening.model.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByUsername(String username);
    Optional<User> findByEmail(String email);
    Optional<User> findByVerificationToken(String verificationToken);
    Optional<User> findByEmailAndVerificationToken(String email, String verificationToken);
    Boolean existsByUsername(String username);
    Boolean existsByEmail(String email);

    // Tenant-scoped
    List<User> findByOrganizationOrganizationId(Long orgId);
    long countByOrganizationOrganizationId(Long orgId);

    @org.springframework.data.jpa.repository.Query("SELECT u FROM User u WHERE LOWER(u.username) LIKE LOWER(CONCAT('%', :keyword, '%')) OR LOWER(u.email) LIKE LOWER(CONCAT('%', :keyword, '%'))")
    List<User> searchByKeyword(@org.springframework.data.repository.query.Param("keyword") String keyword);
}
