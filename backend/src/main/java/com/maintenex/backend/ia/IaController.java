package com.maintenex.backend.ia;

import com.maintenex.backend.ia.AffectationScoring.Ecart;
import com.maintenex.backend.ia.IaDtos.*;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.web.bind.annotation.*;

/** Accès réservé à ADMIN et RESPONSABLE (règle /api/ia/** dans SecurityConfig). */
@RestController
@RequestMapping("/api/ia")
public class IaController {
    private final IaService service;

    public IaController(IaService service) { this.service = service; }

    @GetMapping("/competences")
    public List<CompetenceResponse> competences() { return service.competences(); }

    @GetMapping("/techniciens/{id}/competences")
    public List<NiveauResponse> niveaux(@PathVariable Long id) { return service.niveauxDuTechnicien(id); }

    @PutMapping("/techniciens/{id}/competences")
    public List<NiveauResponse> definir(@PathVariable Long id, @Valid @RequestBody NiveauxRequest r) {
        return service.definirNiveaux(id, r);
    }

    @PostMapping("/affectation")
    public AffectationResponse affectation(@Valid @RequestBody AffectationRequest r) {
        return service.recommander(r.description());
    }

    @GetMapping("/ecarts")
    public List<Ecart> ecarts() { return service.ecarts(); }
}
