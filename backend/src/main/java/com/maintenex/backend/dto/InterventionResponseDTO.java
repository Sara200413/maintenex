package com.maintenex.backend.dto;

import com.maintenex.backend.enums.StatutIntervention;
import com.maintenex.backend.enums.TypeIntervention;
import java.math.BigDecimal;
import java.time.LocalDate;

public record InterventionResponseDTO(
        Long id,
        TypeIntervention type,
        LocalDate datePlanifiee,
        LocalDate dateRealisation,
        Integer dureeMin,
        BigDecimal cout,
        StatutIntervention statut,
        String description,
        Long equipementId,
        String equipementCode,
        String equipementNom,
        Long technicienId,
        String technicienNom,
        boolean enRetard
) {}