package learning.spring.cvscreening.repository;

import learning.spring.cvscreening.model.Organization;
import learning.spring.cvscreening.model.PlanType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface OrganizationRepository extends JpaRepository<Organization, Long> {
    Optional<Organization> findBySlug(String slug);
    boolean existsByName(String name);
    boolean existsBySlug(String slug);
    long countByPlanType(PlanType planType);

    @Query("SELECT CAST(o.createdAt AS date), COUNT(o) " +
           "FROM Organization o WHERE o.createdAt >= :since " +
           "GROUP BY CAST(o.createdAt AS date) ORDER BY CAST(o.createdAt AS date)")
    List<Object[]> countDailyCreatedSince(@Param("since") Instant since);

    @Query("SELECT o.organizationId, o.name, o.slug, o.planType, " +
           "(SELECT COUNT(u) FROM User u WHERE u.organization.organizationId = o.organizationId), " +
           "(SELECT COUNT(j) FROM Job j WHERE j.organization.organizationId = o.organizationId), " +
           "(SELECT COUNT(c) FROM Candidate c JOIN c.cvFile cf JOIN cf.batch b JOIN b.job j WHERE j.organization.organizationId = o.organizationId AND c.isDeleted = false) as candCount " +
           "FROM Organization o " +
           "ORDER BY candCount DESC")
    List<Object[]> findTopOrganizationsStats(org.springframework.data.domain.Pageable pageable);

    @Query("SELECT o FROM Organization o WHERE LOWER(o.name) LIKE LOWER(CONCAT('%', :keyword, '%'))")
    List<Organization> searchByKeyword(@Param("keyword") String keyword);
}
