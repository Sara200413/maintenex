# Maintenex — GMAO industrielle

Application web de gestion de la maintenance assistée par ordinateur : parc d'équipements, interventions, techniciens, maintenance préventive récurrente et stock de pièces. Projet du module Spring Boot et Angular — ENSA Fès, Génie logiciel et IA.

**Stack** : Oracle 21c XE · Spring Boot 4.1.3 (Java) · Spring Security 7 + JWT · Angular 21

## Fonctionnalités

- Authentification JWT avec 3 rôles : `ADMIN`, `RESPONSABLE`, `TECHNICIEN`
- Parc d'équipements, techniciens, ordres de travail (cycle PLANIFIEE → EN_COURS → TERMINEE)
- Maintenance préventive récurrente : génération automatique (nuit à 02:00 + bouton manuel)
- Stock de pièces, seuil d'alerte, consommation par intervention
- Tableaux de bord et menus propres à chaque rôle, interface industrielle sombre
- 19 règles de gestion formalisées en OCL (`docs/ocl.md`), 29 tests automatisés

## Prérequis

- JDK 21 ou plus
- Node.js 20+ et npm
- Oracle Database 21c XE (base pluggable `XEPDB1`) et SQL Developer
- Git

## 1. Base de données

Dans SQL Developer, connexion `Maintenex_Local` (utilisateur applicatif sur XEPDB1), exécuter dans l'ordre les scripts de `docs/sql/` :

1. `00_drop.sql` (optionnel, repart de zéro)
2. `01` à `03` : schéma initial et données de démonstration
3. `04_auth.sql` : comptes et rôles
4. `05_preventif_stock.sql` : plans préventifs, pièces, consommations (4 pièces de démo)

Hibernate fonctionne en `ddl-auto=validate` : il ne crée aucune table.

## 2. Variables d'environnement

| Variable | Rôle | Remarque |
| --- | --- | --- |
| `DB_PASSWORD` | Mot de passe Oracle | défaut local : `maintenex123` |
| `JWT_SECRET` | Clé de signature JWT | **32 caractères minimum** |
| `ADMIN_PASSWORD` | Mot de passe du premier admin | utilisé seulement si la table `APP_USER` est vide |

Windows (CMD) :

```cmd
set DB_PASSWORD=maintenex123
set JWT_SECRET=une-cle-secrete-d-au-moins-32-caracteres
set ADMIN_PASSWORD=ChangeMoi123
```

## 3. Lancer le backend

```cmd
cd backend
mvnw spring-boot:run
```

API sur http://localhost:8080.

## 4. Lancer le frontend

```cmd
cd frontend
npm install
npm start
```

Interface sur http://localhost:4200.

## 5. Tests

```cmd
cd backend
mvnw test
```

Résultat attendu : 29 tests, `BUILD SUCCESS`. Les variables `DB_PASSWORD` et `JWT_SECRET` doivent être définies dans le même terminal (sinon `ORA-01017` ou erreur de clé JWT).

## Comptes et rôles

Le compte ADMIN est créé au premier démarrage avec `ADMIN_PASSWORD`. L'administrateur crée ensuite les comptes RESPONSABLE et TECHNICIEN (un compte TECHNICIEN est lié à une fiche technicien unique).

| Rôle | Accès |
| --- | --- |
| ADMIN | comptes, parc, équipe, préventif, pièces, journal, tableau de bord |
| RESPONSABLE | tableau de bord, ordres de travail, planning, préventif, pièces, parc, équipe |
| TECHNICIEN | atelier, planning (le sien), machines, profil, consommation de pièces sur ses interventions |

## Structure du dépôt

```
maintenex/
  backend/    Spring Boot (com.maintenex.backend)
    controller, service, repository, model, exception
    security/   SecurityConfig, filtre JWT, InterventionAccess
    user/       comptes, profil
    stock/      pièces et consommations
    preventif/  plans et génération
  frontend/   Angular 21 (pages, services, guards, design system)
  docs/       ocl.md, uml/ (PlantUML), sql/ (scripts 00 à 05)
```

## Documentation

- Règles de gestion OCL : `docs/ocl.md`
- UML (cas d'utilisation, classes, séquence d'authentification) : `docs/uml/`

## Perspectives

MTBF et disponibilité, notifications, journal d'audit, export PDF, QR code et atelier mobile, fiche numérique de la machine, Docker Compose et GitHub Actions, Swagger par rôle.

## Auteure

Sara — ENSA Fès, Génie logiciel et IA.
