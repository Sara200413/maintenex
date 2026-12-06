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
    private final com.maintenex.backend.service.TechnicienService techniciens;

    public ProfileController(UserService service, com.maintenex.backend.service.TechnicienService techniciens) {
        this.service = service;
        this.techniciens = techniciens;
    }

    /** Fiche technicien (spécialité, charge) du technicien connecté. */
    @GetMapping("/fiche")
    public com.maintenex.backend.dto.TechnicienResponseDTO fiche(Principal p) {
        Long id = service.me(p.getName()).technicienId();
        if (id == null) throw new com.maintenex.backend.exception.ResourceNotFoundException("Aucune fiche technicien liée à ce compte");
        return techniciens.getById(id);
    }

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
