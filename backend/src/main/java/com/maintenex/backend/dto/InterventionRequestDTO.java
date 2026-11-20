package com.maintenex.backend.dto;

import com.maintenex.backend.enums.TypeIntervention;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;

public record InterventionRequestDTO(
        @NotNull(message = "Le type d'intervention est obligatoire")
        TypeIntervention type,

        @NotNull(message = "La date planifiée est obligatoire")
        LocalDate datePlanifiee,

        @PositiveOrZero(message = "Le coût doit être positif ou nul")
        BigDecimal cout,

        @Size(max = 1000)
        String description,

        @NotNull(message = "L'équipement est obligatoire")
        Long equipementId,

        @NotNull(message = "Le technicien est obligatoire")
        Long technicienId
) {}