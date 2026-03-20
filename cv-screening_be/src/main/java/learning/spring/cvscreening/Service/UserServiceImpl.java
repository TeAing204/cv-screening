package learning.spring.cvscreening.Service;

import learning.spring.cvscreening.Repositories.RoleRepository;
import learning.spring.cvscreening.Repositories.UserRepository;
import learning.spring.cvscreening.exception.APIException;
import learning.spring.cvscreening.exception.ResourceNotFoundException;
import learning.spring.cvscreening.model.AppRole;
import learning.spring.cvscreening.model.Role;
import learning.spring.cvscreening.model.User;
import learning.spring.cvscreening.security.request.ChangePasswordRequest;
import learning.spring.cvscreening.security.request.CreateUserRequest;
import learning.spring.cvscreening.security.request.SignupRequest;
import learning.spring.cvscreening.security.request.UpdateProfileRequest;
import learning.spring.cvscreening.security.response.UserInfoResponse;
import org.springframework.beans.factory.annotation.Autowired;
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
            throw new APIException("Tên đăng nhập đã được sử dụng!");
        }
        if (!user.getEmail().equals(req.getEmail()) && userRepository.existsByEmail(req.getEmail())) {
            throw new APIException("Email đã được sử dụng!");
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
            throw new APIException("Mật khẩu cũ không chính xác!");
        }
        if (!req.getNewPassword().equals(req.getConfirmPassword())) {
            throw new APIException("Mật khẩu xác nhận không khớp!");
        }
        if (req.getNewPassword().length() < 6) {
            throw new APIException("Mật khẩu mới phải có ít nhất 6 ký tự!");
        }

        user.setPassword(encoder.encode(req.getNewPassword()));
        userRepository.save(user);
    }

    @Override
    public List<Map<String, Object>> getAllUsers() {
        List<User> users = userRepository.findAll();
        return users.stream().map(u -> {
            Map<String, Object> map = new LinkedHashMap<>();
            map.put("id", u.getUserId());
            map.put("username", u.getUsername());
            map.put("email", u.getEmail());
            map.put("roles", u.getRoles().stream()
                    .map(r -> r.getRoleName().name()).collect(Collectors.toList()));
            return map;
        }).collect(Collectors.toList());
    }

    @Override
    @Transactional
    public void createUser(CreateUserRequest req) {
        if (req.getUsername() == null || req.getUsername().isBlank()) {
            throw new APIException("Tên đăng nhập không được để trống!");
        }
        if (req.getEmail() == null || req.getEmail().isBlank()) {
            throw new APIException("Email không được để trống!");
        }
        if (req.getPassword() == null || req.getPassword().length() < 6) {
            throw new APIException("Mật khẩu phải có ít nhất 6 ký tự!");
        }
        if (userRepository.existsByUsername(req.getUsername())) {
            throw new APIException("Tên đăng nhập đã được sử dụng!");
        }
        if (userRepository.existsByEmail(req.getEmail())) {
            throw new APIException("Email đã được sử dụng!");
        }

        String roleName = (req.getRole() != null && !req.getRole().isBlank()) ? req.getRole() : "ROLE_HR";
        Role role = getRoleByString(roleName);

        User user = new User(req.getUsername(), req.getEmail(), encoder.encode(req.getPassword()));
        user.setRoles(new HashSet<>(Set.of(role)));
        userRepository.save(user);
        
        // Tương lai: Gọi EmailService ở đây để gửi mail tạo tài khoản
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
    public void registerUser(SignupRequest signupRequest) {
        if (userRepository.existsByUsername(signupRequest.getUsername())) {
            throw new APIException("Tên đăng nhập đã được sử dụng!");
        }
        if (userRepository.existsByEmail(signupRequest.getEmail())) {
            throw new APIException("Email đã được sử dụng!");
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
        userRepository.save(user);
        
        // Tương lai: Gọi EmailService ở đây để gửi email kích hoạt tài khoản
    }

    // Helper methods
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
            throw new APIException("Role không hợp lệ: " + roleName);
        }
    }
}
