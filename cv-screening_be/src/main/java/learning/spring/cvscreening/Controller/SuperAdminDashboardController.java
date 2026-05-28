package learning.spring.cvscreening.controller;

import learning.spring.cvscreening.payload.SuperAdminDashboardDTO;
import learning.spring.cvscreening.service.interfaces.SuperAdminDashboardService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/super-admin/dashboard")
@PreAuthorize("hasRole('SUPER_ADMIN')")
public class SuperAdminDashboardController {

    @Autowired
    private SuperAdminDashboardService superAdminDashboardService;

    @GetMapping
    public ResponseEntity<SuperAdminDashboardDTO> getDashboard() {
        return new ResponseEntity<>(superAdminDashboardService.getDashboard(), HttpStatus.OK);
    }
}
