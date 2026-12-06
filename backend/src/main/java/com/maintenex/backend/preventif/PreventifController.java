package com.maintenex.backend.preventif;

import com.maintenex.backend.preventif.PreventifDtos.*;
import jakarta.validation.Valid;
import java.time.LocalDate;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/plans")
public class PreventifController {
    private final PreventifService service;

    public PreventifController(PreventifService service) { this.service = service; }

    @GetMapping
    public List<PlanResponse> all() { return service.findAll(); }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public PlanResponse create(@Valid @RequestBody PlanRequest r) { return service.create(r); }

    @PutMapping("/{id}")
    public PlanResponse update(@PathVariable Long id, @Valid @RequestBody PlanRequest r) { return service.update(id, r); }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) { service.delete(id); }

    @PostMapping("/generer")
    public GenerationResponse generer() { return service.generer(LocalDate.now()); }
}
