package learning.spring.cvscreening.repository;

import learning.spring.cvscreening.model.Job;
import learning.spring.cvscreening.model.JobStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface JobRepository extends JpaRepository<Job, Long> {
    List<Job> findByIsDeletedFalse();
    Page<Job> findByIsDeletedFalse(Pageable pageable);
    List<Job> findByIsDeletedTrue();
    long countByStatusAndIsDeletedFalse(JobStatus status);
    long countByIsDeletedFalse();

    @Query("""
        SELECT j FROM Job j
        WHERE j.isDeleted = false
          AND (LOWER(j.title) LIKE LOWER(CONCAT('%', :q, '%'))
               OR LOWER(j.department) LIKE LOWER(CONCAT('%', :q, '%')))
        ORDER BY j.createdAt DESC
    """)
    List<Job> searchByKeyword(@Param("q") String keyword);

    // === Tenant-scoped queries ===

    List<Job> findByOrganizationOrganizationIdAndIsDeletedFalse(Long orgId);
    List<Job> findByOrganizationOrganizationIdAndIsDeletedTrue(Long orgId);
    Page<Job> findByOrganizationOrganizationIdAndIsDeletedFalse(Long orgId, Pageable pageable);
    long countByStatusAndIsDeletedFalseAndOrganizationOrganizationId(JobStatus status, Long orgId);
    long countByOrganizationOrganizationId(Long orgId);

    @Query("""
        SELECT j FROM Job j
        WHERE j.isDeleted = false
          AND j.organization.organizationId = :orgId
          AND (LOWER(j.title) LIKE LOWER(CONCAT('%', :q, '%'))
               OR LOWER(j.department) LIKE LOWER(CONCAT('%', :q, '%')))
        ORDER BY j.createdAt DESC
    """)
    List<Job> searchByKeywordAndOrganization(@Param("q") String keyword, @Param("orgId") Long orgId);

    // === Admin: Tenant-scoped + không filter status (thấy cả OPEN/CLOSED/PAUSED) ===
    @Query("""
        SELECT j FROM Job j
        WHERE j.organization.organizationId = :orgId
          AND j.isDeleted = false
        ORDER BY j.createdAt DESC
    """)
    Page<Job> findByOrgIdAndNotDeleted(@Param("orgId") Long orgId, Pageable pageable);

    // === Public portal: chỉ job OPEN + chưa xóa (DB-level filter để pagination đúng) ===
    Page<Job> findByIsDeletedFalseAndStatus(JobStatus status, Pageable pageable);
    
    Page<Job> findByIsDeletedFalseAndStatusAndDepartmentAndTitleContainingIgnoreCase(JobStatus status, String department, String title, Pageable pageable);
    
    Page<Job> findByIsDeletedFalseAndStatusAndDepartment(JobStatus status, String department, Pageable pageable);
    
    Page<Job> findByIsDeletedFalseAndStatusAndTitleContainingIgnoreCase(JobStatus status, String title, Pageable pageable);
    
    long countByIsDeletedFalseAndStatus(JobStatus status);
}
