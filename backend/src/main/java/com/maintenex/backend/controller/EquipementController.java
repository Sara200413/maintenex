package com.maintenex.backend.controller;

import com.maintenex.backend.dto.EquipementRequestDTO;
import com.maintenex.backend.dto.EquipementResponseDTO;
import com.maintenex.backend.enums.StatutEquipement;
import com.maintenex.backend.service.EquipementService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.util.List;

@RestController
@RequestMapping("/api/equipements")
@CrossOrigin(origins = "http://localhost:4200")
public class EquipementController {

    private final EquipementService equipementService;

    public EquipementController(EquipementService equipementService) {
        this.equipementService = equipementService;
    }

    @GetMapping
    public List<EquipementResponseDTO> getAll(
            @RequestParam(required = false) StatutEquipement statut,
            @RequestParam(required = false) String search) {
        return equipementService.getAll(statut, search);
    }

    @GetMapping("/{id}")
    public EquipementResponseDTO getById(@PathVariable Long id) {
        return equipementService.getById(id);
    }

    @PostMapping
    public ResponseEntity<EquipementResponseDTO> create(@Valid @RequestBody EquipementRequestDTO dto) {
        EquipementResponseDTO created = equipementService.create(dto);
        return ResponseEntity.created(URI.create("/api/equipements/" + created.id())).body(created);
    }

    @PutMapping("/{id}")
    public EquipementResponseDTO update(@PathVariable Long id, @Valid @RequestBody EquipementRequestDTO dto) {
        return equipementService.update(id, dto);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        equipementService.delete(id);
        return ResponseEntity.noContent().build();
    }
}