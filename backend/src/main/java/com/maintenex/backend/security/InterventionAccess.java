package com.maintenex.backend.security;

import com.maintenex.backend.entity.Intervention;
import com.maintenex.backend.exception.ResourceNotFoundException;
import com.maintenex.backend.repository.InterventionRepository;
import com.maintenex.backend.user.AppUser;
import com.maintenex.backend.user.AppUserRepository;
import com.maintenex.backend.user.Role;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** Un technicien ne peut agir que sur ses propres interventions. */
@Component
public class InterventionAccess {
    private final AppUserRepository users;
    private final InterventionRepository interventions;

    public InterventionAccess(AppUserRepository users, InterventionRepository interventions) {
        this.users = users;
        this.interventions = interventions;
    }

    @Transactional(readOnly = true)
    public void check(Long interventionId, String username) {
        AppUser user = users.findByUsername(username)
                .orElseThrow(() -> new AccessDeniedException("Compte inconnu"));
        if (user.getRole() != Role.TECHNICIEN) return;
        Intervention i = interventions.findById(interventionId)
                .orElseThrow(() -> new ResourceNotFoundException("Intervention introuvable"));
        if (!i.getTechnicien().getId().equals(user.getTechnicienId()))
            throw new AccessDeniedException("Cette intervention est affectée à un autre technicien");
    }
}
