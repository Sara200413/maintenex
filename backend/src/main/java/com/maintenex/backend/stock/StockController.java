package com.maintenex.backend.stock;

import com.maintenex.backend.security.InterventionAccess;
import com.maintenex.backend.stock.StockDtos.*;
import jakarta.validation.Valid;
import java.security.Principal;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
public class StockController {
    private final StockService service;
    private final InterventionAccess access;

    public StockController(StockService service, InterventionAccess access) {
        this.service = service;
        this.access = access;
    }

    @GetMapping("/api/pieces")
    public List<PieceResponse> pieces() { return service.findAll(); }

    @PostMapping("/api/pieces")
    @ResponseStatus(HttpStatus.CREATED)
    public PieceResponse create(@Valid @RequestBody PieceRequest r) { return service.create(r); }

    @PutMapping("/api/pieces/{id}")
    public PieceResponse update(@PathVariable Long id, @Valid @RequestBody PieceRequest r) { return service.update(id, r); }

    @DeleteMapping("/api/pieces/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) { service.delete(id); }

    // un technicien n'accède qu'aux pièces de ses propres interventions (RG-14)
    @GetMapping("/api/interventions/{id}/pieces")
    public ConsommationResponse consommation(@PathVariable Long id, Principal p) {
        access.check(id, p.getName());
        return service.consommation(id);
    }

    @PostMapping("/api/interventions/{id}/pieces")
    public ConsommationResponse consommer(@PathVariable Long id, @Valid @RequestBody ConsommationRequest r, Principal p) {
        access.check(id, p.getName());
        return service.consommer(id, r);
    }

    @DeleteMapping("/api/interventions/{id}/pieces/{ligneId}")
    public ConsommationResponse annuler(@PathVariable Long id, @PathVariable Long ligneId, Principal p) {
        access.check(id, p.getName());
        return service.annuler(id, ligneId);
    }
}
