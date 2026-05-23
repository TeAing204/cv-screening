package learning.spring.cvscreening.Repositories;

import learning.spring.cvscreening.model.Job;
import learning.spring.cvscreening.model.JobStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface JobRepository extends JpaRepository<Job, Long> {
    List<Job> findByIsDeletedFalse();
    List<Job> findByIsDeletedTrue();
    long countByStatusAndIsDeletedFalse(JobStatus status);

    @Query("""
        SELECT j FROM Job j
        WHERE j.isDeleted = false
          AND (LOWER(j.title) LIKE LOWER(CONCAT('%', :q, '%'))
               OR LOWER(j.department) LIKE LOWER(CONCAT('%', :q, '%')))
        ORDER BY j.createdAt DESC
    """)
    List<Job> searchByKeyword(@Param("q") String keyword);
}
