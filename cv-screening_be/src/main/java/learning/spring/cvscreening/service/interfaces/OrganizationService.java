package learning.spring.cvscreening.service.interfaces;

import learning.spring.cvscreening.payload.OrganizationDTO;

import java.util.List;

public interface OrganizationService {
    OrganizationDTO createOrganization(OrganizationDTO dto);
    OrganizationDTO createOrganizationWithAdmin(learning.spring.cvscreening.security.request.CreateOrganizationWithAdminRequest req, boolean isSelfService);
    learning.spring.cvscreening.payload.OrganizationResponse getAllOrganizations(Integer pageNumber, Integer pageSize, String sortBy, String sortOrder);
    OrganizationDTO getOrganizationById(Long id);
    OrganizationDTO getOrganizationDetailById(Long id);
    OrganizationDTO updateOrganization(Long id, OrganizationDTO dto);
    void deleteOrganization(Long id);
    OrganizationDTO suspendOrganization(Long id);
    OrganizationDTO unsuspendOrganization(Long id);
    OrganizationDTO getStats();
}
