package com.maintenex.backend.preventif;

import jakarta.validation.constraints.*;
import java.time.LocalDate;

public final class PreventifDtos {
    private PreventifDtos() {}

    public record PlanRequest(
            @NotNull(message = "L'équipement est obligatoire") Long equipementId,
            @NotNull(message = "Le technicien est obligatoire") Long technicienId,
            @NotBlank(message = "La description est obligatoire") @Size(max = 300) String description,
            @Min(value = 1, message = "La périodicité est d'au moins 1 jour") @Max(value = 365, message = "La périodicité est d'au plus 365 jours") int periodiciteJours,
            @NotNull(message = "La prochaine date est obligatoire") LocalDate prochaineDate,
            Boolean actif) {}

    public record PlanResponse(Long id, Long equipementId, String equipementCode, String equipementNom,
                               Long technicienId, String technicienNom, String description,
                               int periodiciteJours, LocalDate prochaineDate, boolean actif) {
        public static PlanResponse from(PlanPreventif p) {
            return new PlanResponse(p.getId(), p.getEquipement().getId(), p.getEquipement().getCode(),
                    p.getEquipement().getNom(), p.getTechnicien().getId(), p.getTechnicien().getNom(),
                    p.getDescription(), p.getPeriodiciteJours(), p.getProchaineDate(), p.isActif());
        }
    }

    public record GenerationResponse(int interventionsCreees) {}
}
