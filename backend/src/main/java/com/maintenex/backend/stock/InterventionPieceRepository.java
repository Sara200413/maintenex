package com.maintenex.backend.stock;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface InterventionPieceRepository extends JpaRepository<InterventionPiece, Long> {
    @Query("SELECT ip FROM InterventionPiece ip JOIN FETCH ip.piece WHERE ip.intervention.id = :id ORDER BY ip.id")
    List<InterventionPiece> findByInterventionId(@Param("id") Long id);

    boolean existsByPieceId(Long pieceId);
}
