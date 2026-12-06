package com.maintenex.backend.stock;

import com.maintenex.backend.entity.Intervention;
import jakarta.persistence.*;
import java.math.BigDecimal;

@Entity
@Table(name = "intervention_piece")
public class InterventionPiece {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "intervention_id", nullable = false)
    private Intervention intervention;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "piece_id", nullable = false)
    private Piece piece;

    @Column(nullable = false)
    private int quantite;

    /** Prix figé au moment de la consommation : le coût réel ne bouge plus si le catalogue change. */
    @Column(name = "prix_unitaire", nullable = false, precision = 12, scale = 2)
    private BigDecimal prixUnitaire;

    public Long getId() { return id; }
    public Intervention getIntervention() { return intervention; }
    public void setIntervention(Intervention v) { intervention = v; }
    public Piece getPiece() { return piece; }
    public void setPiece(Piece v) { piece = v; }
    public int getQuantite() { return quantite; }
    public void setQuantite(int v) { quantite = v; }
    public BigDecimal getPrixUnitaire() { return prixUnitaire; }
    public void setPrixUnitaire(BigDecimal v) { prixUnitaire = v; }
}
