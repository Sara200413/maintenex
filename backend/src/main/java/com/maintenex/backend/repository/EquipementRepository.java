package com.maintenex.backend.repository;

import com.maintenex.backend.entity.Equipement;
import com.maintenex.backend.enums.StatutEquipement;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface EquipementRepository extends JpaRepository<Equipement, Long> {
    boolean existsByCode(String code);
    boolean existsByCodeAndIdNot(String code, Long id);
    List<Equipement> findByStatut(StatutEquipement statut);
}