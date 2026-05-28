package learning.spring.cvscreening.service.interfaces;

import learning.spring.cvscreening.security.request.ChangePasswordRequest;
import learning.spring.cvscreening.security.request.CreateUserRequest;
import learning.spring.cvscreening.security.request.SignupRequest;
import learning.spring.cvscreening.security.request.UpdateProfileRequest;
import learning.spring.cvscreening.security.response.UserInfoResponse;

import java.util.List;
import java.util.Map;

public interface UserService {
    
    // User Profile
    UserInfoResponse getProfile(Long userId);
    void updateProfile(Long userId, UpdateProfileRequest req);
    void changePassword(Long userId, ChangePasswordRequest req);
    
    // Admin User Management
    List<Map<String, Object>> getAllUsers();
    void createUser(CreateUserRequest req);
    void createSuperAdmin(CreateUserRequest req);
    void changeUserRole(Long userId, String roleName);
    void deleteUser(Long userId);
    void resendVerification(Long userId);
    void toggleUserStatus(Long userId);

    // Auth 
    void registerUser(SignupRequest signupRequest);

    // Password Reset
    void forgotPassword(String email);
    void resetPassword(String token, String newPassword, String confirmPassword);

    // Email Verification - OTP based
    void verifyEmail(String email, String code);
    void resendVerificationByEmail(String email);
}
