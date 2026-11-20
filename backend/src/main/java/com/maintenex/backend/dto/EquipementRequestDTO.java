package com.maintenex.backend.dto;

import com.maintenex.backend.enums.StatutEquipement;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PastOrPresent;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

public record EquipementRequestDTO(
        @NotBlank(message = "Le code est obligatoire")
        @Size(max = 30, message = "Le code ne doit pas dépasser 30 caractères")
        String code,

        @NotBlank(message = "Le nom est obligatoire")
        @Size(max = 100, message = "Le nom ne doit pas dépasser 100 caractères")
        String nom,

        @Size(max = 50)
        String type,

        @Size(max = 100)
        String localisation,

        @PastOrPresent(message = "La date de mise en service ne peut pas être dans le futur")
        LocalDate dateMiseEnService,

        @NotNull(message = "Le statut est obligatoire")
        StatutEquipement statut
) {}