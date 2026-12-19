package com.maintenex.backend.ia;

import com.maintenex.backend.ia.AffectationScoring.Resultat;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.List;

public final class IaDtos {
    private IaDtos() {}

    public record CompetenceResponse(Long id, String nom, String motsCles) {
        static CompetenceResponse from(Competence c) { return new CompetenceResponse(c.getId(), c.getNom(), c.getMotsCles()); }
    }

    public record NiveauRequest(@NotNull Long competenceId, @Min(1) @Max(3) int niveau) {}
    public record NiveauxRequest(@NotNull @Valid List<NiveauRequest> niveaux) {}
    public record NiveauResponse(Long competenceId, String nom, int niveau) {}

    public record AffectationRequest(@NotBlank(message = "Décrivez la panne") @Size(max = 1000) String description) {}
    public record AffectationResponse(List<String> competencesRequises, List<Resultat> recommandations) {}
}
