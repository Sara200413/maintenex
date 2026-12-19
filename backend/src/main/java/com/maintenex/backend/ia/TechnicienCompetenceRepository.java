package com.maintenex.backend.ia;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TechnicienCompetenceRepository extends JpaRepository<TechnicienCompetence, Long> {
    List<TechnicienCompetence> findByTechnicienId(Long technicienId);
    void deleteByTechnicienId(Long technicienId);
}
