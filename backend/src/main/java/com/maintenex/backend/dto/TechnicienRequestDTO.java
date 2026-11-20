package com.maintenex.backend.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record TechnicienRequestDTO(
        @NotBlank(message = "Le nom est obligatoire")
        @Size(max = 100)
        String nom,

        @Size(max = 50)
        String specialite,

        @Email(message = "Format d'e-mail invalide")
        @Size(max = 150)
        String email
) {}