package com.maintenex.backend.repository;

import com.maintenex.backend.entity.Intervention;
import com.maintenex.backend.enums.StatutIntervention;
import com.maintenex.backend.enums.TypeIntervention;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;

public interface InterventionRepository extends JpaRepository<Intervention, Long> {

    long countByTechnicienIdAndStatut(Long technicienId, StatutIntervention statut);

    long countByTechnicienIdAndStatutIn(Long technicienId, List<StatutIntervention> statuts);

    long countByEquipementIdAndType(Long equipementId, TypeIntervention type);

    boolean existsByEquipementId(Long equipementId);

    boolean existsByTechnicienId(Long technicienId);

    boolean existsByEquipementIdAndStatutNot(Long equipementId, StatutIntervention statut);

    @Query("SELECT i FROM Intervention i JOIN FETCH i.equipement JOIN FETCH i.technicien " +
            "WHERE i.statut <> 'TERMINEE' AND i.datePlanifiee <= :dateLimite ORDER BY i.datePlanifiee ASC")
    List<Intervention> findAVenirOuEnRetard(@Param("dateLimite") LocalDate dateLimite);

    @Query("SELECT i FROM Intervention i JOIN FETCH i.equipement JOIN FETCH i.technicien ORDER BY i.datePlanifiee DESC")
    List<Intervention> findAllWithDetails();
}