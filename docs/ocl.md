# Spécification Formelle des Règles Métier en OCL (Maintenex )

Ce document formalise les 19 règles de gestion critiques du système de GMAO à l'aide du langage **OCL (Object Constraint Language)**. Ces contraintes d'intégrité définissent les règles appliquées dans la base de données Oracle 21c (contraintes CHECK et déclencheurs), la couche de domaine Java/Spring Boot (services et annotations de validation), ainsi que les formulaires de l'interface Angular.

---

## Synthèse des Contraintes et Règles de Gestion

| Réf. | Règle Métier | Invariant OCL | Cible UML | Traduction Oracle |
| :--- | :--- | :--- | :--- | :--- |
| **RG-01** | Unicité du code d'équipement | `codeUnique` | `Equipement` | `UNIQUE(code)` |
| **RG-02** | Coût d'intervention non négatif | `coutPositif` | `Intervention` | `CHECK (cout >= 0)` |
| **RG-03** | Chronologie des dates | `dateCoherente` | `Intervention` | `CHECK (date_realisation >= date_planifiee)` |
| **RG-04** | Complétude d'une intervention terminée | `termineeComplete` | `Intervention` | `CHECK (date et duree obligatoires)` |
| **RG-05** | Couverture de panne obligatoire | `enPanneOuverte` | `Equipement` | Logique applicative Service |
| **RG-06** | Plafond de 3 interventions en cours | `chargeMax` | `Technicien` | Service (HTTP 409) |
| **RG-07** | Calcul dérivé du nombre de pannes | `nbPannes` | `Equipement` | Agrégation SQL `COUNT(*)` |
| **RG-08** | Verrouillage de clôture | `terminer()` | `Intervention` | Précondition Service (HTTP 409) |
| **RG-09** | État de l'équipement piloté par ses interventions | `demarrer()` / `terminer()` | `Equipement` | Logique applicative Service |
| **RG-10** | Suppression d'un équipement avec historique interdite | `suppressionEquipement` | `Equipement` | FK `ON DELETE RESTRICT` + Service (HTTP 409) |
| **RG-11** | Cycle de vie strict d'une intervention | `demarrer()` | `Intervention` | Précondition Service (HTTP 409) |
| **RG-12** | Suppression d'un technicien avec interventions interdite | `suppressionTechnicien` | `Technicien` | FK + Service (HTTP 409) |
| **RG-13** | Compte TECHNICIEN lié à une fiche unique | `ficheUnique` | `Utilisateur` | `TECHNICIEN_ID` + contrôle Service (HTTP 409) |
| **RG-14** | Périmètre d'un technicien limité à ses interventions | `perimetreTechnicien` | `Utilisateur` | Filtre Service + `SecurityFilterChain` (HTTP 403) |
| **RG-15** | Plan préventif valide | `planValide` | `PlanPreventif` | `CHECK (periodicite_jours >= 1)` + Service (HTTP 409) |
| **RG-16** | Génération d'une intervention par échéance, sans doublon | `generer()` | `PlanPreventif` | Tâche planifiée `@Scheduled` + bouton manuel |
| **RG-17** | Stock jamais négatif, référence de pièce unique | `stockPositif`, `referenceUnique` | `Piece` | `CHECK (stock >= 0)`, `UNIQUE(reference)` |
| **RG-18** | Consommation de pièces sur intervention EN_COURS avec stock suffisant | `consommer()` | `Piece` | Service transactionnel (HTTP 409) |
| **RG-19** | Coût réel des pièces figé, pièce consommée non supprimable | `coutPieces` | `InterventionPiece` | `prix_unitaire` copié + FK (HTTP 409) |

---

## 1. Règle RG-01 : Unicité du Code Équipement

* **Description métier :** Deux équipements du parc industriel ne peuvent jamais porter le même code d'identification technique.
* **Spécification OCL :**
```ocl
context Equipement inv codeUnique:
    Equipement.allInstances()->isUnique(code)
```
* **Mise en œuvre technique :**
    * **Oracle :** Contrainte d'intégrité `CONSTRAINT uq_equipement_code UNIQUE (code)`.
    * **Spring Boot :** Vérification dans `EquipementService.creer()` et renvoi d'une exception `DuplicateResourceException` (`HTTP 409 Conflict`).
    * **Angular :** Contrôle asynchrone lors de la saisie dans le formulaire d'ajout.

---

## 2. Règle RG-02 : Positivité du Coût d'Intervention

* **Description métier :** Le coût financier engagé pour une intervention doit être supérieur ou égal à zéro ($cout \ge 0$).
* **Spécification OCL :**
```ocl
context Intervention inv coutPositif:
    self.cout >= 0
```
* **Mise en œuvre technique :**
    * **Oracle :** Contrainte de table `CONSTRAINT chk_intervention_cout CHECK (cout >= 0)`.
    * **Spring Boot :** Annotation Bean Validation `@PositiveOrZero(message = "Le coût doit être positif ou nul")`.
    * **Angular :** Validateur de contrôle `Validators.min(0)`.

---

## 3. Règle RG-03 : Cohérence Chronologique des Dates

* **Description métier :** Lorsqu'une date de réalisation effective est renseignée, elle ne peut pas être antérieure à la date de planification initiale.
* **Spécification OCL :**
```ocl
context Intervention inv dateCoherente:
    self.dateRealisation->notEmpty() implies self.dateRealisation >= self.datePlanifiee
```
* **Mise en œuvre technique :**
    * **Oracle :** Contrainte `CONSTRAINT chk_intervention_dates CHECK (date_realisation IS NULL OR date_realisation >= date_planifiee)`.
    * **Spring Boot :** Vérification croisée dans le service lors du traitement de la clôture.
    * **Angular :** Validateur personnalisé au niveau du `FormGroup`.

---

## 4. Règle RG-04 : Complétude d'une Intervention Clôturée

* **Description métier :** Une intervention ayant le statut `TERMINEE` exige obligatoirement la saisie d'une date de réalisation effective et d'une durée strictement positive ($dureeMin > 0$).
* **Spécification OCL :**
```ocl
context Intervention inv termineeComplete:
    self.statut = StatutIntervention::TERMINEE implies (self.dateRealisation->notEmpty() and self.dureeMin > 0)
```
* **Mise en œuvre technique :**
    * **Oracle :** Contrainte `CONSTRAINT chk_intervention_cloture CHECK (statut != 'TERMINEE' OR (date_realisation IS NOT NULL AND duree_min > 0))`.
    * **Spring Boot :** Contrôle dans la méthode métier `Intervention.terminer(date, duree, cout)`.
    * **Angular :** Champs requis avec indicateur d'erreur dans le modal de clôture.

---

## 5. Règle RG-05 : Prise en Charge d'un Équipement en Panne

* **Description métier :** Tout équipement dont le statut est `EN_PANNE` doit être couvert par au moins une intervention non encore terminée (statut différent de `TERMINEE`).
* **Spécification OCL :**
```ocl
context Equipement inv enPanneOuverte:
    self.statut = StatutEquipement::EN_PANNE implies self.interventions->exists(i | i.statut <> StatutIntervention::TERMINEE)
```
* **Mise en œuvre technique :**
    * **Spring Boot :** Lors du basculement d'un équipement en statut `EN_PANNE`, le service déclenche automatiquement la création d'une intervention corrective ou valide l'existence d'une intervention ouverte.

---

## 6. Règle RG-06 : Seuil Maximal de Charge par Technicien

* **Description métier :** Un technicien de maintenance ne peut avoir plus de 3 interventions simultanées au statut `EN_COURS`.
* **Spécification OCL :**
```ocl
context Technicien inv chargeMax:
    self.interventions->select(i | i.statut = StatutIntervention::EN_COURS)->size() <= 3
```
* **Mise en œuvre technique :**
    * **Spring Boot :** Lors de l'appel à `demarrer(interventionId)`, le service calcule le volume de tâches en cours du technicien et rejette l'opération avec un code `HTTP 409 Conflict` si le seuil de 3 est déjà atteint.
    * **Angular :** Désactivation de l'action de démarrage et affichage d'une pastille d'alerte lorsque le technicien est surchargé.

---

## 7. Règle RG-07 : Calcul Dérivé du Nombre de Pannes

* **Description métier :** L'attribut dérivé `nbPannes` d'un équipement est égal au comptage exact de ses interventions rattachées dont la typologie est `CORRECTIVE`.
* **Spécification OCL :**
```ocl
context Equipement::nbPannes : Integer
derive:
    self.interventions->select(i | i.type = TypeIntervention::CORRECTIVE)->size()
```
* **Mise en œuvre technique :**
    * **Oracle :** Requête SQL analytique :
      ```sql
      SELECT equipement_id, COUNT(*) AS nb_pannes
      FROM intervention
      WHERE type = 'CORRECTIVE'
      GROUP BY equipement_id;
      ```
    * **Spring Boot :** Calcul dynamique ou projection JPA exposée dans `EquipementResponseDTO`.

---

## 8. Règle RG-08 : Précondition et Postcondition de Clôture

* **Description métier :** La méthode `terminer(...)` ne peut s'exécuter que sur une intervention non encore clôturée, et garantit que le statut final passe à `TERMINEE`.
* **Spécification OCL :**
```ocl
context Intervention::terminer(d : LocalDate, duree : Integer, cout : Real)
pre interventionNonTerminee:
    self.statut <> StatutIntervention::TERMINEE
post interventionCloturee:
    self.statut = StatutIntervention::TERMINEE
```
* **Mise en œuvre technique :**
    * **Spring Boot :** Test initial dans `InterventionService.terminer(...)` avec levée d'une `BusinessRuleException` (`HTTP 409 Conflict`) si l'intervention n'est pas `EN_COURS` (précondition renforcée par RG-11).
    * **Angular :** Désactivation visuelle immédiate du bouton d'action dès que le statut passe à `TERMINEE`.

---

## 9. Règle RG-09 : État de l'Équipement Piloté par ses Interventions

* **Description métier :** Démarrer une intervention corrective place l'équipement en maintenance ; clôturer la dernière intervention ouverte le remet en service.
* **Spécification OCL :**
```ocl
context Intervention::demarrer()
post equipementEnMaintenance:
    self.type = TypeIntervention::CORRECTIVE implies
        self.equipement.statut = StatutEquipement::EN_MAINTENANCE

context Intervention::terminer(d : LocalDate, duree : Integer, cout : Real)
post equipementRemisEnService:
    self.equipement.interventions->forAll(i | i.statut = StatutIntervention::TERMINEE) implies
        self.equipement.statut = StatutEquipement::EN_SERVICE
```
* **Mise en œuvre technique :**
    * **Spring Boot :** `InterventionService.demarrer()` et `terminer()` (test `existsByEquipementIdAndStatutNot`). Une corrective planifiée sur un équipement `EN_SERVICE` le passe `EN_PANNE`.
    * **Angular :** pastille de statut et animation de la machine (`app-machine-art`) mises à jour après chaque action.

---

## 10. Règle RG-10 : Suppression d'un Équipement avec Historique

* **Spécification OCL :**
```ocl
context Equipement::supprimer()
pre aucunHistorique:
    self.interventions->isEmpty()
```
* **Mise en œuvre technique :** `EquipementService.delete()` renvoie `HTTP 409` ; côté Angular le bouton de suppression n'est proposé qu'aux rôles `ADMIN` et `RESPONSABLE`.

---

## 11. Règle RG-11 : Cycle de Vie Strict d'une Intervention

* **Description métier :** `PLANIFIEE → EN_COURS → TERMINEE`, sans saut ni retour en arrière.
* **Spécification OCL :**
```ocl
context Intervention::demarrer()
pre estPlanifiee:  self.statut = StatutIntervention::PLANIFIEE
post estEnCours:   self.statut = StatutIntervention::EN_COURS

context Intervention::terminer(d : LocalDate, duree : Integer, cout : Real)
pre estEnCours:    self.statut = StatutIntervention::EN_COURS
```
* **Mise en œuvre technique :** gardes dans `InterventionService` (tests `testRG11_*`) ; l'atelier technicien ne présente que l'action autorisée par le statut courant.

---

## 12. Règle RG-12 : Suppression d'un Technicien

* **Spécification OCL :**
```ocl
context Technicien::supprimer()
pre aucuneIntervention:
    self.interventions->isEmpty()
```
* **Mise en œuvre technique :** `TechnicienService.delete()` renvoie `HTTP 409` si des interventions sont rattachées.

---

## 13. Règle RG-13 : Compte TECHNICIEN lié à une Fiche Unique

* **Description métier :** Chaque compte de rôle `TECHNICIEN` correspond à exactement une fiche technicien, et une fiche ne peut pas être partagée par deux comptes. Les rôles `ADMIN` et `RESPONSABLE` n'ont pas de fiche.
* **Spécification OCL :**
```ocl
context Utilisateur inv ficheObligatoire:
    self.role = Role::TECHNICIEN implies self.technicien->notEmpty()

context Utilisateur inv fichePourTechnicienSeulement:
    self.role <> Role::TECHNICIEN implies self.technicien->isEmpty()

context Utilisateur inv ficheUnique:
    Utilisateur.allInstances()->select(u | u.technicien->notEmpty())
        ->isUnique(technicien)
```
* **Mise en œuvre technique :**
    * **Oracle :** colonne `TECHNICIEN_ID` (FK vers `TECHNICIEN`, `ON DELETE SET NULL`).
    * **Spring Boot :** `UserService.checkTechnicien(...)` à la création et à la modification (`HTTP 409`) ; tests `testRG13_*`.
    * **Angular :** le formulaire d'administration affiche la liste des fiches libres dès que le rôle `TECHNICIEN` est choisi.

---

## 14. Règle RG-14 : Périmètre du Technicien

* **Description métier :** Un technicien ne consulte et n'agit que sur les interventions qui lui sont affectées ; il n'accède ni à la liste du personnel ni aux indicateurs de gestion. Seuls `ADMIN` et `RESPONSABLE` créent ou replanifient une intervention ; seul `ADMIN` gère les comptes.
* **Spécification OCL :**
```ocl
context Utilisateur::interventionsVisibles() : Set(Intervention)
post perimetre:
    if self.role = Role::TECHNICIEN
    then result = self.technicien.interventions
    else result = Intervention.allInstances()
    endif

context Utilisateur::demarrer(i : Intervention)
pre estSonIntervention:
    self.role = Role::TECHNICIEN implies i.technicien = self.technicien

context Utilisateur::gererComptes()
pre estAdmin:
    self.role = Role::ADMIN
```
* **Mise en œuvre technique :**
    * **Spring Boot :** `InterventionAccess.scope()` (filtre des listes) et `check()` (accès unitaire, `HTTP 403`) ; `SecurityConfig` (`GET /api/techniciens/**` et `/api/stats/**` réservés à `ADMIN`/`RESPONSABLE`, `/api/users/**` à `ADMIN`) ; tests `testRG14_*`.
    * **Angular :** `roleGuard` sur chaque route, menu latéral propre à chaque rôle, atelier technicien alimenté uniquement par ses interventions.


---

## 15. Règle RG-15 : Plan Préventif Valide

* **Description métier :** Un plan préventif répète une tâche tous les *n* jours sur une machine, avec un technicien responsable. La périodicité est d'au moins un jour et la première échéance n'est pas dans le passé.
* **Spécification OCL :**
```ocl
context PlanPreventif inv periodiciteValide:
    self.periodiciteJours >= 1

context PlanPreventif inv echeanceNonPassee:
    self.prochaineDate >= Date::today()
```
* **Mise en œuvre technique :** `CHECK (periodicite_jours >= 1)` côté Oracle ; `PreventifService.verifierPlan()` (HTTP 409) ; champ `min` du formulaire Angular.

---

## 16. Règle RG-16 : Génération des Interventions Préventives

* **Description métier :** Chaque échéance comprise entre aujourd'hui et sept jours donne exactement une intervention `PREVENTIVE` au statut `PLANIFIEE`. La prochaine échéance avance de la périodicité, ce qui évite tout doublon. Les échéances déjà passées ne créent pas d'intervention en retard.
* **Spécification OCL :**
```ocl
context PlanPreventif::generer(aujourdhui : Date)
pre planActif:
    self.actif = true and self.prochaineDate <= aujourdhui + 7
post echeanceAvancee:
    self.prochaineDate > aujourdhui + 7
post nombreCree:
    result = self.prochaineDate@pre.echeancesJusqua(aujourdhui + 7, self.periodiciteJours)->size()
```
* **Mise en œuvre technique :** `PreventifService.generer()` appelée chaque nuit à 02h00 (`@Scheduled`) et par le bouton « Générer maintenant » ; calcul pur et testable dans `datesAGenerer()`.

---

## 17. Règle RG-17 : Intégrité du Stock

* **Spécification OCL :**
```ocl
context Piece inv stockPositif:
    self.stock >= 0

context Piece inv referenceUnique:
    Piece.allInstances()->isUnique(reference)

context Piece::enAlerte : Boolean
derive:
    self.stock <= self.seuilAlerte
```
* **Mise en œuvre technique :** `CHECK (stock >= 0)` et `UNIQUE (reference)` côté Oracle ; l'attribut dérivé `enAlerte` alimente le badge « Stock bas » et le tableau de bord.

---

## 18. Règle RG-18 : Consommation de Pièces

* **Description métier :** On ne consomme une pièce que sur une intervention en cours, dans la limite du stock disponible. Le stock diminue de la quantité consommée ; l'annulation d'une ligne restitue le stock.
* **Spécification OCL :**
```ocl
context Intervention::consommer(p : Piece, q : Integer)
pre enCours:        self.statut = StatutIntervention::EN_COURS
pre quantitePositive: q > 0
pre stockSuffisant: p.stock >= q
post stockDecremente: p.stock = p.stock@pre - q
```
* **Mise en œuvre technique :** `StockService.consommer()` (transaction unique, HTTP 409) ; un technicien ne consomme que sur ses propres interventions (RG-14) ; tests `testRG18_*`.

---

## 19. Règle RG-19 : Coût Réel et Traçabilité

* **Description métier :** Le prix de chaque pièce est copié sur la ligne de consommation, le coût réel d'une intervention ne change donc pas si le catalogue évolue. Une pièce déjà consommée ne peut plus être supprimée.
* **Spécification OCL :**
```ocl
context Intervention::coutPieces : Real
derive:
    self.lignes->collect(l | l.prixUnitaire * l.quantite)->sum()

context Piece::supprimer()
pre jamaisConsommee:
    InterventionPiece.allInstances()->forAll(l | l.piece <> self)
```
* **Mise en œuvre technique :** colonne `intervention_piece.prix_unitaire` ; `StockService.delete()` (HTTP 409).

---

### Couche IA : affectation intelligente

#### RG-20 : Compétences d'un technicien
* **Description métier :** Chaque compétence d'un technicien a un niveau de 1 (notions) à 3 (expert), et un technicien n'a qu'une ligne par compétence.
* **Spécification OCL :**
```ocl
context TechnicienCompetence
inv niveauValide:  self.niveau >= 1 and self.niveau <= 3
inv uneLigneParCompetence:
    TechnicienCompetence.allInstances()->select(c | c.technicien = self.technicien and c.competence = self.competence)->size() = 1
```
* **Mise en œuvre technique :** `CHECK (niveau BETWEEN 1 AND 3)` et `UNIQUE (technicien_id, competence_id)` en base ; `IaService.definirNiveaux()` (HTTP 409 en cas de doublon).

#### RG-21 : Recommandation d'un technicien
* **Description métier :** À partir d'une description libre de la panne, le système détecte les compétences requises (mots-clés), cherche les pannes déjà traitées les plus proches (TF-IDF et cosinus) et calcule pour chaque technicien un score de 0 à 100 : compétences 50 %, charge 20 %, expérience 30 %. Un technicien déjà à 3 interventions en cours est classé indisponible (RG-06).
* **Spécification OCL :**
```ocl
context AffectationScoring::score(t : Technicien) : Integer
post bornes: result >= 0 and result <= 100
post indisponible: t.interventions->select(i | i.statut = Statut::EN_COURS)->size() >= 3
                   implies not disponible(t)
```
* **Mise en œuvre technique :** `AffectationScoring.classer()` (logique pure, testée sans base), `POST /api/ia/affectation`.

#### RG-22 : Écarts de compétences
* **Description métier :** Le tableau de bord compare les compétences demandées par les interventions ouvertes au nombre de techniciens qualifiés (niveau 2 ou plus). Une compétence demandée sans technicien qualifié est signalée comme à renforcer.
* **Spécification OCL :**
```ocl
context Competence::qualifies() : Set(Technicien)
derive: TechnicienCompetence.allInstances()->select(c | c.competence = self and c.niveau >= 2)->collect(c | c.technicien)->asSet()
```
* **Mise en œuvre technique :** `AffectationScoring.ecarts()`, `GET /api/ia/ecarts`.

---

## Matrice des droits par rôle

| Fonction | ADMIN | RESPONSABLE | TECHNICIEN |
| :--- | :---: | :---: | :---: |
| Gérer comptes et rôles | ✔ | ✘ | ✘ |
| Parc machines (CRUD) | ✔ | ✔ | lecture |
| Fiches techniciens | ✔ | ✔ | sa fiche |
| Planifier / modifier une intervention | ✔ | ✔ | ✘ |
| Démarrer / clôturer une intervention | ✔ | ✔ | les siennes |
| Tableau de bord et indicateurs | ✔ | ✔ | ✘ |
| Planning (8 jours) | ✘ | ✔ | le sien |
| Plans préventifs | ✔ | ✔ | ✘ |
| Magasin de pièces (gérer) | ✔ | ✔ | ✘ |
| Consommer des pièces | ✔ | ✔ | sur ses interventions |
| Atelier (mes interventions) | ✘ | ✘ | ✔ |
| Affectation intelligente et compétences | ✔ | ✔ | ✘ |
