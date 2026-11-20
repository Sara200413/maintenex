-- 1. Nombre de pannes par équipement
SELECT e.code, e.nom, COUNT(i.id) AS nb_pannes
FROM equipement e
         LEFT JOIN intervention i ON e.id = i.equipement_id AND i.type = 'CORRECTIVE'
GROUP BY e.id, e.code, e.nom
ORDER BY nb_pannes DESC;

-- 2. MTTR (durée moyenne des réparations correctives terminées) par équipement
SELECT e.code, e.nom, ROUND(NVL(AVG(i.duree_min), 0), 2) AS mttr_minutes
FROM equipement e
         LEFT JOIN intervention i ON e.id = i.equipement_id
    AND i.type = 'CORRECTIVE'
    AND i.statut = 'TERMINEE'
GROUP BY e.id, e.code, e.nom;

-- 3. Coût total de maintenance par équipement
SELECT e.code, e.nom, NVL(SUM(i.cout), 0) AS cout_total
FROM equipement e
         LEFT JOIN intervention i ON e.id = i.equipement_id AND i.statut = 'TERMINEE'
GROUP BY e.id, e.code, e.nom
ORDER BY cout_total DESC;

-- 4. Interventions planifiées dans les 7 prochains jours
SELECT i.id, i.type, i.date_planifiee, e.code AS equipement, t.nom AS technicien
FROM intervention i
         JOIN equipement e ON i.equipement_id = e.id
         JOIN technicien t ON i.technicien_id = t.id
WHERE i.statut <> 'TERMINEE'
  AND TRUNC(i.date_planifiee) BETWEEN TRUNC(SYSDATE) AND TRUNC(SYSDATE) + 7
ORDER BY i.date_planifiee ASC;

-- 5. Charge de travail par technicien
SELECT t.nom, t.specialite,
       COUNT(CASE WHEN i.statut = 'EN_COURS' THEN 1 END) AS en_cours,
       COUNT(CASE WHEN i.statut = 'PLANIFIEE' THEN 1 END) AS planifiees,
       COUNT(i.id) AS charge_totale
FROM technicien t
         LEFT JOIN intervention i ON t.id = i.technicien_id AND i.statut IN ('EN_COURS', 'PLANIFIEE')
GROUP BY t.id, t.nom, t.specialite
ORDER BY charge_totale DESC;

-- 6. Équipements actuellement hors service
SELECT code, nom, type, localisation, statut
FROM equipement
WHERE statut IN ('EN_PANNE', 'EN_MAINTENANCE');