package learning.spring.cvscreening.Repositories;

import learning.spring.cvscreening.model.Job;
import learning.spring.cvscreening.model.JobStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface JobRepository extends JpaRepository<Job, Long> {
    List<Job> findByIsDeletedFalse();
    List<Job> findByIsDeletedTrue();
    long countByStatusAndIsDeletedFalse(JobStatus status);
}
