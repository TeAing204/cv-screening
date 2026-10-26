package learning.spring.cvscreening.controller;

import learning.spring.cvscreening.service.interfaces.UserService;
import learning.spring.cvscreening.security.request.CreateUserRequest;
import learning.spring.cvscreening.security.response.MessageResponse;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/super-admin/users")
@PreAuthorize("hasRole('SUPER_ADMIN')")
public class SuperAdminUserController {

    @Autowired
    private UserService userService;

    /** Tạo tài khoản Super Admin mới */
    @PostMapping
    public ResponseEntity<?> createSuperAdmin(@RequestBody CreateUserRequest req) {
        userService.createSuperAdmin(req);
        return ResponseEntity.ok(new MessageResponse("Tạo tài khoản Super Admin thành công!"));
    }
}
