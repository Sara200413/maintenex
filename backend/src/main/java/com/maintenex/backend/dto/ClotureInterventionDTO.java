package com.maintenex.backend.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import java.math.BigDecimal;
import java.time.LocalDate;

public record ClotureInterventionDTO(
        @NotNull(message = "La date de réalisation est obligatoire")
        LocalDate dateRealisation,

        @NotNull(message = "La durée est obligatoire")
        @Positive(message = "La durée doit être supérieure à 0")
        Integer dureeMin,

        @NotNull(message = "Le coût est obligatoire")
        @PositiveOrZero(message = "Le coût doit être positif ou nul")
        BigDecimal cout
) {}