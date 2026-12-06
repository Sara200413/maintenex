package com.maintenex.backend.preventif;

import java.time.LocalDate;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PlanPreventifRepository extends JpaRepository<PlanPreventif, Long> {
    @Query("SELECT p FROM PlanPreventif p JOIN FETCH p.equipement JOIN FETCH p.technicien ORDER BY p.prochaineDate")
    List<PlanPreventif> findAllWithDetails();

    @Query("SELECT p FROM PlanPreventif p JOIN FETCH p.equipement JOIN FETCH p.technicien " +
            "WHERE p.prochaineDate <= :horizon")
    List<PlanPreventif> findEchus(@Param("horizon") LocalDate horizon);
}
