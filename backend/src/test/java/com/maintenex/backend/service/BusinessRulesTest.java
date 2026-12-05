package com.maintenex.backend.service;

import com.maintenex.backend.dto.ClotureInterventionDTO;
import com.maintenex.backend.dto.EquipementRequestDTO;
import com.maintenex.backend.dto.InterventionRequestDTO;
import com.maintenex.backend.entity.Equipement;
import com.maintenex.backend.entity.Intervention;
import com.maintenex.backend.entity.Technicien;
import com.maintenex.backend.enums.StatutEquipement;
import com.maintenex.backend.enums.StatutIntervention;
import com.maintenex.backend.enums.TypeIntervention;
import com.maintenex.backend.exception.BusinessRuleException;
import com.maintenex.backend.repository.EquipementRepository;
import com.maintenex.backend.repository.InterventionRepository;
import com.maintenex.backend.repository.TechnicienRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class BusinessRulesTest {

    @Mock EquipementRepository equipementRepo;
    @Mock TechnicienRepository technicienRepo;
    @Mock InterventionRepository interventionRepo;

    @InjectMocks EquipementService equipementService;
    @InjectMocks InterventionService interventionService;

    @Test
    void testRG01_CodeUniqueRefuseDoublon() {
        when(equipementRepo.existsByCode("EQ-01")).thenReturn(true);
        var dto = new EquipementRequestDTO("EQ-01", "Pompe", "Pompe", "Atelier", LocalDate.now(), StatutEquipement.EN_SERVICE);
        assertThrows(BusinessRuleException.class, () -> equipementService.create(dto));
    }

    @Test
    void testRG05_CreationEnPanneRefusee() {
        when(equipementRepo.existsByCode("EQ-02")).thenReturn(false);
        var dto = new EquipementRequestDTO("EQ-02", "Tour", "CNC", "Atelier", LocalDate.now(), StatutEquipement.EN_PANNE);
        assertThrows(BusinessRuleException.class, () -> equipementService.create(dto));
    }

    @Test
    void testRG10_SuppressionEquipementAvecHistoriqueRefusee() {
        when(equipementRepo.existsById(1L)).thenReturn(true);
        when(interventionRepo.existsByEquipementId(1L)).thenReturn(true);
        assertThrows(BusinessRuleException.class, () -> equipementService.delete(1L));
    }

    @Test
    void testRG06_ChargeMax3TechnicienRefusee() {
        Equipement eq = new Equipement(); eq.setId(1L);
        Technicien tech = new Technicien(); tech.setId(1L); tech.setNom("Ali");
        when(equipementRepo.findById(1L)).thenReturn(Optional.of(eq));
        when(technicienRepo.findById(1L)).thenReturn(Optional.of(tech));
        when(interventionRepo.countByTechnicienIdAndStatut(1L, StatutIntervention.EN_COURS)).thenReturn(3L);

        var dto = new InterventionRequestDTO(TypeIntervention.PREVENTIVE, LocalDate.now(), BigDecimal.ZERO, "Test", 1L, 1L);
        assertThrows(BusinessRuleException.class, () -> interventionService.planifier(dto));
    }

    @Test
    void testRG03_DateRealisationAvantPlanifieeRefusee() {
        Intervention i = new Intervention();
        i.setId(1L);
        i.setStatut(StatutIntervention.EN_COURS);
        i.setDatePlanifiee(LocalDate.of(2026, 11, 20));
        when(interventionRepo.findById(1L)).thenReturn(Optional.of(i));

        var cloture = new ClotureInterventionDTO(LocalDate.of(2026, 11, 19), 60, BigDecimal.TEN);
        assertThrows(BusinessRuleException.class, () -> interventionService.terminer(1L, cloture));
    }

    @Test
    void testRG08_CloturerInterventionDejaTermineeRefusee() {
        Intervention i = new Intervention();
        i.setId(1L);
        i.setStatut(StatutIntervention.TERMINEE);
        when(interventionRepo.findById(1L)).thenReturn(Optional.of(i));

        var cloture = new ClotureInterventionDTO(LocalDate.now(), 60, BigDecimal.TEN);
        assertThrows(BusinessRuleException.class, () -> interventionService.terminer(1L, cloture));
    }

    @Test
    void testRG09_DemarrerCorrectivePasseEquipementEnMaintenance() {
        Equipement eq = new Equipement(); eq.setId(1L); eq.setStatut(StatutEquipement.EN_PANNE);
        Technicien tech = new Technicien(); tech.setId(1L);
        Intervention i = new Intervention();
        i.setId(1L); i.setType(TypeIntervention.CORRECTIVE); i.setStatut(StatutIntervention.PLANIFIEE);
        i.setDatePlanifiee(LocalDate.now()); i.setEquipement(eq); i.setTechnicien(tech);

        when(interventionRepo.findById(1L)).thenReturn(Optional.of(i));
        when(interventionRepo.countByTechnicienIdAndStatut(1L, StatutIntervention.EN_COURS)).thenReturn(0L);
        when(interventionRepo.save(any())).thenAnswer(inv -> inv.getArgument(0));

        interventionService.demarrer(1L);
        assertEquals(StatutEquipement.EN_MAINTENANCE, eq.getStatut());
        assertEquals(StatutIntervention.EN_COURS, i.getStatut());
    }

    @Test
    void testRG09_TerminerDerniereInterventionRemetEnService() {
        Equipement eq = new Equipement(); eq.setId(1L); eq.setStatut(StatutEquipement.EN_MAINTENANCE);
        Technicien tech = new Technicien(); tech.setId(1L);
        Intervention i = new Intervention();
        i.setId(1L); i.setType(TypeIntervention.CORRECTIVE); i.setStatut(StatutIntervention.EN_COURS);
        i.setDatePlanifiee(LocalDate.now()); i.setEquipement(eq); i.setTechnicien(tech);

        when(interventionRepo.findById(1L)).thenReturn(Optional.of(i));
        when(interventionRepo.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(interventionRepo.existsByEquipementIdAndStatutNot(1L, StatutIntervention.TERMINEE)).thenReturn(false);

        interventionService.terminer(1L, new ClotureInterventionDTO(LocalDate.now(), 45, BigDecimal.valueOf(200)));
        assertEquals(StatutEquipement.EN_SERVICE, eq.getStatut());
        assertEquals(StatutIntervention.TERMINEE, i.getStatut());
    }

    @Test
    void testRG11_CloturerInterventionPlanifieeRefusee() {
        Intervention i = new Intervention();
        i.setId(1L);
        i.setStatut(StatutIntervention.PLANIFIEE);
        i.setDatePlanifiee(LocalDate.now());
        when(interventionRepo.findById(1L)).thenReturn(Optional.of(i));

        var cloture = new ClotureInterventionDTO(LocalDate.now(), 60, BigDecimal.TEN);
        assertThrows(BusinessRuleException.class, () -> interventionService.terminer(1L, cloture));
    }
}
