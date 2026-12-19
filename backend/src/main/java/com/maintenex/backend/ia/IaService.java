package com.maintenex.backend.ia;

import com.maintenex.backend.entity.Intervention;
import com.maintenex.backend.enums.StatutIntervention;
import com.maintenex.backend.exception.BusinessRuleException;
import com.maintenex.backend.exception.ResourceNotFoundException;
import com.maintenex.backend.ia.AffectationScoring.*;
import com.maintenex.backend.ia.IaDtos.*;
import com.maintenex.backend.repository.InterventionRepository;
import com.maintenex.backend.repository.TechnicienRepository;
import java.util.*;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class IaService {
    private final CompetenceRepository competences;
    private final TechnicienCompetenceRepository niveaux;
    private final TechnicienRepository techniciens;
    private final InterventionRepository interventions;

    public IaService(CompetenceRepository competences, TechnicienCompetenceRepository niveaux,
                     TechnicienRepository techniciens, InterventionRepository interventions) {
        this.competences = competences;
        this.niveaux = niveaux;
        this.techniciens = techniciens;
        this.interventions = interventions;
    }

    @Transactional(readOnly = true)
    public List<CompetenceResponse> competences() {
        return competences.findAll().stream().map(CompetenceResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public List<NiveauResponse> niveauxDuTechnicien(Long technicienId) {
        Map<Long, String> noms = competences.findAll().stream().collect(Collectors.toMap(Competence::getId, Competence::getNom));
        return niveaux.findByTechnicienId(technicienId).stream()
                .map(n -> new NiveauResponse(n.getCompetenceId(), noms.get(n.getCompetenceId()), n.getNiveau())).toList();
    }

    /** Remplace l'ensemble des compétences d'un technicien (RG-20 : niveau de 1 à 3, une ligne par compétence). */
    public List<NiveauResponse> definirNiveaux(Long technicienId, NiveauxRequest r) {
        if (!techniciens.existsById(technicienId)) throw new ResourceNotFoundException("Technicien introuvable");
        Set<Long> connues = competences.findAll().stream().map(Competence::getId).collect(Collectors.toSet());
        Set<Long> vues = new HashSet<>();
        for (NiveauRequest n : r.niveaux()) {
            if (!connues.contains(n.competenceId())) throw new ResourceNotFoundException("Compétence introuvable");
            if (!vues.add(n.competenceId())) throw new BusinessRuleException("Compétence en double dans la liste (RG-20)");
        }
        niveaux.deleteByTechnicienId(technicienId);
        niveaux.flush();
        for (NiveauRequest n : r.niveaux()) {
            TechnicienCompetence tc = new TechnicienCompetence();
            tc.setTechnicienId(technicienId);
            tc.setCompetenceId(n.competenceId());
            tc.setNiveau(n.niveau());
            niveaux.save(tc);
        }
        return niveauxDuTechnicien(technicienId);
    }

    /** RG-21 : recommandation de techniciens pour une panne décrite en texte libre. */
    @Transactional(readOnly = true)
    public AffectationResponse recommander(String description) {
        List<CompetenceDef> defs = definitions();
        List<Candidat> candidats = candidats();
        List<String> requises = AffectationScoring.extraire(description, defs);
        return new AffectationResponse(requises, AffectationScoring.classer(description, defs, candidats, 3));
    }

    /** RG-22 : compétences demandées par les interventions ouvertes, face aux techniciens qualifiés. */
    @Transactional(readOnly = true)
    public List<Ecart> ecarts() {
        List<String> textes = interventions.findAllWithDetails().stream()
                .filter(i -> i.getStatut() != StatutIntervention.TERMINEE && i.getDescription() != null)
                .map(Intervention::getDescription).toList();
        List<Map<String, Integer>> parTech = candidats().stream().map(Candidat::niveaux).toList();
        return AffectationScoring.ecarts(textes, definitions(), parTech);
    }

    private List<CompetenceDef> definitions() {
        return competences.findAll().stream()
                .map(c -> new CompetenceDef(c.getNom(), Arrays.stream(c.getMotsCles().split(",")).map(String::trim).toList()))
                .toList();
    }

    private List<Candidat> candidats() {
        Map<Long, String> noms = competences.findAll().stream().collect(Collectors.toMap(Competence::getId, Competence::getNom));
        Map<Long, Map<String, Integer>> niv = new HashMap<>();
        for (TechnicienCompetence tc : niveaux.findAll())
            niv.computeIfAbsent(tc.getTechnicienId(), k -> new HashMap<>()).put(noms.get(tc.getCompetenceId()), tc.getNiveau());
        Map<Long, List<String>> histo = new HashMap<>();
        Map<Long, Integer> enCours = new HashMap<>();
        for (Intervention i : interventions.findAllWithDetails()) {
            Long t = i.getTechnicien().getId();
            if (i.getStatut() == StatutIntervention.EN_COURS) enCours.merge(t, 1, Integer::sum);
            if (i.getStatut() == StatutIntervention.TERMINEE && i.getDescription() != null)
                histo.computeIfAbsent(t, k -> new ArrayList<>()).add(i.getDescription());
        }
        return techniciens.findAll().stream().map(t -> new Candidat(t.getId(), t.getNom(),
                niv.getOrDefault(t.getId(), Map.of()), enCours.getOrDefault(t.getId(), 0),
                histo.getOrDefault(t.getId(), List.of()))).toList();
    }
}
