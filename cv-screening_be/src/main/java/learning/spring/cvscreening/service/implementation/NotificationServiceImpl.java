package learning.spring.cvscreening.service.implementation;

import learning.spring.cvscreening.exception.APIException;
import learning.spring.cvscreening.exception.ResourceNotFoundException;
import learning.spring.cvscreening.model.Notification;
import learning.spring.cvscreening.model.Organization;
import learning.spring.cvscreening.payload.NotificationDTO;
import learning.spring.cvscreening.repository.NotificationRepository;
import learning.spring.cvscreening.repository.OrganizationRepository;
import learning.spring.cvscreening.security.TenantContext;
import learning.spring.cvscreening.service.interfaces.NotificationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class NotificationServiceImpl implements NotificationService {

    @Autowired
    private NotificationRepository notificationRepository;

    @Autowired
    private OrganizationRepository organizationRepository;

    @Override
    public void createNotification(Long orgId, String title, String message, String link) {
        Organization org = organizationRepository.findById(orgId)
                .orElse(null);
        if (org == null) return;

        Notification notification = new Notification();
        notification.setOrganization(org);
        notification.setTitle(title);
        notification.setMessage(message);
        notification.setLink(link);
        notification.setRead(false);
        
        notificationRepository.save(notification);
    }

    @Override
    public Page<NotificationDTO> getNotifications(int page, int size) {
        Long orgId = TenantContext.requireOrganizationId();
        Pageable pageable = PageRequest.of(page, size);
        
        return notificationRepository.findByOrganizationOrganizationIdOrderByCreatedAtDesc(orgId, pageable)
                .map(this::mapToDTO);
    }

    @Override
    public long getUnreadCount() {
        Long orgId = TenantContext.requireOrganizationId();
        return notificationRepository.countByOrganizationOrganizationIdAndReadFalse(orgId);
    }

    @Override
    public void markAsRead(Long notificationId) {
        Long orgId = TenantContext.requireOrganizationId();
        Notification notification = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new ResourceNotFoundException("Notification", "id", notificationId));
        
        if (!notification.getOrganization().getOrganizationId().equals(orgId)) {
            throw new APIException("Bạn không có quyền truy cập thông báo này.");
        }
        
        notification.setRead(true);
        notificationRepository.save(notification);
    }

    @Override
    @Transactional
    public void markAllAsRead() {
        Long orgId = TenantContext.requireOrganizationId();
        notificationRepository.markAllAsReadByOrgId(orgId);
    }
    
    private NotificationDTO mapToDTO(Notification notif) {
        NotificationDTO dto = new NotificationDTO();
        dto.setNotificationId(notif.getNotificationId());
        dto.setTitle(notif.getTitle());
        dto.setMessage(notif.getMessage());
        dto.setLink(notif.getLink());
        dto.setRead(notif.isRead());
        dto.setCreatedAt(notif.getCreatedAt() != null ? notif.getCreatedAt().toString() : null);
        return dto;
    }
}
