package com.maintenex.backend.user;

import com.maintenex.backend.user.UserDtos.*;
import jakarta.validation.Valid;
import java.security.Principal;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/profile")
public class ProfileController {
    private final UserService service;

    public ProfileController(UserService service) { this.service = service; }

    @GetMapping
    public UserResponse me(Principal p) { return service.me(p.getName()); }

    @PutMapping
    public UserResponse update(Principal p, @Valid @RequestBody ProfileRequest r) {
        return service.updateProfile(p.getName(), r);
    }

    @PutMapping("/password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void password(Principal p, @Valid @RequestBody PasswordRequest r) {
        service.changePassword(p.getName(), r);
    }
}
