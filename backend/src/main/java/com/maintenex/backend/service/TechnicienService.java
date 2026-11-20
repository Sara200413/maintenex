package com.maintenex.backend.service;

import com.maintenex.backend.dto.TechnicienRequestDTO;
import com.maintenex.backend.dto.TechnicienResponseDTO;
import com.maintenex.backend.entity.Technicien;
import com.maintenex.backend.enums.StatutIntervention;
import com.maintenex.backend.exception.BusinessRuleException;
import com.maintenex.backend.exception.ResourceNotFoundException;
import com.maintenex.backend.repository.InterventionRepository;
import com.maintenex.backend.repository.TechnicienRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional(readOnly = true)
public class TechnicienService {

    private final TechnicienRepository technicienRepository;
    private final InterventionRepository interventionRepository;

    public TechnicienService(TechnicienRepository technicienRepository, InterventionRepository interventionRepository) {
        this.technicienRepository = technicienRepository;
        this.interventionRepository = interventionRepository;
    }

    public List<TechnicienResponseDTO> getAll() {
        return technicienRepository.findAll().stream().map(this::toDTO).toList();
    }

    public TechnicienResponseDTO getById(Long id) {
        Technicien t = technicienRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Technicien introuvable avec l'id : " + id));
        return toDTO(t);
    }

    @Transactional
    public TechnicienResponseDTO create(TechnicienRequestDTO dto) {
        if (dto.email() != null && !dto.email().isBlank() && technicienRepository.existsByEmail(dto.email())) {
            throw new BusinessRuleException("Cet e-mail est déjà utilisé par un autre technicien.");
        }
        Technicien t = new Technicien();
        t.setNom(dto.nom());
        t.setSpecialite(dto.specialite());
        t.setEmail(dto.email());
        return toDTO(technicienRepository.save(t));
    }

    @Transactional
    public TechnicienResponseDTO update(Long id, TechnicienRequestDTO dto) {
        Technicien t = technicienRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Technicien introuvable avec l'id : " + id));
        if (dto.email() != null && !dto.email().isBlank() && technicienRepository.existsByEmailAndIdNot(dto.email(), id)) {
            throw new BusinessRuleException("Cet e-mail est déjà utilisé par un autre technicien.");
        }
        t.setNom(dto.nom());
        t.setSpecialite(dto.specialite());
        t.setEmail(dto.email());
        return toDTO(technicienRepository.save(t));
    }

    @Transactional
    public void delete(Long id) {
        if (!technicienRepository.existsById(id)) {
            throw new ResourceNotFoundException("Technicien introuvable avec l'id : " + id);
        }
        // EF-12 : Suppression uniquement si aucune intervention rattachée
        if (interventionRepository.existsByTechnicienId(id)) {
            throw new BusinessRuleException("Suppression refusée : ce technicien est rattaché à des interventions.");
        }
        technicienRepository.deleteById(id);
    }

    private TechnicienResponseDTO toDTO(Technicien t) {
        long charge = interventionRepository.countByTechnicienIdAndStatutIn(
                t.getId(), List.of(StatutIntervention.EN_COURS, StatutIntervention.PLANIFIEE)
        );
        return new TechnicienResponseDTO(t.getId(), t.getNom(), t.getSpecialite(), t.getEmail(), charge);
    }
}