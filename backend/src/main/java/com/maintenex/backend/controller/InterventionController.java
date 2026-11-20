package com.maintenex.backend.controller;

import com.maintenex.backend.dto.ClotureInterventionDTO;
import com.maintenex.backend.dto.InterventionRequestDTO;
import com.maintenex.backend.dto.InterventionResponseDTO;
import com.maintenex.backend.enums.StatutIntervention;
import com.maintenex.backend.enums.TypeIntervention;
import com.maintenex.backend.service.InterventionService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.util.List;

@RestController
@RequestMapping("/api/interventions")
@CrossOrigin(origins = "http://localhost:4200")
public class InterventionController {

    private final InterventionService interventionService;

    public InterventionController(InterventionService interventionService) {
        this.interventionService = interventionService;
    }

    @GetMapping
    public org.springframework.data.domain.Page<InterventionResponseDTO> getAll(
            @RequestParam(required = false) Long equipementId,
            @RequestParam(required = false) TypeIntervention type,
            @RequestParam(required = false) StatutIntervention statut,
            @org.springframework.data.web.PageableDefault(size = 20) org.springframework.data.domain.Pageable pageable) {
        return interventionService.getAll(equipementId, type, statut, pageable);
    }

    @GetMapping("/{id}")
    public InterventionResponseDTO getById(@PathVariable Long id) {
        return interventionService.getById(id);
    }

    @GetMapping("/a-venir")
    public List<InterventionResponseDTO> getAVenir() {
        return interventionService.getAVenirEtRetards();
    }

    @PostMapping
    public ResponseEntity<InterventionResponseDTO> planifier(@Valid @RequestBody InterventionRequestDTO dto) {
        InterventionResponseDTO created = interventionService.planifier(dto);
        return ResponseEntity.created(URI.create("/api/interventions/" + created.id())).body(created);
    }

    @PutMapping("/{id}")
    public InterventionResponseDTO update(@PathVariable Long id, @Valid @RequestBody InterventionRequestDTO dto) {
        return interventionService.update(id, dto);
    }

    @PostMapping("/{id}/demarrer")
    public InterventionResponseDTO demarrer(@PathVariable Long id) {
        return interventionService.demarrer(id);
    }

    @PostMapping("/{id}/terminer")
    public InterventionResponseDTO terminer(@PathVariable Long id, @Valid @RequestBody ClotureInterventionDTO dto) {
        return interventionService.terminer(id, dto);
    }
}