package com.maintenex.backend.stock;

import jakarta.persistence.*;
import java.math.BigDecimal;

@Entity
@Table(name = "piece")
public class Piece {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 30)
    private String reference;

    @Column(nullable = false, length = 100)
    private String designation;

    @Column(nullable = false)
    private int stock;

    @Column(name = "seuil_alerte", nullable = false)
    private int seuilAlerte;

    @Column(name = "prix_unitaire", nullable = false, precision = 12, scale = 2)
    private BigDecimal prixUnitaire = BigDecimal.ZERO;

    public Long getId() { return id; }
    public void setId(Long v) { id = v; }
    public String getReference() { return reference; }
    public void setReference(String v) { reference = v; }
    public String getDesignation() { return designation; }
    public void setDesignation(String v) { designation = v; }
    public int getStock() { return stock; }
    public void setStock(int v) { stock = v; }
    public int getSeuilAlerte() { return seuilAlerte; }
    public void setSeuilAlerte(int v) { seuilAlerte = v; }
    public BigDecimal getPrixUnitaire() { return prixUnitaire; }
    public void setPrixUnitaire(BigDecimal v) { prixUnitaire = v; }
}
