package learning.spring.cvscreening.controller;

import learning.spring.cvscreening.service.interfaces.UserService;
import learning.spring.cvscreening.security.request.CreateUserRequest;
import learning.spring.cvscreening.security.response.MessageResponse;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/admin/users")
@PreAuthorize("hasRole('ADMIN')")
public class AdminUserController {

    @Autowired
    private UserService userService;

    @GetMapping
    public ResponseEntity<?> getAllUsers(Authentication authentication) {
        return ResponseEntity.ok(userService.getAllUsers());
    }

    @PostMapping
    public ResponseEntity<?> createUser(@RequestBody CreateUserRequest req) {
        userService.createUser(req);
        return ResponseEntity.ok(new MessageResponse("Tạo tài khoản thành công!"));
    }

    @PutMapping("/{id}/role")
    public ResponseEntity<?> changeUserRole(@PathVariable Long id,
                                            @RequestBody Map<String, String> body,
                                            Authentication authentication) {
        String roleName = body.get("role");
        userService.changeUserRole(id, roleName);
        return ResponseEntity.ok(new MessageResponse("Cập nhật role thành công!"));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteUser(@PathVariable Long id, Authentication authentication) {
        userService.deleteUser(id);
        return ResponseEntity.ok(new MessageResponse("Xóa user thành công!"));
    }

    @PostMapping("/{id}/resend-verification")
    public ResponseEntity<?> resendVerification(@PathVariable Long id) {
        userService.resendVerification(id);
        return ResponseEntity.ok(new MessageResponse("Email xác nhận đã được gửi lại!"));
    }

    @PutMapping("/{id}/toggle-status")
    public ResponseEntity<?> toggleUserStatus(@PathVariable Long id) {
        userService.toggleUserStatus(id);
        return ResponseEntity.ok(new MessageResponse("Cập nhật trạng thái tài khoản thành công!"));
    }
}
