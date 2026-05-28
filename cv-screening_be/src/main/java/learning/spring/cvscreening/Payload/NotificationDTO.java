package learning.spring.cvscreening.payload;

import lombok.Data;

@Data
public class NotificationDTO {
    private Long notificationId;
    private String title;
    private String message;
    private String link;
    private boolean read;
    private String createdAt;
}
