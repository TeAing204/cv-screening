package learning.spring.cvscreening.repository;

import learning.spring.cvscreening.model.Notification;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface NotificationRepository extends JpaRepository<Notification, Long> {
    
    Page<Notification> findByOrganizationOrganizationIdOrderByCreatedAtDesc(Long orgId, Pageable pageable);
    
    long countByOrganizationOrganizationIdAndReadFalse(Long orgId);
    
    @Modifying
    @Query("UPDATE Notification n SET n.read = true WHERE n.organization.organizationId = :orgId")
    void markAllAsReadByOrgId(@Param("orgId") Long orgId);
}
