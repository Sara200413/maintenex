package com.maintenex.backend.entity;

import com.maintenex.backend.enums.StatutEquipement;
import jakarta.persistence.*;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "equipement")
public class Equipement {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 30)
    private String code;

    @Column(nullable = false, length = 100)
    private String nom;

    @Column(length = 50)
    private String type;

    @Column(length = 100)
    private String localisation;

    @Column(name = "date_mise_en_service")
    private LocalDate dateMiseEnService;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private StatutEquipement statut = StatutEquipement.EN_SERVICE;

    @OneToMany(mappedBy = "equipement", fetch = FetchType.LAZY)
    private List<Intervention> interventions = new ArrayList<>();

    // Constructeurs
    public Equipement() {}

    // Getters et Setters
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }

    public String getNom() { return nom; }
    public void setNom(String nom) { this.nom = nom; }

    public String getType() { return type; }
    public void setType(String type) { this.type = type; }

    public String getLocalisation() { return localisation; }
    public void setLocalisation(String localisation) { this.localisation = localisation; }

    public LocalDate getDateMiseEnService() { return dateMiseEnService; }
    public void setDateMiseEnService(LocalDate dateMiseEnService) { this.dateMiseEnService = dateMiseEnService; }

    public StatutEquipement getStatut() { return statut; }
    public void setStatut(StatutEquipement statut) { this.statut = statut; }

    public List<Intervention> getInterventions() { return interventions; }
    public void setInterventions(List<Intervention> interventions) { this.interventions = interventions; }
}