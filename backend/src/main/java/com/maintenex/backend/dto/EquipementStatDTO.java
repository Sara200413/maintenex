package com.maintenex.backend.dto;

import java.math.BigDecimal;

public record EquipementStatDTO(
        Long equipementId,
        String code,
        String nom,
        long nbPannes,
        double mttrMinutes,
        BigDecimal coutTotal
) {}