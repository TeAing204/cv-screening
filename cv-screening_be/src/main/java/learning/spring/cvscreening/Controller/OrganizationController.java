package learning.spring.cvscreening.controller;

import learning.spring.cvscreening.payload.OrganizationDTO;
import learning.spring.cvscreening.service.interfaces.OrganizationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/super-admin/organizations")
@PreAuthorize("hasRole('SUPER_ADMIN')")
public class OrganizationController {

    @Autowired
    private OrganizationService organizationService;

    @GetMapping
    public ResponseEntity<learning.spring.cvscreening.payload.OrganizationResponse> getAllOrganizations(
            @RequestParam(name = "pageNumber", defaultValue = "0", required = false) Integer pageNumber,
            @RequestParam(name = "pageSize", defaultValue = "10", required = false) Integer pageSize,
            @RequestParam(name = "sortBy", defaultValue = "createdAt", required = false) String sortBy,
            @RequestParam(name = "sortOrder", defaultValue = "desc", required = false) String sortOrder
    ) {
        return new ResponseEntity<>(organizationService.getAllOrganizations(pageNumber, pageSize, sortBy, sortOrder), HttpStatus.OK);
    }

    @GetMapping("/{id}")
    public ResponseEntity<OrganizationDTO> getOrganizationById(@PathVariable Long id) {
        return new ResponseEntity<>(organizationService.getOrganizationDetailById(id), HttpStatus.OK);
    }

    @PostMapping
    public ResponseEntity<OrganizationDTO> createOrganization(@RequestBody OrganizationDTO dto) {
        OrganizationDTO created = organizationService.createOrganization(dto);
        return new ResponseEntity<>(created, HttpStatus.CREATED);
    }

    @PostMapping("/with-admin")
    public ResponseEntity<OrganizationDTO> createOrganizationWithAdmin(@RequestBody learning.spring.cvscreening.security.request.CreateOrganizationWithAdminRequest req) {
        OrganizationDTO created = organizationService.createOrganizationWithAdmin(req, false);
        return new ResponseEntity<>(created, HttpStatus.CREATED);
    }

    @PutMapping("/{id}")
    public ResponseEntity<OrganizationDTO> updateOrganization(@PathVariable Long id, @RequestBody OrganizationDTO dto) {
        OrganizationDTO updated = organizationService.updateOrganization(id, dto);
        return new ResponseEntity<>(updated, HttpStatus.OK);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<String> deleteOrganization(@PathVariable Long id) {
        organizationService.deleteOrganization(id);
        return new ResponseEntity<>("Đã xóa tổ chức thành công", HttpStatus.OK);
    }

    @PatchMapping("/{id}/suspend")
    public ResponseEntity<OrganizationDTO> suspendOrganization(@PathVariable Long id) {
        return new ResponseEntity<>(organizationService.suspendOrganization(id), HttpStatus.OK);
    }

    @PatchMapping("/{id}/unsuspend")
    public ResponseEntity<OrganizationDTO> unsuspendOrganization(@PathVariable Long id) {
        return new ResponseEntity<>(organizationService.unsuspendOrganization(id), HttpStatus.OK);
    }

    @GetMapping("/stats")
    public ResponseEntity<OrganizationDTO> getGlobalStats() {
        return new ResponseEntity<>(organizationService.getStats(), HttpStatus.OK);
    }
}
