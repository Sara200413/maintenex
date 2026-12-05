package com.maintenex.backend.user;

import jakarta.validation.constraints.*;

public final class UserDtos {
    private UserDtos() {}

    public record UserResponse(Long id, String username, String fullName, String email,
                               String phone, Role role, boolean active, Long technicienId) {
        public static UserResponse from(AppUser u) {
            return new UserResponse(u.getId(), u.getUsername(), u.getFullName(), u.getEmail(),
                    u.getPhone(), u.getRole(), u.isActive(), u.getTechnicienId());
        }
    }

    public record CreateUserRequest(
            @NotBlank @Size(max = 50) String username,
            @NotBlank @Size(min = 8, max = 72) String password,
            @NotBlank @Size(max = 100) String fullName,
            @NotBlank @Email @Size(max = 120) String email,
            @Size(max = 30) String phone,
            @NotNull Role role,
            Long technicienId) {}

    public record UpdateUserRequest(
            @NotBlank @Size(max = 100) String fullName,
            @NotBlank @Email @Size(max = 120) String email,
            @Size(max = 30) String phone,
            @NotNull Role role,
            @NotNull Boolean active,
            @Size(min = 8, max = 72) String newPassword,
            Long technicienId) {}

    public record ProfileRequest(
            @NotBlank @Size(max = 100) String fullName,
            @NotBlank @Email @Size(max = 120) String email,
            @Size(max = 30) String phone) {}

    public record PasswordRequest(
            @NotBlank String currentPassword,
            @NotBlank @Size(min = 8, max = 72) String newPassword) {}
}
