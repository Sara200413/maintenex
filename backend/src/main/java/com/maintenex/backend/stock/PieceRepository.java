package com.maintenex.backend.stock;

import org.springframework.data.jpa.repository.JpaRepository;

public interface PieceRepository extends JpaRepository<Piece, Long> {
    boolean existsByReference(String reference);
    boolean existsByReferenceAndIdNot(String reference, Long id);
}
