-- Techniciens
INSERT INTO technicien (nom, specialite, email) VALUES ('Youssef Alami', 'Mécanique', 'y.alami@maintenex.ma');
INSERT INTO technicien (nom, specialite, email) VALUES ('Sara Bennani', 'Électrique', 's.bennani@maintenex.ma');
INSERT INTO technicien (nom, specialite, email) VALUES ('Karim Tazi', 'Hydraulique', 'k.tazi@maintenex.ma');
INSERT INTO technicien (nom, specialite, email) VALUES ('Nadia Idrissi', 'Automatisme', 'n.idrissi@maintenex.ma');

-- Équipements
INSERT INTO equipement (code, nom, type, localisation, date_mise_en_service, statut)
VALUES ('EQ-COMP-01', 'Compresseur Atlas Copco', 'Compresseur', 'Atelier A', DATE '2022-03-15', 'EN_SERVICE');
INSERT INTO equipement (code, nom, type, localisation, date_mise_en_service, statut)
VALUES ('EQ-CONV-02', 'Convoyeur Principal Ligne 1', 'Convoyeur', 'Ligne 1', DATE '2021-06-10', 'EN_PANNE');
INSERT INTO equipement (code, nom, type, localisation, date_mise_en_service, statut)
VALUES ('EQ-POMP-03', 'Pompe Hydraulique Rexroth', 'Pompe', 'Atelier B', DATE '2023-01-20', 'EN_MAINTENANCE');
INSERT INTO equipement (code, nom, type, localisation, date_mise_en_service, statut)
VALUES ('EQ-TOUR-04', 'Tour CNC Haas ST-20', 'Machine-outil', 'Atelier Usinage', DATE '2020-11-05', 'EN_SERVICE');
INSERT INTO equipement (code, nom, type, localisation, date_mise_en_service, statut)
VALUES ('EQ-ROBO-05', 'Bras Robotisé KUKA KR16', 'Robot', 'Ligne 2', DATE '2024-02-12', 'EN_SERVICE');

-- Interventions TERMINEE
INSERT INTO intervention (type, date_planifiee, date_realisation, duree_min, cout, statut, description, equipement_id, technicien_id)
VALUES ('CORRECTIVE', SYSDATE - 20, SYSDATE - 19, 120, 1500.00, 'TERMINEE', 'Remplacement courroie principale', 1, 1);
INSERT INTO intervention (type, date_planifiee, date_realisation, duree_min, cout, statut, description, equipement_id, technicien_id)
VALUES ('CORRECTIVE', SYSDATE - 15, SYSDATE - 15, 90, 850.50, 'TERMINEE', 'Fuite huile joint spi', 3, 3);
INSERT INTO intervention (type, date_planifiee, date_realisation, duree_min, cout, statut, description, equipement_id, technicien_id)
VALUES ('PREVENTIVE', SYSDATE - 10, SYSDATE - 10, 60, 300.00, 'TERMINEE', 'Graissage et contrôle capteurs', 4, 4);
INSERT INTO intervention (type, date_planifiee, date_realisation, duree_min, cout, statut, description, equipement_id, technicien_id)
VALUES ('CORRECTIVE', SYSDATE - 8, SYSDATE - 7, 240, 3200.00, 'TERMINEE', 'Changement variateur de fréquence', 2, 2);

-- Interventions EN_COURS
INSERT INTO intervention (type, date_planifiee, date_realisation, duree_min, cout, statut, description, equipement_id, technicien_id)
VALUES ('CORRECTIVE', SYSDATE - 1, NULL, NULL, 0, 'EN_COURS', 'Blocage moteur tapis roulant', 2, 1);
INSERT INTO intervention (type, date_planifiee, date_realisation, duree_min, cout, statut, description, equipement_id, technicien_id)
VALUES ('PREVENTIVE', SYSDATE, NULL, NULL, 0, 'EN_COURS', 'Révision trimestrielle pression', 3, 3);

-- Intervention EN RETARD (PLANIFIEE avec date passée)
INSERT INTO intervention (type, date_planifiee, date_realisation, duree_min, cout, statut, description, equipement_id, technicien_id)
VALUES ('PREVENTIVE', SYSDATE - 3, NULL, NULL, 0, 'PLANIFIEE', 'Calibration axe Z', 5, 4);

-- Interventions PLANIFIEE (7 prochains jours)
INSERT INTO intervention (type, date_planifiee, date_realisation, duree_min, cout, statut, description, equipement_id, technicien_id)
VALUES ('PREVENTIVE', SYSDATE + 2, NULL, NULL, 0, 'PLANIFIEE', 'Nettoyage filtres air', 1, 2);
INSERT INTO intervention (type, date_planifiee, date_realisation, duree_min, cout, statut, description, equipement_id, technicien_id)
VALUES ('PREVENTIVE', SYSDATE + 5, NULL, NULL, 0, 'PLANIFIEE', 'Contrôle niveau fluide hydraulique', 3, 3);

COMMIT;