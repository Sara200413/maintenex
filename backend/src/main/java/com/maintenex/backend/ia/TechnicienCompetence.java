package com.maintenex.backend.ia;

import jakarta.persistence.*;

@Entity
@Table(name = "technicien_competence")
public class TechnicienCompetence {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "technicien_id", nullable = false)
    private Long technicienId;

    @Column(name = "competence_id", nullable = false)
    private Long competenceId;

    /** 1 = notions, 2 = autonome, 3 = expert. */
    @Column(nullable = false)
    private int niveau;

    public Long getId() { return id; }
    public Long getTechnicienId() { return technicienId; }
    public void setTechnicienId(Long v) { technicienId = v; }
    public Long getCompetenceId() { return competenceId; }
    public void setCompetenceId(Long v) { competenceId = v; }
    public int getNiveau() { return niveau; }
    public void setNiveau(int v) { niveau = v; }
}
