package com.maintenex.backend.ia;

import java.text.Normalizer;
import java.util.*;

/**
 * Logique « IA » pure (sans Spring, sans base) : testable directement.
 * 1. extraction des compétences requises depuis un texte libre (dictionnaire de mots-clés) ;
 * 2. similarité TF-IDF + cosinus avec les pannes déjà traitées (expérience) ;
 * 3. score d'affectation = compétences (50 %) + charge (20 %) + expérience (30 %).
 */
public final class AffectationScoring {
    private AffectationScoring() {}

    public static final int MAX_EN_COURS = 3;          // RG-06
    static final double POIDS_COMPETENCES = 0.5, POIDS_CHARGE = 0.2, POIDS_EXPERIENCE = 0.3;
    private static final Set<String> MOTS_VIDES = Set.of(
            "les", "des", "une", "est", "sur", "dans", "pour", "avec", "pas", "que", "qui", "par", "aux",
            "elle", "ses", "ces", "son", "sont", "etait", "fait", "faire", "plus", "tres", "mais", "ligne");

    public record CompetenceDef(String nom, List<String> motsCles) {}
    public record Candidat(Long id, String nom, Map<String, Integer> niveaux, int enCours, List<String> historique) {}
    public record Resultat(Long technicienId, String nom, int score, boolean disponible,
                           List<String> maitrisees, List<String> manquantes,
                           int experiencePct, int enCours, String explication) {}
    public record Ecart(String competence, long demandes, long qualifies) {}

    /** minuscules, sans accents, ponctuation remplacée par des espaces. */
    public static String normaliser(String s) {
        if (s == null) return "";
        String n = Normalizer.normalize(s.toLowerCase(Locale.ROOT), Normalizer.Form.NFD)
                .replaceAll("\\p{M}+", "");
        return n.replaceAll("[^a-z0-9]+", " ").trim();
    }

    static List<String> tokens(String s) {
        List<String> out = new ArrayList<>();
        for (String t : normaliser(s).split(" "))
            if (t.length() >= 3 && !MOTS_VIDES.contains(t)) out.add(t);
        return out;
    }

    /** Compétences dont au moins un mot-clé (début de mot) apparaît dans le texte. */
    public static List<String> extraire(String texte, List<CompetenceDef> defs) {
        String t = " " + normaliser(texte) + " ";
        List<String> requises = new ArrayList<>();
        for (CompetenceDef d : defs)
            for (String kw : d.motsCles()) {
                String k = normaliser(kw);
                if (!k.isEmpty() && t.contains(" " + k)) { requises.add(d.nom()); break; }
            }
        return requises;
    }

    /** Similarité cosinus (TF-IDF) entre la requête et chaque document du corpus, dans [0, 1]. */
    public static double[] similarites(String requete, List<String> corpus) {
        double[] res = new double[corpus.size()];
        if (corpus.isEmpty()) return res;
        List<List<String>> docs = new ArrayList<>();
        for (String c : corpus) docs.add(tokens(c));
        List<String> q = tokens(requete);
        Map<String, Integer> df = new HashMap<>();
        for (List<String> d : docs) for (String w : new HashSet<>(d)) df.merge(w, 1, Integer::sum);
        for (String w : new HashSet<>(q)) df.merge(w, 1, Integer::sum);
        int n = docs.size() + 1;
        Map<String, Double> vq = vecteur(q, df, n);
        for (int i = 0; i < docs.size(); i++) res[i] = cosinus(vq, vecteur(docs.get(i), df, n));
        return res;
    }

    private static Map<String, Double> vecteur(List<String> mots, Map<String, Integer> df, int n) {
        Map<String, Double> v = new HashMap<>();
        for (String w : mots) v.merge(w, 1.0, Double::sum);
        v.replaceAll((w, tf) -> tf * (Math.log((n + 1.0) / (df.getOrDefault(w, 0) + 1.0)) + 1.0));
        return v;
    }

    private static double cosinus(Map<String, Double> a, Map<String, Double> b) {
        double dot = 0, na = 0, nb = 0;
        for (var e : a.entrySet()) { na += e.getValue() * e.getValue(); Double x = b.get(e.getKey()); if (x != null) dot += e.getValue() * x; }
        for (double x : b.values()) nb += x * x;
        return na == 0 || nb == 0 ? 0 : dot / (Math.sqrt(na) * Math.sqrt(nb));
    }

    /** Classe les techniciens : disponibles d'abord, puis par score décroissant. */
    public static List<Resultat> classer(String description, List<CompetenceDef> defs, List<Candidat> candidats, int max) {
        List<String> requises = extraire(description, defs);
        List<String> corpus = new ArrayList<>();
        List<Integer> proprietaire = new ArrayList<>();
        for (int c = 0; c < candidats.size(); c++)
            for (String h : candidats.get(c).historique()) { corpus.add(h); proprietaire.add(c); }
        double[] sim = similarites(description, corpus);
        double[] meilleure = new double[candidats.size()];
        for (int i = 0; i < sim.length; i++) meilleure[proprietaire.get(i)] = Math.max(meilleure[proprietaire.get(i)], sim[i]);

        List<Resultat> out = new ArrayList<>();
        for (int c = 0; c < candidats.size(); c++) {
            Candidat k = candidats.get(c);
            List<String> ok = new ArrayList<>(), manque = new ArrayList<>();
            double couverture = 0;
            for (String r : requises) {
                int niv = k.niveaux().getOrDefault(r, 0);
                if (niv > 0) { ok.add(r); couverture += Math.min(niv, 3) / 3.0; } else manque.add(r);
            }
            double comp = requises.isEmpty() ? 0.5 : couverture / requises.size();
            double charge = Math.max(0, 1.0 - (double) k.enCours() / MAX_EN_COURS);
            double score = POIDS_COMPETENCES * comp + POIDS_CHARGE * charge + POIDS_EXPERIENCE * meilleure[c];
            int pct = (int) Math.round(meilleure[c] * 100);
            out.add(new Resultat(k.id(), k.nom(), (int) Math.round(score * 100), k.enCours() < MAX_EN_COURS,
                    ok, manque, pct, k.enCours(), explication(k, requises, ok, manque, pct)));
        }
        out.sort(Comparator.comparing((Resultat r) -> !r.disponible()).thenComparing(Comparator.comparingInt(Resultat::score).reversed()));
        return out.size() > max ? new ArrayList<>(out.subList(0, max)) : out;
    }

    static String explication(Candidat k, List<String> requises, List<String> ok, List<String> manque, int pct) {
        StringBuilder s = new StringBuilder(k.nom());
        if (requises.isEmpty()) s.append(" : aucune compétence précise détectée dans la description");
        else {
            s.append(" maîtrise ").append(ok.size()).append(" compétence(s) sur ").append(requises.size()).append(" requise(s)");
            if (!ok.isEmpty()) s.append(" (").append(String.join(", ", ok)).append(")");
            if (!manque.isEmpty()) s.append(" ; il manque : ").append(String.join(", ", manque));
        }
        s.append(". ");
        if (k.enCours() >= MAX_EN_COURS) s.append("Indisponible : déjà ").append(k.enCours()).append(" interventions en cours (RG-06). ");
        else s.append(k.enCours()).append(" intervention(s) en cours sur ").append(MAX_EN_COURS).append(". ");
        if (pct > 0) s.append("Panne la plus proche déjà traitée : similarité ").append(pct).append(" %.");
        else s.append("Aucune panne similaire dans son historique.");
        return s.toString();
    }

    /** Pour chaque compétence : nombre de demandes (textes) et de techniciens qualifiés (niveau >= 2). */
    public static List<Ecart> ecarts(List<String> textesDemandes, List<CompetenceDef> defs, Collection<Map<String, Integer>> niveauxParTechnicien) {
        List<Ecart> out = new ArrayList<>();
        for (CompetenceDef d : defs) {
            long demandes = textesDemandes.stream().filter(t -> extraire(t, List.of(d)).contains(d.nom())).count();
            long qualifies = niveauxParTechnicien.stream().filter(m -> m.getOrDefault(d.nom(), 0) >= 2).count();
            out.add(new Ecart(d.nom(), demandes, qualifies));
        }
        out.sort(Comparator.comparingLong((Ecart e) -> e.qualifies()).thenComparing(Comparator.comparingLong(Ecart::demandes).reversed()));
        return out;
    }
}
