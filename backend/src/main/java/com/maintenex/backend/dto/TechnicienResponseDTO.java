package com.maintenex.backend.dto;

public record TechnicienResponseDTO(
        Long id,
        String nom,
        String specialite,
        String email,
        long chargeActuelle
) {}