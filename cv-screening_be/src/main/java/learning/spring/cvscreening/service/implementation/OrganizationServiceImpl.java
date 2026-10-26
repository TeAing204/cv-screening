package learning.spring.cvscreening.service.implementation;

import learning.spring.cvscreening.service.interfaces.OrganizationService;
import learning.spring.cvscreening.exception.APIException;
import learning.spring.cvscreening.exception.ResourceNotFoundException;
import learning.spring.cvscreening.model.Organization;
import learning.spring.cvscreening.payload.OrganizationDTO;
import learning.spring.cvscreening.repository.*;
import org.modelmapper.ModelMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import learning.spring.cvscreening.security.request.CreateOrganizationWithAdminRequest;
import learning.spring.cvscreening.service.interfaces.EmailService;
import learning.spring.cvscreening.service.interfaces.EmailTemplateService;
import learning.spring.cvscreening.model.AppRole;
import learning.spring.cvscreening.model.Role;
import learning.spring.cvscreening.model.User;
import learning.spring.cvscreening.model.PlanType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class OrganizationServiceImpl implements OrganizationService {

    @Autowired
    private OrganizationRepository organizationRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private JobRepository jobRepository;

    @Autowired
    private CandidateRepository candidateRepository;

    @Autowired
    private RoleRepository roleRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private EmailTemplateService emailTemplateService;

    @Autowired
    private EmailService emailService;

    @Autowired
    private ModelMapper modelMapper;

    @Override
    @Transactional
    public OrganizationDTO createOrganization(OrganizationDTO dto) {
        if (organizationRepository.existsByName(dto.getName())) {
            throw new APIException("Tên tổ chức đã tồn tại!");
        }
        if (organizationRepository.existsBySlug(dto.getSlug())) {
            throw new APIException("Slug đã tồn tại!");
        }

        Organization org = new Organization();
        org.setName(dto.getName());
        org.setSlug(dto.getSlug());
        org.setDescription(dto.getDescription());

        Organization saved = organizationRepository.save(org);
        
        // Seed default templates
        emailTemplateService.seedTemplatesForOrganization(saved);
        
        return toDTO(saved);
    }

    @Override
    @Transactional
    public OrganizationDTO createOrganizationWithAdmin(CreateOrganizationWithAdminRequest req, boolean isSelfService) {
        if (organizationRepository.existsByName(req.getOrgName())) {
            throw new APIException("Tên tổ chức đã tồn tại!");
        }
        if (organizationRepository.existsBySlug(req.getOrgSlug())) {
            throw new APIException("Slug đã tồn tại!");
        }
        if (userRepository.existsByUsername(req.getAdminUsername())) {
            throw new APIException("Tên đăng nhập admin đã được sử dụng!");
        }
        if (userRepository.existsByEmail(req.getAdminEmail())) {
            throw new APIException("Email admin đã được sử dụng!");
        }

        // 1. Tạo Organization
        Organization org = new Organization();
        org.setName(req.getOrgName());
        org.setSlug(req.getOrgSlug());
        org.setDescription(req.getOrgDescription());
        
        if (isSelfService) {
            org.setPlanType(PlanType.FREE);
            org.setCvQuota(100);
        } else {
            // Có thể cho Super Admin truyền plan vào, tạm fix là PRO
            org.setPlanType(PlanType.PRO);
            org.setCvQuota(1000);
        }
        
        Organization savedOrg = organizationRepository.save(org);

        // 2. Tạo User (Admin)
        User admin = new User(req.getAdminUsername(), req.getAdminEmail(), passwordEncoder.encode(req.getAdminPassword()));
        
        Role adminRole = roleRepository.findByRoleName(AppRole.ROLE_ADMIN)
                .orElseThrow(() -> new APIException("Role Admin không tồn tại trong hệ thống!"));
        
        admin.setRoles(new HashSet<>(Set.of(adminRole)));
        admin.setOrganization(savedOrg);
        
        // Disable by default để verify email
        admin.setEnabled(false);
        String otpCode = String.format("%06d", new java.util.Random().nextInt(1000000));
        admin.setVerificationToken(otpCode);
        admin.setVerificationCodeExpiry(LocalDateTime.now().plusMinutes(10));

        userRepository.save(admin);

        // 3. Seed Templates
        emailTemplateService.seedTemplatesForOrganization(savedOrg);

        // 4. Send verification OTP email
        emailService.sendVerificationEmail(admin.getEmail(), otpCode);

        return toDTO(savedOrg);
    }

    @Override
    public learning.spring.cvscreening.payload.OrganizationResponse getAllOrganizations(Integer pageNumber, Integer pageSize, String sortBy, String sortOrder) {
        Sort sort = sortOrder.equalsIgnoreCase("asc") ? Sort.by(sortBy).ascending() : Sort.by(sortBy).descending();
        Pageable pageable = PageRequest.of(pageNumber, pageSize, sort);

        Page<Organization> orgPage = organizationRepository.findAll(pageable);
        
        List<OrganizationDTO> content = orgPage.getContent().stream()
                .map(this::toDTOWithStats)
                .collect(Collectors.toList());
                
        learning.spring.cvscreening.payload.OrganizationResponse response = new learning.spring.cvscreening.payload.OrganizationResponse();
        response.setContent(content);
        response.setPageNumber(orgPage.getNumber());
        response.setPageSize(orgPage.getSize());
        response.setTotalElements(orgPage.getTotalElements());
        response.setTotalPages(orgPage.getTotalPages());
        response.setLastPage(orgPage.isLast());
        
        return response;
    }

    @Override
    public OrganizationDTO getOrganizationById(Long id) {
        Organization org = organizationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Organization", "id", id));
        return toDTO(org);
    }

    @Override
    public OrganizationDTO getOrganizationDetailById(Long id) {
        Organization org = organizationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Organization", "id", id));
        return toDTOWithStats(org);
    }

    @Override
    @Transactional
    public OrganizationDTO updateOrganization(Long id, OrganizationDTO dto) {
        Organization org = organizationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Organization", "id", id));

        // Kiểm tra unique nếu thay đổi
        if (!org.getName().equals(dto.getName()) && organizationRepository.existsByName(dto.getName())) {
            throw new APIException("Tên tổ chức đã tồn tại!");
        }
        if (!org.getSlug().equals(dto.getSlug()) && organizationRepository.existsBySlug(dto.getSlug())) {
            throw new APIException("Slug đã tồn tại!");
        }

        org.setName(dto.getName());
        org.setSlug(dto.getSlug());
        org.setDescription(dto.getDescription());

        Organization saved = organizationRepository.save(org);
        return toDTO(saved);
    }

    @Override
    @Transactional
    public void deleteOrganization(Long id) {
        if (!organizationRepository.existsById(id)) {
            throw new ResourceNotFoundException("Organization", "id", id);
        }
        // Không cho phép hard delete nữa — dùng suspend thay thế
        throw new APIException("Không hỗ trợ xóa vĩnh viễn tổ chức. Vui lòng sử dụng chức năng Vô hiệu hóa.");
    }

    @Override
    @Transactional
    public OrganizationDTO suspendOrganization(Long id) {
        Organization org = organizationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Organization", "id", id));

        if (org.isSuspended()) {
            throw new APIException("Tổ chức này đã bị vô hiệu hóa trước đó.");
        }

        org.setSuspended(true);
        org.setSuspendedAt(java.time.Instant.now());
        organizationRepository.save(org);

        // Disable tất cả user thuộc tổ chức này
        userRepository.findByOrganizationOrganizationId(id).forEach(user -> {
            user.setEnabled(false);
            userRepository.save(user);
        });

        return toDTOWithStats(org);
    }

    @Override
    @Transactional
    public OrganizationDTO unsuspendOrganization(Long id) {
        Organization org = organizationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Organization", "id", id));

        if (!org.isSuspended()) {
            throw new APIException("Tổ chức này đang hoạt động bình thường.");
        }

        org.setSuspended(false);
        org.setSuspendedAt(null);
        organizationRepository.save(org);

        // Re-enable tất cả user thuộc tổ chức này
        userRepository.findByOrganizationOrganizationId(id).forEach(user -> {
            user.setEnabled(true);
            userRepository.save(user);
        });

        return toDTOWithStats(org);
    }

    @Override
    public OrganizationDTO getStats() {
        OrganizationDTO stats = new OrganizationDTO();
        stats.setUserCount(userRepository.count());
        stats.setJobCount(jobRepository.count());
        stats.setCandidateCount(candidateRepository.countByIsDeletedFalse());
        return stats;
    }

    // === Helpers ===

    private OrganizationDTO toDTO(Organization org) {
        return modelMapper.map(org, OrganizationDTO.class);
    }

    private OrganizationDTO toDTOWithStats(Organization org) {
        OrganizationDTO dto = modelMapper.map(org, OrganizationDTO.class);
        dto.setUserCount(userRepository.countByOrganizationOrganizationId(org.getOrganizationId()));
        dto.setJobCount(jobRepository.countByOrganizationOrganizationId(org.getOrganizationId()));
        dto.setCandidateCount(candidateRepository.countByIsDeletedFalseAndOrgId(org.getOrganizationId()));
        return dto;
    }
}
