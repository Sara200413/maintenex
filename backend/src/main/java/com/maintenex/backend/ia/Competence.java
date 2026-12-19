package com.maintenex.backend.ia;

import jakarta.persistence.*;

@Entity
@Table(name = "competence")
public class Competence {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 50)
    private String nom;

    /** Mots-clés séparés par des virgules : ils servent à repérer la compétence dans un texte. */
    @Column(name = "mots_cles", nullable = false, length = 500)
    private String motsCles;

    public Long getId() { return id; }
    public String getNom() { return nom; }
    public void setNom(String v) { nom = v; }
    public String getMotsCles() { return motsCles; }
    public void setMotsCles(String v) { motsCles = v; }
}
