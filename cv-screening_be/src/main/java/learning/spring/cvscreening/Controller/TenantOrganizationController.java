package learning.spring.cvscreening.controller;

import learning.spring.cvscreening.payload.OrganizationDTO;
import learning.spring.cvscreening.security.TenantContext;
import learning.spring.cvscreening.service.interfaces.OrganizationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/tenant/organizations")
public class TenantOrganizationController {

    @Autowired
    private OrganizationService organizationService;

    @GetMapping("/me")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<OrganizationDTO> getMyOrganization() {
        Long tenantId = TenantContext.getCurrentOrganizationId();
        if (tenantId == null) {
            return new ResponseEntity<>(HttpStatus.FORBIDDEN);
        }
        return new ResponseEntity<>(organizationService.getOrganizationDetailById(tenantId), HttpStatus.OK);
    }

    @PutMapping("/me")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<OrganizationDTO> updateMyOrganization(@RequestBody OrganizationDTO dto) {
        Long tenantId = TenantContext.getCurrentOrganizationId();
        if (tenantId == null) {
            return new ResponseEntity<>(HttpStatus.FORBIDDEN);
        }
        OrganizationDTO updated = organizationService.updateOrganization(tenantId, dto);
        return new ResponseEntity<>(updated, HttpStatus.OK);
    }
}
