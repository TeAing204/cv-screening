package learning.spring.cvscreening.service.implementation;

import learning.spring.cvscreening.service.interfaces.UserService;
import learning.spring.cvscreening.service.interfaces.EmailService;
import learning.spring.cvscreening.repository.PasswordResetTokenRepository;
import learning.spring.cvscreening.repository.RoleRepository;
import learning.spring.cvscreening.repository.UserRepository;
import learning.spring.cvscreening.exception.APIException;
import learning.spring.cvscreening.exception.ResourceNotFoundException;
import learning.spring.cvscreening.model.AppRole;
import learning.spring.cvscreening.model.PasswordResetToken;
import learning.spring.cvscreening.model.Role;
import learning.spring.cvscreening.model.User;
import learning.spring.cvscreening.security.request.ChangePasswordRequest;
import learning.spring.cvscreening.security.request.CreateUserRequest;
import learning.spring.cvscreening.security.request.SignupRequest;
import learning.spring.cvscreening.security.request.UpdateProfileRequest;
import learning.spring.cvscreening.security.response.UserInfoResponse;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

@Service
public class UserServiceImpl implements UserService {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private RoleRepository roleRepository;

    @Autowired
    private PasswordEncoder encoder;

    @Autowired
    private PasswordResetTokenRepository passwordResetTokenRepository;

    @Autowired
    private EmailService emailService;

    @Value("${app.reset-password-token-expiry-minutes}")
    private int resetTokenExpiryMinutes;

    // â”€â”€â”€ User Profile â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

    @Override
    public UserInfoResponse getProfile(Long userId) {
        User user = getUserById(userId);
        List<String> roles = user.getRoles().stream()
                .map(r -> r.getRoleName().name()).collect(Collectors.toList());
        return new UserInfoResponse(user.getUserId(), user.getUsername(), user.getEmail(), roles);
    }

    @Override
    @Transactional
    public void updateProfile(Long userId, UpdateProfileRequest req) {
        User user = getUserById(userId);

        if (!user.getUsername().equals(req.getUsername()) && userRepository.existsByUsername(req.getUsername())) {
            throw new APIException("TÃªn Ä‘Äƒng nháº­p Ä‘Ã£ Ä‘Æ°á»£c sá»­ dá»¥ng!");
        }
        if (!user.getEmail().equals(req.getEmail()) && userRepository.existsByEmail(req.getEmail())) {
            throw new APIException("Email Ä‘Ã£ Ä‘Æ°á»£c sá»­ dá»¥ng!");
        }

        user.setUsername(req.getUsername());
        user.setEmail(req.getEmail());
        userRepository.save(user);
    }

    @Override
    @Transactional
    public void changePassword(Long userId, ChangePasswordRequest req) {
        User user = getUserById(userId);

        if (!encoder.matches(req.getOldPassword(), user.getPassword())) {
            throw new APIException("Máº­t kháº©u cÅ© khÃ´ng chÃ­nh xÃ¡c!");
        }
        if (!req.getNewPassword().equals(req.getConfirmPassword())) {
            throw new APIException("Máº­t kháº©u xÃ¡c nháº­n khÃ´ng khá»›p!");
        }
        if (req.getNewPassword().length() < 6) {
            throw new APIException("Máº­t kháº©u má»›i pháº£i cÃ³ Ã­t nháº¥t 6 kÃ½ tá»±!");
        }

        user.setPassword(encoder.encode(req.getNewPassword()));
        userRepository.save(user);
    }

    // â”€â”€â”€ Admin User Management â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

    @Override
    public List<Map<String, Object>> getAllUsers() {
        List<User> users = userRepository.findAll();
        return users.stream().map(u -> {
            Map<String, Object> map = new LinkedHashMap<>();
            map.put("id", u.getUserId());
            map.put("username", u.getUsername());
            map.put("email", u.getEmail());
            map.put("enabled", u.isEnabled());
            map.put("roles", u.getRoles().stream()
                    .map(r -> r.getRoleName().name()).collect(Collectors.toList()));
            return map;
        }).collect(Collectors.toList());
    }

    @Override
    @Transactional
    public void createUser(CreateUserRequest req) {
        if (req.getUsername() == null || req.getUsername().isBlank()) {
            throw new APIException("TÃªn Ä‘Äƒng nháº­p khÃ´ng Ä‘Æ°á»£c Ä‘á»ƒ trá»‘ng!");
        }
        if (req.getEmail() == null || req.getEmail().isBlank()) {
            throw new APIException("Email khÃ´ng Ä‘Æ°á»£c Ä‘á»ƒ trá»‘ng!");
        }
        if (req.getPassword() == null || req.getPassword().length() < 6) {
            throw new APIException("Máº­t kháº©u pháº£i cÃ³ Ã­t nháº¥t 6 kÃ½ tá»±!");
        }
        if (userRepository.existsByUsername(req.getUsername())) {
            throw new APIException("TÃªn Ä‘Äƒng nháº­p Ä‘Ã£ Ä‘Æ°á»£c sá»­ dá»¥ng!");
        }
        if (userRepository.existsByEmail(req.getEmail())) {
            throw new APIException("Email Ä‘Ã£ Ä‘Æ°á»£c sá»­ dá»¥ng!");
        }

        String roleName = (req.getRole() != null && !req.getRole().isBlank()) ? req.getRole() : "ROLE_HR";
        Role role = getRoleByString(roleName);

        User user = new User(req.getUsername(), req.getEmail(), encoder.encode(req.getPassword()));
        user.setRoles(new HashSet<>(Set.of(role)));

        // TÃ i khoáº£n má»›i cáº§n xÃ¡c nháº­n email trÆ°á»›c khi active
        user.setEnabled(false);
        String verificationToken = UUID.randomUUID().toString();
        user.setVerificationToken(verificationToken);
        userRepository.save(user);

        // Gá»­i email xÃ¡c nháº­n
        emailService.sendVerificationEmail(user.getEmail(), verificationToken);
    }

    @Override
    @Transactional
    public void changeUserRole(Long userId, String roleName) {
        User user = getUserById(userId);
        Role role = getRoleByString(roleName);
        user.setRoles(new HashSet<>(Set.of(role)));
        userRepository.save(user);
    }

    @Override
    @Transactional
    public void deleteUser(Long userId) {
        if (!userRepository.existsById(userId)) {
            throw new ResourceNotFoundException("User", "id", userId);
        }
        userRepository.deleteById(userId);
    }

    @Override
    @Transactional
    public void resendVerification(Long userId) {
        User user = getUserById(userId);
        if (user.isEnabled()) {
            throw new APIException("TÃ i khoáº£n Ä‘Ã£ Ä‘Æ°á»£c kÃ­ch hoáº¡t!");
        }
        String verificationToken = UUID.randomUUID().toString();
        user.setVerificationToken(verificationToken);
        userRepository.save(user);
        emailService.sendVerificationEmail(user.getEmail(), verificationToken);
    }

    @Override
    @Transactional
    public void toggleUserStatus(Long userId) {
        User user = getUserById(userId);
        user.setEnabled(!user.isEnabled());
        userRepository.save(user);
    }

    // â”€â”€â”€ Auth â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

    @Override
    @Transactional
    public void registerUser(SignupRequest signupRequest) {
        if (userRepository.existsByUsername(signupRequest.getUsername())) {
            throw new APIException("TÃªn Ä‘Äƒng nháº­p Ä‘Ã£ Ä‘Æ°á»£c sá»­ dá»¥ng!");
        }
        if (userRepository.existsByEmail(signupRequest.getEmail())) {
            throw new APIException("Email Ä‘Ã£ Ä‘Æ°á»£c sá»­ dá»¥ng!");
        }

        User user = new User(signupRequest.getUsername(), signupRequest.getEmail(),
                encoder.encode(signupRequest.getPassword()));

        Set<String> strRoles = signupRequest.getRoles();
        Set<Role> roles = new HashSet<>();

        if (strRoles == null) {
            Role hrRole = roleRepository.findByRoleName(AppRole.ROLE_HR)
                    .orElseThrow(() -> new APIException("Error: Role is not found."));
            roles.add(hrRole);
        } else {
            strRoles.forEach(role -> {
                if ("admin".equals(role)) {
                    Role adminRole = roleRepository.findByRoleName(AppRole.ROLE_ADMIN)
                            .orElseThrow(() -> new APIException("Error: Role is not found."));
                    roles.add(adminRole);
                } else {
                    Role hrRole = roleRepository.findByRoleName(AppRole.ROLE_HR)
                            .orElseThrow(() -> new APIException("Error: Role is not found."));
                    roles.add(hrRole);
                }
            });
        }
        user.setRoles(roles);

        // TÃ i khoáº£n tá»± Ä‘Äƒng kÃ½ cáº§n xÃ¡c nháº­n email
        user.setEnabled(false);
        String verificationToken = UUID.randomUUID().toString();
        user.setVerificationToken(verificationToken);
        userRepository.save(user);

        emailService.sendVerificationEmail(user.getEmail(), verificationToken);
    }

    // â”€â”€â”€ Password Reset â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

    @Override
    @Transactional
    public void forgotPassword(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new APIException("KhÃ´ng tÃ¬m tháº¥y tÃ i khoáº£n vá»›i email nÃ y!"));

        // XÃ³a token cÅ© náº¿u cÃ³
        passwordResetTokenRepository.deleteByUser(user);

        // Táº¡o token má»›i
        String token = UUID.randomUUID().toString();
        PasswordResetToken resetToken = new PasswordResetToken(token, user, resetTokenExpiryMinutes);
        passwordResetTokenRepository.save(resetToken);

        // Gá»­i email
        emailService.sendPasswordResetEmail(user.getEmail(), token);
    }

    @Override
    @Transactional
    public void resetPassword(String token, String newPassword, String confirmPassword) {
        if (newPassword == null || newPassword.length() < 6) {
            throw new APIException("Máº­t kháº©u má»›i pháº£i cÃ³ Ã­t nháº¥t 6 kÃ½ tá»±!");
        }
        if (!newPassword.equals(confirmPassword)) {
            throw new APIException("Máº­t kháº©u xÃ¡c nháº­n khÃ´ng khá»›p!");
        }

        PasswordResetToken resetToken = passwordResetTokenRepository.findByToken(token)
                .orElseThrow(() -> new APIException("Token khÃ´ng há»£p lá»‡ hoáº·c Ä‘Ã£ háº¿t háº¡n!"));

        if (resetToken.isExpired()) {
            passwordResetTokenRepository.delete(resetToken);
            throw new APIException("Link Ä‘áº·t láº¡i máº­t kháº©u Ä‘Ã£ háº¿t háº¡n! Vui lÃ²ng yÃªu cáº§u láº¡i.");
        }

        User user = resetToken.getUser();
        user.setPassword(encoder.encode(newPassword));
        userRepository.save(user);

        // XÃ³a token sau khi dÃ¹ng
        passwordResetTokenRepository.delete(resetToken);
    }

    // â”€â”€â”€ Email Verification â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

    @Override
    @Transactional
    public void verifyEmail(String token) {
        User user = userRepository.findByVerificationToken(token)
                .orElseThrow(() -> new APIException("Token xÃ¡c nháº­n khÃ´ng há»£p lá»‡!"));

        if (user.isEnabled()) {
            throw new APIException("TÃ i khoáº£n Ä‘Ã£ Ä‘Æ°á»£c kÃ­ch hoáº¡t trÆ°á»›c Ä‘Ã³!");
        }

        user.setEnabled(true);
        user.setVerificationToken(null);
        userRepository.save(user);
    }

    // â”€â”€â”€ Helpers â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

    private User getUserById(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));
    }

    private Role getRoleByString(String roleName) {
        try {
            AppRole appRole = AppRole.valueOf(roleName);
            return roleRepository.findByRoleName(appRole)
                    .orElseThrow(() -> new APIException("Role not found: " + roleName));
        } catch (IllegalArgumentException e) {
            throw new APIException("Role khÃ´ng há»£p lá»‡: " + roleName);
        }
    }
}
