package learning.spring.cvscreening.security;

import learning.spring.cvscreening.security.service.UserDetailsImpl;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

/**
 * Utility class để lấy thông tin tenant (Organization) từ user đang đăng nhập.
 * Dùng trong Service layer để tự động filter dữ liệu theo Organization.
 */
public final class TenantContext {

    private TenantContext() {}

    /**
     * Lấy UserDetailsImpl từ SecurityContext hiện tại.
     */
    public static UserDetailsImpl getCurrentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getPrincipal() instanceof UserDetailsImpl) {
            return (UserDetailsImpl) auth.getPrincipal();
        }
        throw new IllegalStateException("Không tìm thấy thông tin người dùng trong SecurityContext");
    }

    /**
     * Lấy Organization ID của user đang đăng nhập.
     * @return Organization ID, hoặc null nếu là Super Admin
     */
    public static Long getCurrentOrganizationId() {
        return getCurrentUser().getOrganizationId();
    }

    /**
     * Lấy User ID hiện tại.
     */
    public static Long getCurrentUserId() {
        return getCurrentUser().getId();
    }

    /**
     * Kiểm tra user hiện tại có phải Super Admin không.
     */
    public static boolean isSuperAdmin() {
        return getCurrentUser().getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_SUPER_ADMIN"));
    }

    /**
     * Lấy Organization ID, throw exception nếu là Super Admin (không có org).
     * Dùng cho các service yêu cầu bắt buộc phải có Organization.
     */
    public static Long requireOrganizationId() {
        Long orgId = getCurrentOrganizationId();
        if (orgId == null) {
            throw new IllegalStateException("Super Admin không thuộc tổ chức nào");
        }
        return orgId;
    }
}
