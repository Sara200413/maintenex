export type StatutEquipement = 'EN_SERVICE' | 'EN_PANNE' | 'EN_MAINTENANCE';
export type TypeIntervention = 'PREVENTIVE' | 'CORRECTIVE';
export type StatutIntervention = 'PLANIFIEE' | 'EN_COURS' | 'TERMINEE';

export interface Equipement {
  id: number;
  code: string;
  nom: string;
  type: string;
  localisation: string;
  dateMiseEnService: string;
  statut: StatutEquipement;
  nbPannes: number;
}

export interface Technicien {
  id: number;
  nom: string;
  specialite: string;
  email: string;
  chargeActuelle: number;
}

export interface Intervention {
  id: number;
  type: TypeIntervention;
  datePlanifiee: string;
  dateRealisation?: string;
  dureeMin?: number;
  cout: number;
  statut: StatutIntervention;
  description?: string;
  equipementId: number;
  equipementCode: string;
  equipementNom: string;
  technicienId: number;
  technicienNom: string;
  enRetard: boolean;
}

export interface EquipementStat {
  equipementId: number;
  code: string;
  nom: string;
  nbPannes: number;
  mttrMinutes: number;
  coutTotal: number;
}

/** Réponse paginée de Spring Data (page = numéro de page, qui commence à 0). */
export interface Page<T> {
  content: T[];
  totalElements?: number;
  totalPages?: number;
  number?: number;
  size?: number;
  /** Format "PagedModel" des versions récentes de Spring Data. */
  page?: { totalElements: number; totalPages: number; number: number; size: number };
}

/** Données envoyées pour planifier / modifier une intervention. */
export interface InterventionPayload {
  equipementId: number | null;
  technicienId: number | null;
  type: TypeIntervention;
  datePlanifiee: string;
  cout: number;
  description: string;
}


export interface Piece {
  id: number;
  reference: string;
  designation: string;
  stock: number;
  seuilAlerte: number;
  prixUnitaire: number;
  enAlerte: boolean;
}
export type PiecePayload = Omit<Piece, 'id' | 'enAlerte'>;

export interface LigneConsommation {
  id: number;
  pieceId: number;
  reference: string;
  designation: string;
  quantite: number;
  prixUnitaire: number;
  total: number;
}
export interface Consommation { lignes: LigneConsommation[]; coutPieces: number }

export interface PlanPreventif {
  id: number;
  equipementId: number;
  equipementCode: string;
  equipementNom: string;
  technicienId: number;
  technicienNom: string;
  description: string;
  periodiciteJours: number;
  prochaineDate: string;
  actif: boolean;
}
export interface PlanPayload {
  equipementId: number | null;
  technicienId: number | null;
  description: string;
  periodiciteJours: number;
  prochaineDate: string;
  actif: boolean;
}

// Couche IA : affectation intelligente et compétences
export interface Competence { id: number; nom: string; motsCles: string; }
export interface NiveauCompetence { competenceId: number; nom: string; niveau: number; }
export interface Recommandation {
  technicienId: number; nom: string; score: number; disponible: boolean;
  maitrisees: string[]; manquantes: string[]; experiencePct: number; enCours: number; explication: string;
}
export interface Affectation { competencesRequises: string[]; recommandations: Recommandation[]; }
export interface EcartCompetence { competence: string; demandes: number; qualifies: number; }
