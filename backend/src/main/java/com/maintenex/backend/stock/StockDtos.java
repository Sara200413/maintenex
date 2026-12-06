package com.maintenex.backend.stock;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.util.List;

public final class StockDtos {
    private StockDtos() {}

    public record PieceRequest(
            @NotBlank(message = "La référence est obligatoire") @Size(max = 30) String reference,
            @NotBlank(message = "La désignation est obligatoire") @Size(max = 100) String designation,
            @Min(value = 0, message = "Le stock ne peut pas être négatif") int stock,
            @Min(value = 0, message = "Le seuil ne peut pas être négatif") int seuilAlerte,
            @NotNull @PositiveOrZero(message = "Le prix doit être positif ou nul") BigDecimal prixUnitaire) {}

    public record PieceResponse(Long id, String reference, String designation, int stock,
                                int seuilAlerte, BigDecimal prixUnitaire, boolean enAlerte) {
        public static PieceResponse from(Piece p) {
            return new PieceResponse(p.getId(), p.getReference(), p.getDesignation(), p.getStock(),
                    p.getSeuilAlerte(), p.getPrixUnitaire(), p.getStock() <= p.getSeuilAlerte());
        }
    }

    public record ConsommationRequest(
            @NotNull(message = "La pièce est obligatoire") Long pieceId,
            @Min(value = 1, message = "La quantité doit être au moins 1") int quantite) {}

    public record LigneConsommation(Long id, Long pieceId, String reference, String designation,
                                    int quantite, BigDecimal prixUnitaire, BigDecimal total) {}

    /** Pièces consommées par une intervention et coût réel des pièces (RG-18). */
    public record ConsommationResponse(List<LigneConsommation> lignes, BigDecimal coutPieces) {}
}
