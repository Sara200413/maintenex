package com.maintenex.backend.user;

import com.maintenex.backend.exception.BusinessRuleException;
import com.maintenex.backend.exception.ResourceNotFoundException;
import com.maintenex.backend.user.UserDtos.*;
import java.util.List;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class UserService {
    private final AppUserRepository repo;
    private final PasswordEncoder encoder;

    public UserService(AppUserRepository repo, PasswordEncoder encoder) {
        this.repo = repo;
        this.encoder = encoder;
    }

    @Transactional(readOnly = true)
    public List<UserResponse> findAll() {
        return repo.findAll().stream().map(UserResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public UserResponse me(String username) {
        return UserResponse.from(byUsername(username));
    }

    public UserResponse create(CreateUserRequest r) {
        if (repo.existsByUsername(r.username())) throw conflict("Nom d'utilisateur déjà utilisé");
        if (repo.existsByEmail(r.email())) throw conflict("Email déjà utilisé");
        checkTechnicien(r.role(), r.technicienId(), null);
        AppUser u = new AppUser();
        u.setUsername(r.username());
        u.setPasswordHash(encoder.encode(r.password()));
        u.setFullName(r.fullName());
        u.setEmail(r.email());
        u.setPhone(r.phone());
        u.setRole(r.role());
        u.setTechnicienId(r.role() == Role.TECHNICIEN ? r.technicienId() : null);
        return UserResponse.from(repo.save(u));
    }

    public UserResponse update(Long id, UpdateUserRequest r, String currentUsername) {
        AppUser u = byId(id);
        // un admin ne peut pas se retirer ses propres droits : il reste toujours un admin
        if (u.getUsername().equals(currentUsername) && (r.role() != Role.ADMIN || !r.active()))
            throw conflict("Vous ne pouvez pas désactiver ou rétrograder votre propre compte");
        checkEmail(r.email(), id);
        checkTechnicien(r.role(), r.technicienId(), id);
        u.setFullName(r.fullName());
        u.setEmail(r.email());
        u.setPhone(r.phone());
        u.setRole(r.role());
        u.setActive(r.active());
        u.setTechnicienId(r.role() == Role.TECHNICIEN ? r.technicienId() : null);
        if (r.newPassword() != null) u.setPasswordHash(encoder.encode(r.newPassword()));
        return UserResponse.from(u);
    }

    public void delete(Long id, String currentUsername) {
        AppUser u = byId(id);
        if (u.getUsername().equals(currentUsername))
            throw conflict("Vous ne pouvez pas supprimer votre propre compte");
        repo.delete(u);
    }

    public UserResponse updateProfile(String username, ProfileRequest r) {
        AppUser u = byUsername(username);
        checkEmail(r.email(), u.getId());
        u.setFullName(r.fullName());
        u.setEmail(r.email());
        u.setPhone(r.phone());
        return UserResponse.from(u);
    }

    public void changePassword(String username, PasswordRequest r) {
        AppUser u = byUsername(username);
        if (!encoder.matches(r.currentPassword(), u.getPasswordHash()))
            throw new BusinessRuleException("Mot de passe actuel incorrect");
        u.setPasswordHash(encoder.encode(r.newPassword()));
    }

    /** RG-13 : un compte TECHNICIEN est lié à une fiche technicien, et une fiche n'a qu'un seul compte. */
    public void checkTechnicien(Role role, Long technicienId, Long selfId) {
        if (role != Role.TECHNICIEN) return;
        if (technicienId == null)
            throw conflict("Un compte TECHNICIEN doit être lié à une fiche technicien (RG-13)");
        boolean pris = selfId == null ? repo.existsByTechnicienId(technicienId)
                                      : repo.existsByTechnicienIdAndIdNot(technicienId, selfId);
        if (pris) throw conflict("Cette fiche technicien a déjà un compte (RG-13)");
    }

    private void checkEmail(String email, Long id) {
        if (repo.existsByEmailAndIdNot(email, id)) throw conflict("Email déjà utilisé");
    }

    private AppUser byId(Long id) {
        return repo.findById(id).orElseThrow(() -> new ResourceNotFoundException("Utilisateur introuvable"));
    }

    private AppUser byUsername(String username) {
        return repo.findByUsername(username).orElseThrow(() -> new ResourceNotFoundException("Utilisateur introuvable"));
    }

    private static BusinessRuleException conflict(String msg) {
        return new BusinessRuleException(msg);
    }
}
