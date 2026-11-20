package com.maintenex.backend.service;

import com.maintenex.backend.dto.EquipementRequestDTO;
import com.maintenex.backend.dto.EquipementResponseDTO;
import com.maintenex.backend.dto.EquipementStatDTO;
import com.maintenex.backend.entity.Equipement;
import com.maintenex.backend.entity.Intervention;
import com.maintenex.backend.enums.StatutEquipement;
import com.maintenex.backend.enums.StatutIntervention;
import com.maintenex.backend.enums.TypeIntervention;
import com.maintenex.backend.exception.BusinessRuleException;
import com.maintenex.backend.exception.ResourceNotFoundException;
import com.maintenex.backend.repository.EquipementRepository;
import com.maintenex.backend.repository.InterventionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Service
@Transactional(readOnly = true)
public class EquipementService {

    private final EquipementRepository equipementRepository;
    private final InterventionRepository interventionRepository;

    public EquipementService(EquipementRepository equipementRepository, InterventionRepository interventionRepository) {
        this.equipementRepository = equipementRepository;
        this.interventionRepository = interventionRepository;
    }

    public List<EquipementResponseDTO> getAll(StatutEquipement statut, String search) {
        return equipementRepository.findAll().stream()
                .filter(e -> statut == null || e.getStatut() == statut)
                .filter(e -> search == null || search.isBlank() ||
                        e.getCode().toLowerCase().contains(search.toLowerCase()) ||
                        e.getNom().toLowerCase().contains(search.toLowerCase()))
                .map(this::toDTO)
                .toList();
    }

    public EquipementResponseDTO getById(Long id) {
        Equipement e = equipementRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Équipement introuvable avec l'id : " + id));
        return toDTO(e);
    }

    @Transactional
    public EquipementResponseDTO create(EquipementRequestDTO dto) {
        // RG-01 : Code unique
        if (equipementRepository.existsByCode(dto.code())) {
            throw new BusinessRuleException("Un équipement avec le code '" + dto.code() + "' existe déjà.");
        }
        // RG-05 : Un équipement EN_PANNE ne peut pas être créé sans intervention ouverte
        if (dto.statut() == StatutEquipement.EN_PANNE) {
            throw new BusinessRuleException("Impossible de créer un équipement directement EN_PANNE sans intervention ouverte.");
        }

        Equipement e = new Equipement();
        mapFromDto(e, dto);
        return toDTO(equipementRepository.save(e));
    }

    @Transactional
    public EquipementResponseDTO update(Long id, EquipementRequestDTO dto) {
        Equipement e = equipementRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Équipement introuvable avec l'id : " + id));

        // RG-01
        if (equipementRepository.existsByCodeAndIdNot(dto.code(), id)) {
            throw new BusinessRuleException("Un autre équipement utilise déjà le code '" + dto.code() + "'.");
        }
        // RG-05
        if (dto.statut() == StatutEquipement.EN_PANNE &&
                !interventionRepository.existsByEquipementIdAndStatutNot(id, StatutIntervention.TERMINEE)) {
            throw new BusinessRuleException("Un équipement EN_PANNE doit avoir au moins une intervention non terminée (RG-05).");
        }

        mapFromDto(e, dto);
        return toDTO(equipementRepository.save(e));
    }

    @Transactional
    public void delete(Long id) {
        if (!equipementRepository.existsById(id)) {
            throw new ResourceNotFoundException("Équipement introuvable avec l'id : " + id);
        }
        // RG-10 : Refus si historique existant
        if (interventionRepository.existsByEquipementId(id)) {
            throw new BusinessRuleException("Suppression refusée : cet équipement possède un historique d'interventions (RG-10).");
        }
        equipementRepository.deleteById(id);
    }

    public List<EquipementStatDTO> getStatistiquesParEquipement() {
        return equipementRepository.findAll().stream().map(e -> {
            List<Intervention> intervs = e.getInterventions();
            long nbPannes = intervs.stream()
                    .filter(i -> i.getType() == TypeIntervention.CORRECTIVE)
                    .count();
            double mttr = intervs.stream()
                    .filter(i -> i.getType() == TypeIntervention.CORRECTIVE && i.getStatut() == StatutIntervention.TERMINEE && i.getDureeMin() != null)
                    .mapToInt(Intervention::getDureeMin)
                    .average()
                    .orElse(0.0);
            BigDecimal coutTotal = intervs.stream()
                    .filter(i -> i.getStatut() == StatutIntervention.TERMINEE && i.getCout() != null)
                    .map(Intervention::getCout)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);

            return new EquipementStatDTO(e.getId(), e.getCode(), e.getNom(), nbPannes, Math.round(mttr * 100.0) / 100.0, coutTotal);
        }).toList();
    }

    private void mapFromDto(Equipement e, EquipementRequestDTO dto) {
        e.setCode(dto.code());
        e.setNom(dto.nom());
        e.setType(dto.type());
        e.setLocalisation(dto.localisation());
        e.setDateMiseEnService(dto.dateMiseEnService());
        e.setStatut(dto.statut());
    }

    private EquipementResponseDTO toDTO(Equipement e) {
        // RG-07 : Nombre de pannes dérivé
        long nbPannes = interventionRepository.countByEquipementIdAndType(e.getId(), TypeIntervention.CORRECTIVE);
        return new EquipementResponseDTO(
                e.getId(), e.getCode(), e.getNom(), e.getType(),
                e.getLocalisation(), e.getDateMiseEnService(), e.getStatut(), nbPannes
        );
    }
}