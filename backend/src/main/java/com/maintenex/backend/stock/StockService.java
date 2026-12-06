package com.maintenex.backend.stock;

import com.maintenex.backend.entity.Intervention;
import com.maintenex.backend.enums.StatutIntervention;
import com.maintenex.backend.exception.BusinessRuleException;
import com.maintenex.backend.exception.ResourceNotFoundException;
import com.maintenex.backend.repository.InterventionRepository;
import com.maintenex.backend.stock.StockDtos.*;
import java.math.BigDecimal;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class StockService {
    private final PieceRepository pieces;
    private final InterventionPieceRepository lignes;
    private final InterventionRepository interventions;

    public StockService(PieceRepository pieces, InterventionPieceRepository lignes, InterventionRepository interventions) {
        this.pieces = pieces;
        this.lignes = lignes;
        this.interventions = interventions;
    }

    @Transactional(readOnly = true)
    public List<PieceResponse> findAll() {
        return pieces.findAll().stream().map(PieceResponse::from).toList();
    }

    public PieceResponse create(PieceRequest r) {
        if (pieces.existsByReference(r.reference())) throw new BusinessRuleException("Cette référence existe déjà (RG-17)");
        Piece p = new Piece();
        apply(p, r);
        return PieceResponse.from(pieces.save(p));
    }

    public PieceResponse update(Long id, PieceRequest r) {
        Piece p = pieces.findById(id).orElseThrow(() -> new ResourceNotFoundException("Pièce introuvable"));
        if (pieces.existsByReferenceAndIdNot(r.reference(), id)) throw new BusinessRuleException("Cette référence existe déjà (RG-17)");
        apply(p, r);
        return PieceResponse.from(p);
    }

    public void delete(Long id) {
        if (!pieces.existsById(id)) throw new ResourceNotFoundException("Pièce introuvable");
        if (lignes.existsByPieceId(id))
            throw new BusinessRuleException("Suppression refusée : cette pièce a déjà été consommée (RG-19)");
        pieces.deleteById(id);
    }

    @Transactional(readOnly = true)
    public ConsommationResponse consommation(Long interventionId) {
        return toResponse(lignes.findByInterventionId(interventionId));
    }

    /** RG-18 : on ne consomme que sur une intervention EN_COURS, avec un stock suffisant. */
    public ConsommationResponse consommer(Long interventionId, ConsommationRequest r) {
        Intervention i = interventions.findById(interventionId)
                .orElseThrow(() -> new ResourceNotFoundException("Intervention introuvable"));
        verifierEnCours(i.getStatut());
        Piece p = pieces.findById(r.pieceId()).orElseThrow(() -> new ResourceNotFoundException("Pièce introuvable"));
        verifierStock(p.getStock(), r.quantite(), p.getReference());
        p.setStock(p.getStock() - r.quantite());
        InterventionPiece l = new InterventionPiece();
        l.setIntervention(i);
        l.setPiece(p);
        l.setQuantite(r.quantite());
        l.setPrixUnitaire(p.getPrixUnitaire());
        lignes.save(l);
        return toResponse(lignes.findByInterventionId(interventionId));
    }

    /** Annulation d'une ligne : le stock est restitué tant que l'intervention est EN_COURS. */
    public ConsommationResponse annuler(Long interventionId, Long ligneId) {
        InterventionPiece l = lignes.findById(ligneId).orElseThrow(() -> new ResourceNotFoundException("Ligne introuvable"));
        if (!l.getIntervention().getId().equals(interventionId)) throw new ResourceNotFoundException("Ligne introuvable");
        verifierEnCours(l.getIntervention().getStatut());
        l.getPiece().setStock(l.getPiece().getStock() + l.getQuantite());
        lignes.delete(l);
        return toResponse(lignes.findByInterventionId(interventionId));
    }

    public static void verifierEnCours(StatutIntervention statut) {
        if (statut != StatutIntervention.EN_COURS)
            throw new BusinessRuleException("Les pièces ne se consomment que sur une intervention EN_COURS (RG-18)");
    }

    public static void verifierStock(int stock, int demande, String reference) {
        if (demande > stock)
            throw new BusinessRuleException("Stock insuffisant pour " + reference + " : " + stock + " disponible(s) (RG-18)");
    }

    private void apply(Piece p, PieceRequest r) {
        p.setReference(r.reference());
        p.setDesignation(r.designation());
        p.setStock(r.stock());
        p.setSeuilAlerte(r.seuilAlerte());
        p.setPrixUnitaire(r.prixUnitaire());
    }

    private ConsommationResponse toResponse(List<InterventionPiece> list) {
        List<LigneConsommation> out = list.stream().map(l -> new LigneConsommation(
                l.getId(), l.getPiece().getId(), l.getPiece().getReference(), l.getPiece().getDesignation(),
                l.getQuantite(), l.getPrixUnitaire(), l.getPrixUnitaire().multiply(BigDecimal.valueOf(l.getQuantite())))).toList();
        BigDecimal total = out.stream().map(LigneConsommation::total).reduce(BigDecimal.ZERO, BigDecimal::add);
        return new ConsommationResponse(out, total);
    }
}
