package com.maintenex.backend.service;

import static org.junit.jupiter.api.Assertions.*;

import com.maintenex.backend.ia.AffectationScoring;
import com.maintenex.backend.ia.AffectationScoring.*;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;

/** RG-20 à RG-22 : couche IA (extraction, similarité, score, écarts). Logique pure, sans base. */
class IaTest {

    private final List<CompetenceDef> defs = List.of(
            new CompetenceDef("Hydraulique", List.of("fuite", "fuit", "pompe", "pression", "huile")),
            new CompetenceDef("Mécanique", List.of("bruit", "roulement", "vibration")),
            new CompetenceDef("Électricité", List.of("court-circuit", "disjoncteur")));

    private Candidat karim(int enCours) {
        return new Candidat(1L, "Karim", Map.of("Hydraulique", 3, "Mécanique", 2), enCours,
                List.of("Fuite d'huile sur la pompe du convoyeur", "Remplacement roulement bruyant"));
    }

    private final Candidat salma = new Candidat(2L, "Salma", Map.of("Électricité", 3), 0,
            List.of("Disjoncteur qui saute sur le tableau"));

    @Test
    void testRG21_ExtractionIgnoreAccentsEtCasse() {
        List<String> r = AffectationScoring.extraire("La POMPE fuit et fait du bruit", defs);
        assertEquals(List.of("Hydraulique", "Mécanique"), r);
    }

    @Test
    void testRG21_AucuneCompetenceSiTexteSansMotCle() {
        assertTrue(AffectationScoring.extraire("Réglage esthétique du capot", defs).isEmpty());
    }

    @Test
    void testRG21_SimilariteEntreZeroEtUn() {
        double[] s = AffectationScoring.similarites("fuite huile pompe", List.of("Fuite d'huile sur la pompe", "Peinture du mur"));
        assertTrue(s[0] > s[1]);
        assertTrue(s[0] <= 1.0 && s[1] >= 0.0);
    }

    @Test
    void testRG21_TechnicienCompetentEstRecommandeEnPremier() {
        List<Resultat> r = AffectationScoring.classer("La pompe fuit et fait du bruit", defs, List.of(salma, karim(1)), 3);
        assertEquals("Karim", r.get(0).nom());
        assertTrue(r.get(0).score() > r.get(1).score());
        assertEquals(List.of("Hydraulique", "Mécanique"), r.get(0).maitrisees());
    }

    @Test
    void testRG06_TechnicienSurcharge_EstIndisponibleEtDernier() {
        List<Resultat> r = AffectationScoring.classer("La pompe fuit", defs, List.of(karim(3), salma), 3);
        assertEquals("Salma", r.get(0).nom());
        assertFalse(r.get(1).disponible());
    }

    @Test
    void testRG21_CompetenceManquanteEstSignalee() {
        List<Resultat> r = AffectationScoring.classer("court-circuit sur le moteur", defs, List.of(karim(0)), 3);
        assertEquals(List.of("Électricité"), r.get(0).manquantes());
        assertTrue(r.get(0).explication().contains("il manque"));
    }

    @Test
    void testRG21_ScoreToujoursEntre0Et100() {
        for (Resultat x : AffectationScoring.classer("pompe fuite bruit", defs, List.of(karim(0), salma, karim(3)), 3)) {
            assertTrue(x.score() >= 0 && x.score() <= 100);
        }
    }

    @Test
    void testRG22_EcartsCompetenceSansTechnicienQualifie() {
        List<Ecart> e = AffectationScoring.ecarts(List.of("court-circuit moteur", "fuite pompe"), defs,
                List.of(Map.of("Hydraulique", 3), Map.of("Électricité", 1)));
        Ecart elec = e.stream().filter(x -> x.competence().equals("Électricité")).findFirst().orElseThrow();
        assertEquals(1, elec.demandes());
        assertEquals(0, elec.qualifies());
        assertEquals("Électricité", e.get(0).competence());  // le plus urgent d'abord
    }
}
