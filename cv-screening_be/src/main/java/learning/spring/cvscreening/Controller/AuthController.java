package learning.spring.cvscreening.controller;

import jakarta.validation.Valid;
import learning.spring.cvscreening.repository.RoleRepository;
import learning.spring.cvscreening.repository.UserRepository;
import learning.spring.cvscreening.model.AppRole;
import learning.spring.cvscreening.model.Role;
import learning.spring.cvscreening.model.User;
import learning.spring.cvscreening.security.jwt.JwtUtils;
import learning.spring.cvscreening.security.request.ForgotPasswordRequest;
import learning.spring.cvscreening.security.request.LoginRequest;
import learning.spring.cvscreening.security.request.ResetPasswordRequest;
import learning.spring.cvscreening.security.request.SignupRequest;
import learning.spring.cvscreening.security.request.VerifyCodeRequest;
import learning.spring.cvscreening.security.response.MessageResponse;
import learning.spring.cvscreening.security.response.UserInfoResponse;
import learning.spring.cvscreening.security.service.UserDetailsImpl;
import learning.spring.cvscreening.service.interfaces.UserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    @Autowired
    private JwtUtils jwtUtils;

    @Autowired
    private AuthenticationManager authenticationManager;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private RoleRepository roleRepository;

    @Autowired
    private PasswordEncoder encoder;

    @Autowired
    private UserService userService;

    @Autowired
    private learning.spring.cvscreening.service.interfaces.OrganizationService organizationService;

    @PostMapping("/signin")
    public ResponseEntity<?> authenticateUser(@RequestBody LoginRequest loginRequest) {
        Authentication authentication;
        try {
            authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(loginRequest.getEmail(), loginRequest.getPassword()));
        } catch (DisabledException e) {
            Map<String, Object> map = new HashMap<>();
            map.put("message", "Tài khoản chưa được kích hoạt. Vui lòng kiểm tra email để xác nhận tài khoản.");
            map.put("status", false);
            map.put("accountDisabled", true);
            map.put("email", loginRequest.getEmail());
            return new ResponseEntity<>(map, HttpStatus.FORBIDDEN);
        } catch (AuthenticationException e) {
            Map<String, Object> map = new HashMap<>();
            map.put("message", "Email hoặc mật khẩu không chính xác!");
            map.put("status", false);
            return new ResponseEntity<>(map, HttpStatus.UNAUTHORIZED);
        }

        SecurityContextHolder.getContext().setAuthentication(authentication);
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();

        // Kiểm tra tổ chức có bị vô hiệu hóa không
        if (userDetails.getOrganizationId() != null) {
            User dbUser = userRepository.findById(userDetails.getId()).orElse(null);
            if (dbUser != null && dbUser.getOrganization() != null && dbUser.getOrganization().isSuspended()) {
                Map<String, Object> map = new HashMap<>();
                map.put("message", "Tổ chức của bạn đã bị vô hiệu hóa. Vui lòng liên hệ quản trị viên hệ thống.");
                map.put("status", false);
                map.put("organizationSuspended", true);
                return new ResponseEntity<>(map, HttpStatus.FORBIDDEN);
            }
        }

        ResponseCookie jwtCookie = jwtUtils.generateJwtCookie(userDetails, loginRequest.isRememberMe());

        List<String> roles = userDetails.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .toList();

        UserInfoResponse response = new UserInfoResponse(userDetails.getId(),
                userDetails.getUsername(), userDetails.getEmail(), roles,
                userDetails.getOrganizationId(), userDetails.getOrganizationName(),
                userDetails.isMustChangePassword());

        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, jwtCookie.toString())
                .body(response);
    }

    @PostMapping("/signup")
    public ResponseEntity<?> registerUser(@Valid @RequestBody SignupRequest signupRequest) {
        userService.registerUser(signupRequest);
        return ResponseEntity.ok(new MessageResponse("Đăng ký thành công! Vui lòng kiểm tra email để nhập mã xác nhận."));
    }

    @PostMapping("/signup-business")
    public ResponseEntity<?> registerBusiness(@Valid @RequestBody learning.spring.cvscreening.security.request.CreateOrganizationWithAdminRequest signupRequest) {
        organizationService.createOrganizationWithAdmin(signupRequest, true);
        return ResponseEntity.ok(new MessageResponse("Đăng ký doanh nghiệp thành công! Vui lòng kiểm tra email để nhập mã xác nhận Admin."));
    }

    @PostMapping("/signout")
    public ResponseEntity<?> signoutUser() {
        ResponseCookie cookie = jwtUtils.getCleanCookie();
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, cookie.toString())
                .body(new MessageResponse("Đăng xuất thành công"));
    }

    @GetMapping("/user")
    public ResponseEntity<?> getUserDetails(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(new MessageResponse("Not authenticated"));
        }
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        List<String> roles = userDetails.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .toList();

        // Lấy thông tin mới nhất từ DB (1 query duy nhất)
        User dbUser = userRepository.findById(userDetails.getId()).orElse(null);
        String email = dbUser != null ? dbUser.getEmail() : "";
        boolean mustChange = dbUser != null && Boolean.TRUE.equals(dbUser.getMustChangePassword());

        UserInfoResponse response = new UserInfoResponse(userDetails.getId(), userDetails.getUsername(), email, roles,
                userDetails.getOrganizationId(), userDetails.getOrganizationName(), mustChange);
        return ResponseEntity.ok().body(response);
    }

    // ─── Forgot Password ──────────────────────────────────────────────────────────

    @PostMapping("/forgot-password")
    public ResponseEntity<?> forgotPassword(@RequestBody ForgotPasswordRequest request) {
        userService.forgotPassword(request.getEmail());
        return ResponseEntity.ok(new MessageResponse("Email đặt lại mật khẩu đã được gửi! Vui lòng kiểm tra hộp thư (bao gồm cả mục Spam)."));
    }

    @PostMapping("/reset-password")
    public ResponseEntity<?> resetPassword(@RequestBody ResetPasswordRequest request) {
        userService.resetPassword(request.getToken(), request.getNewPassword(), request.getConfirmPassword());
        return ResponseEntity.ok(new MessageResponse("Mật khẩu đã được đặt lại thành công! Bạn có thể đăng nhập ngay."));
    }

    // ─── Email Verification OTP ───────────────────────────────────────────────────

    @PostMapping("/verify")
    public ResponseEntity<?> verifyEmail(@RequestBody VerifyCodeRequest request) {
        userService.verifyEmail(request.getEmail(), request.getCode());
        return ResponseEntity.ok(new MessageResponse("Tài khoản đã được kích hoạt thành công! Bạn có thể đăng nhập ngay."));
    }

    @PostMapping("/resend-code")
    public ResponseEntity<?> resendCode(@RequestBody Map<String, String> body) {
        String email = body.get("email");
        if (email == null || email.isBlank()) {
            return ResponseEntity.badRequest().body(new MessageResponse("Email không được để trống!"));
        }
        userService.resendVerificationByEmail(email);
        return ResponseEntity.ok(new MessageResponse("Mã xác nhận mới đã được gửi đến email của bạn!"));
    }
}
