package com.maintenex.backend.dto;

import com.maintenex.backend.enums.StatutEquipement;
import java.time.LocalDate;

public record EquipementResponseDTO(
        Long id,
        String code,
        String nom,
        String type,
        String localisation,
        LocalDate dateMiseEnService,
        StatutEquipement statut,
        long nbPannes
) {}