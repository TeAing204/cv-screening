package learning.spring.cvscreening.exception;

import learning.spring.cvscreening.payload.APIResponse;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.HashMap;
import java.util.Map;
import java.util.NoSuchElementException;

@RestControllerAdvice
public class MyGlobalExceptionHandler {

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, String>> handleValidationException(MethodArgumentNotValidException ex) {
        Map<String, String> errors = new HashMap<>();
        ex.getBindingResult().getAllErrors().forEach(err -> {
            String fieldName = ((FieldError) err).getField();
            String message = err.getDefaultMessage();
            errors.put(fieldName, message);
        });
        return new ResponseEntity<>(errors, HttpStatus.BAD_REQUEST);
    }

    @ExceptionHandler(ResourceNotFoundException.class)
    public ResponseEntity<APIResponse> handleResourceNotFound(ResourceNotFoundException ex) {
        return new ResponseEntity<>(new APIResponse(ex.getMessage(), false), HttpStatus.NOT_FOUND);
    }

    @ExceptionHandler(APIException.class)
    public ResponseEntity<APIResponse> handleAPIException(APIException ex) {
        return new ResponseEntity<>(new APIResponse(ex.getMessage(), false), HttpStatus.BAD_REQUEST);
    }

    @ExceptionHandler(NoSuchElementException.class)
    public ResponseEntity<APIResponse> handleNoSuchElement(NoSuchElementException ex) {
        return new ResponseEntity<>(new APIResponse("Không tìm thấy dữ liệu yêu cầu", false), HttpStatus.NOT_FOUND);
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<APIResponse> handleAccessDenied(AccessDeniedException ex) {
        return new ResponseEntity<>(new APIResponse("Không có quyền thực hiện hành động này", false), HttpStatus.FORBIDDEN);
    }

    // Lưới an toàn: xử lý AuthenticationException rò rỉ ra ngoài controller
    @ExceptionHandler(org.springframework.security.authentication.DisabledException.class)
    public ResponseEntity<APIResponse> handleDisabledException(org.springframework.security.authentication.DisabledException ex) {
        return new ResponseEntity<>(new APIResponse("Tài khoản đã bị vô hiệu hóa", false), HttpStatus.FORBIDDEN);
    }

    @ExceptionHandler(org.springframework.security.core.AuthenticationException.class)
    public ResponseEntity<APIResponse> handleAuthenticationException(org.springframework.security.core.AuthenticationException ex) {
        return new ResponseEntity<>(new APIResponse("Xác thực thất bại", false), HttpStatus.UNAUTHORIZED);
    }

    @ExceptionHandler(RuntimeException.class)
    public ResponseEntity<APIResponse> handleRuntimeException(RuntimeException ex) {
        return new ResponseEntity<>(new APIResponse(ex.getMessage(), false), HttpStatus.INTERNAL_SERVER_ERROR);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<APIResponse> handleGenericException(Exception ex) {
        return new ResponseEntity<>(new APIResponse("Lỗi hệ thống, vui lòng thử lại sau", false), HttpStatus.INTERNAL_SERVER_ERROR);
    }
}
