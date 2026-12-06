package com.maintenex.backend.service;

import com.maintenex.backend.dto.ClotureInterventionDTO;
import com.maintenex.backend.dto.InterventionRequestDTO;
import com.maintenex.backend.dto.InterventionResponseDTO;
import com.maintenex.backend.entity.Equipement;
import com.maintenex.backend.entity.Intervention;
import com.maintenex.backend.entity.Technicien;
import com.maintenex.backend.enums.StatutEquipement;
import com.maintenex.backend.enums.StatutIntervention;
import com.maintenex.backend.enums.TypeIntervention;
import com.maintenex.backend.exception.BusinessRuleException;
import com.maintenex.backend.exception.ResourceNotFoundException;
import com.maintenex.backend.repository.EquipementRepository;
import com.maintenex.backend.repository.InterventionRepository;
import com.maintenex.backend.repository.TechnicienRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Service
@Transactional(readOnly = true)
public class InterventionService {

    private final InterventionRepository interventionRepository;
    private final EquipementRepository equipementRepository;
    private final TechnicienRepository technicienRepository;

    public InterventionService(InterventionRepository interventionRepository,
                               EquipementRepository equipementRepository,
                               TechnicienRepository technicienRepository) {
        this.interventionRepository = interventionRepository;
        this.equipementRepository = equipementRepository;
        this.technicienRepository = technicienRepository;
    }

    public org.springframework.data.domain.Page<InterventionResponseDTO> getAll(
            Long equipementId,
            TypeIntervention type,
            StatutIntervention statut,
            Long technicienId,
            org.springframework.data.domain.Pageable pageable) {
        List<InterventionResponseDTO> filtered = interventionRepository.findAllWithDetails().stream()
                .filter(i -> equipementId == null || i.getEquipement().getId().equals(equipementId))
                .filter(i -> type == null || i.getType() == type)
                .filter(i -> statut == null || i.getStatut() == statut)
                .filter(i -> technicienId == null || i.getTechnicien().getId().equals(technicienId))
                .map(this::toDTO)
                .toList();

        int start = (int) pageable.getOffset();
        int end = Math.min((start + pageable.getPageSize()), filtered.size());
        List<InterventionResponseDTO> pageContent = start > filtered.size() ? List.of() : filtered.subList(start, end);

        return new org.springframework.data.domain.PageImpl<>(pageContent, pageable, filtered.size());
    }

    public InterventionResponseDTO getById(Long id) {
        Intervention i = interventionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Intervention introuvable avec l'id : " + id));
        return toDTO(i);
    }

    public List<InterventionResponseDTO> getAVenirEtRetards(Long technicienId) {
        return interventionRepository.findAVenirOuEnRetard(LocalDate.now().plusDays(7)).stream()
                .filter(i -> technicienId == null || i.getTechnicien().getId().equals(technicienId))
                .map(this::toDTO)
                .toList();
    }

    @Transactional
    public InterventionResponseDTO planifier(InterventionRequestDTO dto) {
        Equipement eq = equipementRepository.findById(dto.equipementId())
                .orElseThrow(() -> new ResourceNotFoundException("Équipement introuvable"));
        Technicien tech = technicienRepository.findById(dto.technicienId())
                .orElseThrow(() -> new ResourceNotFoundException("Technicien introuvable"));

        // RG-06 : Vérifier la charge max (3 interventions EN_COURS)
        if (interventionRepository.countByTechnicienIdAndStatut(tech.getId(), StatutIntervention.EN_COURS) >= 3) {
            throw new BusinessRuleException("Le technicien " + tech.getNom() + " a déjà 3 interventions en cours (RG-06).");
        }

        Intervention i = new Intervention();
        i.setType(dto.type());
        i.setDatePlanifiee(dto.datePlanifiee());
        i.setCout(dto.cout() != null ? dto.cout() : BigDecimal.ZERO);
        i.setDescription(dto.description());
        i.setStatut(StatutIntervention.PLANIFIEE);
        i.setEquipement(eq);
        i.setTechnicien(tech);

        // Si corrective planifiée sur un équipement EN_SERVICE, on le passe EN_PANNE
        if (dto.type() == TypeIntervention.CORRECTIVE && eq.getStatut() == StatutEquipement.EN_SERVICE) {
            eq.setStatut(StatutEquipement.EN_PANNE);
            equipementRepository.save(eq);
        }

        return toDTO(interventionRepository.save(i));
    }

    @Transactional
    public InterventionResponseDTO update(Long id, InterventionRequestDTO dto) {
        Intervention i = interventionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Intervention introuvable"));

        if (i.getStatut() == StatutIntervention.TERMINEE) {
            throw new BusinessRuleException("Impossible de modifier une intervention déjà terminée (EF-21).");
        }

        Equipement eq = equipementRepository.findById(dto.equipementId())
                .orElseThrow(() -> new ResourceNotFoundException("Équipement introuvable"));
        Technicien tech = technicienRepository.findById(dto.technicienId())
                .orElseThrow(() -> new ResourceNotFoundException("Technicien introuvable"));

        // RG-06 : réaffecter une intervention en cours ne doit pas dépasser le plafond
        if (i.getStatut() == StatutIntervention.EN_COURS && !tech.getId().equals(i.getTechnicien().getId())
                && interventionRepository.countByTechnicienIdAndStatut(tech.getId(), StatutIntervention.EN_COURS) >= 3) {
            throw new BusinessRuleException("Le technicien " + tech.getNom() + " a déjà 3 interventions en cours (RG-06).");
        }

        i.setType(dto.type());
        i.setDatePlanifiee(dto.datePlanifiee());
        if (dto.cout() != null) i.setCout(dto.cout());
        i.setDescription(dto.description());
        i.setEquipement(eq);
        i.setTechnicien(tech);

        return toDTO(interventionRepository.save(i));
    }

    @Transactional
    public InterventionResponseDTO demarrer(Long id) {
        Intervention i = interventionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Intervention introuvable"));

        // RG-11 : Cycle de vie strict PLANIFIEE -> EN_COURS
        if (i.getStatut() != StatutIntervention.PLANIFIEE) {
            throw new BusinessRuleException("Seule une intervention PLANIFIEE peut être démarrée (RG-11).");
        }

        // RG-06 : Max 3 en cours par technicien
        long enCours = interventionRepository.countByTechnicienIdAndStatut(i.getTechnicien().getId(), StatutIntervention.EN_COURS);
        if (enCours >= 3) {
            throw new BusinessRuleException("Impossible de démarrer : le technicien a déjà 3 interventions en cours (RG-06).");
        }

        i.setStatut(StatutIntervention.EN_COURS);

        // RG-09 : Intervention corrective démarrée passe l'équipement EN_MAINTENANCE
        if (i.getType() == TypeIntervention.CORRECTIVE) {
            Equipement eq = i.getEquipement();
            eq.setStatut(StatutEquipement.EN_MAINTENANCE);
            equipementRepository.save(eq);
        }

        return toDTO(interventionRepository.save(i));
    }

    @Transactional
    public InterventionResponseDTO terminer(Long id, ClotureInterventionDTO dto) {
        Intervention i = interventionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Intervention introuvable"));

        // RG-08 & RG-11 : Seule une intervention non terminée peut être clôturée
        if (i.getStatut() != StatutIntervention.EN_COURS) {
            throw new BusinessRuleException("Seule une intervention EN_COURS peut être clôturée (RG-08, RG-11).");
        }

        // RG-03 : Date réalisation >= date planifiée
        if (dto.dateRealisation().isBefore(i.getDatePlanifiee())) {
            throw new BusinessRuleException("La date de réalisation ne peut pas précéder la date planifiée (RG-03).");
        }

        // RG-04 : Durée > 0 et date renseignée (déjà validé par DTO + vérification)
        i.setDateRealisation(dto.dateRealisation());
        i.setDureeMin(dto.dureeMin());
        i.setCout(dto.cout());
        i.setStatut(StatutIntervention.TERMINEE);

        Intervention saved = interventionRepository.save(i);

        // RG-09 : Remettre l'équipement EN_SERVICE si aucune autre intervention ouverte
        Equipement eq = i.getEquipement();
        if (!interventionRepository.existsByEquipementIdAndStatutNot(eq.getId(), StatutIntervention.TERMINEE)) {
            eq.setStatut(StatutEquipement.EN_SERVICE);
            equipementRepository.save(eq);
        }

        return toDTO(saved);
    }

    private InterventionResponseDTO toDTO(Intervention i) {
        boolean enRetard = i.getStatut() != StatutIntervention.TERMINEE &&
                i.getDatePlanifiee().isBefore(LocalDate.now());
        return new InterventionResponseDTO(
                i.getId(),
                i.getType(),
                i.getDatePlanifiee(),
                i.getDateRealisation(),
                i.getDureeMin(),
                i.getCout(),
                i.getStatut(),
                i.getDescription(),
                i.getEquipement().getId(),
                i.getEquipement().getCode(),
                i.getEquipement().getNom(),
                i.getTechnicien().getId(),
                i.getTechnicien().getNom(),
                enRetard
        );
    }
}