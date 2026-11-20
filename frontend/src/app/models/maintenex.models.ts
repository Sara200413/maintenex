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
