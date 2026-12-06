package com.maintenex.backend.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

import com.maintenex.backend.entity.Equipement;
import com.maintenex.backend.entity.Intervention;
import com.maintenex.backend.entity.Technicien;
import com.maintenex.backend.enums.StatutIntervention;
import com.maintenex.backend.exception.BusinessRuleException;
import com.maintenex.backend.preventif.PlanPreventif;
import com.maintenex.backend.preventif.PlanPreventifRepository;
import com.maintenex.backend.preventif.PreventifService;
import com.maintenex.backend.repository.EquipementRepository;
import com.maintenex.backend.repository.InterventionRepository;
import com.maintenex.backend.repository.TechnicienRepository;
import com.maintenex.backend.stock.InterventionPieceRepository;
import com.maintenex.backend.stock.Piece;
import com.maintenex.backend.stock.PieceRepository;
import com.maintenex.backend.stock.StockDtos.ConsommationRequest;
import com.maintenex.backend.stock.StockService;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

/** RG-15 à RG-19 : maintenance préventive récurrente et pièces de rechange. */
@ExtendWith(MockitoExtension.class)
class PreventifStockTest {

    @Mock PlanPreventifRepository plans;
    @Mock EquipementRepository equipementRepo;
    @Mock TechnicienRepository technicienRepo;
    @Mock InterventionRepository interventionRepo;
    @Mock PieceRepository pieces;
    @Mock InterventionPieceRepository lignes;

    private final LocalDate today = LocalDate.of(2026, 12, 6);

    @Test
    void testRG15_PeriodiciteNulleRefusee() {
        assertThrows(BusinessRuleException.class, () -> PreventifService.verifierPlan(0, today, today));
    }

    @Test
    void testRG15_EcheanceDansLePasseRefusee() {
        assertThrows(BusinessRuleException.class, () -> PreventifService.verifierPlan(14, today.minusDays(1), today));
    }

    @Test
    void testRG15_PlanValideAccepte() {
        assertDoesNotThrow(() -> PreventifService.verifierPlan(14, today, today));
    }

    @Test
    void testRG16_EcheancesDansLHorizon() {
        List<LocalDate> d = PreventifService.datesAGenerer(today.plusDays(2), 3, today, today.plusDays(7));
        assertEquals(List.of(today.plusDays(2), today.plusDays(5)), d);
    }

    @Test
    void testRG16_EcheancesPasseesIgnorees() {
        List<LocalDate> d = PreventifService.datesAGenerer(today.minusDays(10), 7, today, today.plusDays(7));
        assertEquals(List.of(today.plusDays(4)), d);
    }

    @Test
    void testRG16_GenerationCreeLesInterventionsEtAvanceLEcheance() {
        Equipement eq = new Equipement(); eq.setId(1L);
        Technicien t = new Technicien(); t.setId(1L);
        PlanPreventif p = new PlanPreventif();
        p.setEquipement(eq); p.setTechnicien(t); p.setDescription("Graissage");
        p.setPeriodiciteJours(3); p.setProchaineDate(today.plusDays(2));
        when(plans.findEchus(today.plusDays(7))).thenReturn(List.of(p));

        PreventifService service = new PreventifService(plans, equipementRepo, technicienRepo, interventionRepo);
        int n = service.generer(today).interventionsCreees();

        assertEquals(2, n);
        verify(interventionRepo, times(2)).save(any(Intervention.class));
        assertEquals(today.plusDays(8), p.getProchaineDate());
    }

    @Test
    void testRG18_StockInsuffisantRefuse() {
        assertThrows(BusinessRuleException.class, () -> StockService.verifierStock(2, 3, "PC-001"));
    }

    @Test
    void testRG18_ConsommationSurInterventionNonEnCoursRefusee() {
        assertThrows(BusinessRuleException.class, () -> StockService.verifierEnCours(StatutIntervention.PLANIFIEE));
        assertThrows(BusinessRuleException.class, () -> StockService.verifierEnCours(StatutIntervention.TERMINEE));
        assertDoesNotThrow(() -> StockService.verifierEnCours(StatutIntervention.EN_COURS));
    }

    @Test
    void testRG18_ConsommationDecrementeLeStock() {
        Intervention i = new Intervention(); i.setId(1L); i.setStatut(StatutIntervention.EN_COURS);
        Piece p = new Piece(); p.setId(5L); p.setReference("PC-001"); p.setStock(10);
        when(interventionRepo.findById(1L)).thenReturn(Optional.of(i));
        when(pieces.findById(5L)).thenReturn(Optional.of(p));

        new StockService(pieces, lignes, interventionRepo).consommer(1L, new ConsommationRequest(5L, 4));

        assertEquals(6, p.getStock());
    }

    @Test
    void testRG17_ReferenceDejaUtiliseeRefusee() {
        when(pieces.existsByReference("PC-001")).thenReturn(true);
        var req = new com.maintenex.backend.stock.StockDtos.PieceRequest("PC-001", "Joint", 1, 1, java.math.BigDecimal.ONE);
        assertThrows(BusinessRuleException.class, () -> new StockService(pieces, lignes, interventionRepo).create(req));
    }

    @Test
    void testRG19_PieceDejaConsommeeNonSupprimable() {
        when(pieces.existsById(5L)).thenReturn(true);
        when(lignes.existsByPieceId(5L)).thenReturn(true);
        assertThrows(BusinessRuleException.class, () -> new StockService(pieces, lignes, interventionRepo).delete(5L));
        verify(pieces, never()).deleteById(5L);
    }
}
