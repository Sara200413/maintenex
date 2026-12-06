package com.maintenex.backend.preventif;

import com.maintenex.backend.entity.Equipement;
import com.maintenex.backend.entity.Technicien;
import jakarta.persistence.*;
import java.time.LocalDate;
import org.hibernate.type.NumericBooleanConverter;

@Entity
@Table(name = "plan_preventif")
public class PlanPreventif {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "equipement_id", nullable = false)
    private Equipement equipement;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "technicien_id", nullable = false)
    private Technicien technicien;

    @Column(nullable = false, length = 300)
    private String description;

    @Column(name = "periodicite_jours", nullable = false)
    private int periodiciteJours;

    @Column(name = "prochaine_date", nullable = false)
    private LocalDate prochaineDate;

    @Convert(converter = NumericBooleanConverter.class)
    @Column(nullable = false)
    private boolean actif = true;

    public Long getId() { return id; }
    public Equipement getEquipement() { return equipement; }
    public void setEquipement(Equipement v) { equipement = v; }
    public Technicien getTechnicien() { return technicien; }
    public void setTechnicien(Technicien v) { technicien = v; }
    public String getDescription() { return description; }
    public void setDescription(String v) { description = v; }
    public int getPeriodiciteJours() { return periodiciteJours; }
    public void setPeriodiciteJours(int v) { periodiciteJours = v; }
    public LocalDate getProchaineDate() { return prochaineDate; }
    public void setProchaineDate(LocalDate v) { prochaineDate = v; }
    public boolean isActif() { return actif; }
    public void setActif(boolean v) { actif = v; }
}
