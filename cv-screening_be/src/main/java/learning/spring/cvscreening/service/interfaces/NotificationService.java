package learning.spring.cvscreening.service.interfaces;

import learning.spring.cvscreening.payload.NotificationDTO;
import org.springframework.data.domain.Page;

public interface NotificationService {
    void createNotification(Long orgId, String title, String message, String link);
    Page<NotificationDTO> getNotifications(int page, int size);
    long getUnreadCount();
    void markAsRead(Long notificationId);
    void markAllAsRead();
}
