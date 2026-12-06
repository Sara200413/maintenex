package com.maintenex.backend.preventif;

import com.maintenex.backend.entity.Equipement;
import com.maintenex.backend.entity.Intervention;
import com.maintenex.backend.entity.Technicien;
import com.maintenex.backend.enums.StatutIntervention;
import com.maintenex.backend.enums.TypeIntervention;
import com.maintenex.backend.exception.BusinessRuleException;
import com.maintenex.backend.exception.ResourceNotFoundException;
import com.maintenex.backend.preventif.PreventifDtos.*;
import com.maintenex.backend.repository.EquipementRepository;
import com.maintenex.backend.repository.InterventionRepository;
import com.maintenex.backend.repository.TechnicienRepository;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class PreventifService {
    /** On prépare les interventions des 7 prochains jours. */
    public static final int HORIZON_JOURS = 7;
    private static final int MAX_PAR_PLAN = 31;

    private final PlanPreventifRepository plans;
    private final EquipementRepository equipements;
    private final TechnicienRepository techniciens;
    private final InterventionRepository interventions;

    public PreventifService(PlanPreventifRepository plans, EquipementRepository equipements,
                            TechnicienRepository techniciens, InterventionRepository interventions) {
        this.plans = plans;
        this.equipements = equipements;
        this.techniciens = techniciens;
        this.interventions = interventions;
    }

    @Transactional(readOnly = true)
    public List<PlanResponse> findAll() {
        return plans.findAllWithDetails().stream().map(PlanResponse::from).toList();
    }

    public PlanResponse create(PlanRequest r) {
        verifierPlan(r.periodiciteJours(), r.prochaineDate(), LocalDate.now());
        PlanPreventif p = new PlanPreventif();
        apply(p, r);
        p.setActif(r.actif() == null || r.actif());
        return PlanResponse.from(plans.save(p));
    }

    public PlanResponse update(Long id, PlanRequest r) {
        PlanPreventif p = plans.findById(id).orElseThrow(() -> new ResourceNotFoundException("Plan introuvable"));
        verifierPlan(r.periodiciteJours(), r.prochaineDate(), LocalDate.now());
        apply(p, r);
        if (r.actif() != null) p.setActif(r.actif());
        return PlanResponse.from(p);
    }

    public void delete(Long id) {
        if (!plans.existsById(id)) throw new ResourceNotFoundException("Plan introuvable");
        plans.deleteById(id);
    }

    /** Tous les soirs à 02h00 ; le bouton « Générer maintenant » appelle la même méthode. */
    @Scheduled(cron = "0 0 2 * * *")
    public void genererPlanifie() { generer(LocalDate.now()); }

    public GenerationResponse generer(LocalDate aujourdhui) {
        LocalDate horizon = aujourdhui.plusDays(HORIZON_JOURS);
        int total = 0;
        for (PlanPreventif p : plans.findEchus(horizon)) {
            if (!p.isActif()) continue; // plan en pause
            List<LocalDate> dates = datesAGenerer(p.getProchaineDate(), p.getPeriodiciteJours(), aujourdhui, horizon);
            for (LocalDate d : dates) {
                Intervention i = new Intervention();
                i.setType(TypeIntervention.PREVENTIVE);
                i.setStatut(StatutIntervention.PLANIFIEE);
                i.setDatePlanifiee(d);
                i.setCout(BigDecimal.ZERO);
                i.setDescription(p.getDescription());
                i.setEquipement(p.getEquipement());
                i.setTechnicien(p.getTechnicien());
                interventions.save(i);
                total++;
            }
            // la prochaine échéance est la première date non générée : pas de doublon au prochain passage
            LocalDate suivante = dates.isEmpty() ? p.getProchaineDate()
                    : dates.get(dates.size() - 1).plusDays(p.getPeriodiciteJours());
            while (suivante.isBefore(aujourdhui)) suivante = suivante.plusDays(p.getPeriodiciteJours());
            p.setProchaineDate(suivante);
        }
        return new GenerationResponse(total);
    }

    /**
     * RG-16 : échéances à créer entre aujourd'hui et l'horizon. Les échéances déjà passées sont
     * ignorées (on ne crée pas d'interventions en retard artificiellement).
     */
    public static List<LocalDate> datesAGenerer(LocalDate prochaine, int periodiciteJours, LocalDate aujourdhui, LocalDate horizon) {
        List<LocalDate> dates = new ArrayList<>();
        LocalDate d = prochaine;
        while (d.isBefore(aujourdhui)) d = d.plusDays(periodiciteJours);
        while (!d.isAfter(horizon) && dates.size() < MAX_PAR_PLAN) {
            dates.add(d);
            d = d.plusDays(periodiciteJours);
        }
        return dates;
    }

    /** RG-15 : périodicité d'au moins 1 jour et première échéance non passée. */
    public static void verifierPlan(int periodiciteJours, LocalDate prochaineDate, LocalDate aujourdhui) {
        if (periodiciteJours < 1)
            throw new BusinessRuleException("La périodicité doit être d'au moins 1 jour (RG-15)");
        if (prochaineDate.isBefore(aujourdhui))
            throw new BusinessRuleException("La prochaine échéance ne peut pas être dans le passé (RG-15)");
    }

    private void apply(PlanPreventif p, PlanRequest r) {
        Equipement e = equipements.findById(r.equipementId()).orElseThrow(() -> new ResourceNotFoundException("Équipement introuvable"));
        Technicien t = techniciens.findById(r.technicienId()).orElseThrow(() -> new ResourceNotFoundException("Technicien introuvable"));
        p.setEquipement(e);
        p.setTechnicien(t);
        p.setDescription(r.description());
        p.setPeriodiciteJours(r.periodiciteJours());
        p.setProchaineDate(r.prochaineDate());
    }
}
