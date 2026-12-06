package com.maintenex.backend.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

import com.maintenex.backend.entity.Equipement;
import com.maintenex.backend.entity.Intervention;
import com.maintenex.backend.entity.Technicien;
import com.maintenex.backend.enums.StatutIntervention;
import com.maintenex.backend.enums.TypeIntervention;
import com.maintenex.backend.exception.BusinessRuleException;
import com.maintenex.backend.repository.EquipementRepository;
import com.maintenex.backend.repository.InterventionRepository;
import com.maintenex.backend.repository.TechnicienRepository;
import com.maintenex.backend.security.InterventionAccess;
import com.maintenex.backend.user.AppUser;
import com.maintenex.backend.user.AppUserRepository;
import com.maintenex.backend.user.Role;
import com.maintenex.backend.user.UserService;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.crypto.password.PasswordEncoder;

/** RG-13 (compte technicien lié à une fiche unique) et RG-14 (périmètre du technicien). */
@ExtendWith(MockitoExtension.class)
class RolesTest {

    @Mock AppUserRepository users;
    @Mock PasswordEncoder encoder;
    @Mock InterventionRepository interventionRepo;
    @Mock EquipementRepository equipementRepo;
    @Mock TechnicienRepository technicienRepo;

    private static Intervention intervention(long id, long technicienId) {
        Equipement eq = new Equipement(); eq.setId(1L);
        Technicien t = new Technicien(); t.setId(technicienId);
        Intervention i = new Intervention();
        i.setId(id); i.setType(TypeIntervention.PREVENTIVE); i.setStatut(StatutIntervention.PLANIFIEE);
        i.setDatePlanifiee(LocalDate.now()); i.setEquipement(eq); i.setTechnicien(t);
        return i;
    }

    private static AppUser technicienUser(Long technicienId) {
        AppUser u = new AppUser();
        u.setUsername("tech1");
        u.setRole(Role.TECHNICIEN);
        u.setTechnicienId(technicienId);
        return u;
    }

    @Test
    void testRG13_CompteTechnicienSansFicheRefuse() {
        UserService service = new UserService(users, encoder);
        assertThrows(BusinessRuleException.class, () -> service.checkTechnicien(Role.TECHNICIEN, null, null));
    }

    @Test
    void testRG13_FicheDejaLieeRefusee() {
        when(users.existsByTechnicienId(5L)).thenReturn(true);
        UserService service = new UserService(users, encoder);
        assertThrows(BusinessRuleException.class, () -> service.checkTechnicien(Role.TECHNICIEN, 5L, null));
    }

    @Test
    void testRG13_AdminNEstPasConcerne() {
        UserService service = new UserService(users, encoder);
        assertDoesNotThrow(() -> service.checkTechnicien(Role.ADMIN, null, null));
    }

    @Test
    void testRG14_TechnicienNeVoitQueSesInterventions() {
        when(interventionRepo.findAllWithDetails()).thenReturn(List.of(intervention(1, 1), intervention(2, 2)));
        InterventionService service = new InterventionService(interventionRepo, equipementRepo, technicienRepo);

        var page = service.getAll(null, null, null, 1L, PageRequest.of(0, 20));
        assertEquals(1, page.getTotalElements());
        assertEquals(1L, page.getContent().get(0).technicienId());
    }

    @Test
    void testRG14_GestionnaireVoitTout() {
        when(interventionRepo.findAllWithDetails()).thenReturn(List.of(intervention(1, 1), intervention(2, 2)));
        InterventionService service = new InterventionService(interventionRepo, equipementRepo, technicienRepo);

        assertEquals(2, service.getAll(null, null, null, null, PageRequest.of(0, 20)).getTotalElements());
    }

    @Test
    void testRG14_TechnicienNeTouchePasUneInterventionDUnAutre() {
        when(users.findByUsername("tech1")).thenReturn(Optional.of(technicienUser(1L)));
        when(interventionRepo.findById(9L)).thenReturn(Optional.of(intervention(9, 2)));
        InterventionAccess access = new InterventionAccess(users, interventionRepo);

        assertThrows(AccessDeniedException.class, () -> access.check(9L, "tech1"));
    }

    @Test
    void testRG14_TechnicienSansFicheNAPasDePerimetre() {
        when(users.findByUsername("tech1")).thenReturn(Optional.of(technicienUser(null)));
        InterventionAccess access = new InterventionAccess(users, interventionRepo);

        assertThrows(AccessDeniedException.class, () -> access.scope("tech1"));
    }

    @Test
    void testRG14_ScopeDuTechnicien() {
        when(users.findByUsername("tech1")).thenReturn(Optional.of(technicienUser(7L)));
        InterventionAccess access = new InterventionAccess(users, interventionRepo);

        assertEquals(7L, access.scope("tech1"));
    }
}
