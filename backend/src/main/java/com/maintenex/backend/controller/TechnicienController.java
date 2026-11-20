package com.maintenex.backend.controller;

import com.maintenex.backend.dto.TechnicienRequestDTO;
import com.maintenex.backend.dto.TechnicienResponseDTO;
import com.maintenex.backend.service.TechnicienService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.util.List;

@RestController
@RequestMapping("/api/techniciens")
@CrossOrigin(origins = "http://localhost:4200")
public class TechnicienController {

    private final TechnicienService technicienService;

    public TechnicienController(TechnicienService technicienService) {
        this.technicienService = technicienService;
    }

    @GetMapping
    public List<TechnicienResponseDTO> getAll() {
        return technicienService.getAll();
    }

    @GetMapping("/{id}")
    public TechnicienResponseDTO getById(@PathVariable Long id) {
        return technicienService.getById(id);
    }

    @PostMapping
    public ResponseEntity<TechnicienResponseDTO> create(@Valid @RequestBody TechnicienRequestDTO dto) {
        TechnicienResponseDTO created = technicienService.create(dto);
        return ResponseEntity.created(URI.create("/api/techniciens/" + created.id())).body(created);
    }

    @PutMapping("/{id}")
    public TechnicienResponseDTO update(@PathVariable Long id, @Valid @RequestBody TechnicienRequestDTO dto) {
        return technicienService.update(id, dto);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        technicienService.delete(id);
        return ResponseEntity.noContent().build();
    }
}