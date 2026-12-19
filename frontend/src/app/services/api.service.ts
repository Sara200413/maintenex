import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Affectation, Competence, EcartCompetence, NiveauCompetence, Consommation, Equipement, EquipementStat, Intervention, InterventionPayload, Page, Piece, PiecePayload, PlanPayload, PlanPreventif, Technicien } from '../models/maintenex.models';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);
  private baseUrl = 'http://localhost:8080/api';

  // Equipements
  getEquipements(statut?: string, search?: string): Observable<Equipement[]> {
    let params = new HttpParams();
    if (statut) params = params.set('statut', statut);
    if (search) params = params.set('search', search);
    return this.http.get<Equipement[]>(`${this.baseUrl}/equipements`, { params });
  }
  getEquipement(id: number): Observable<Equipement> {
    return this.http.get<Equipement>(`${this.baseUrl}/equipements/${id}`);
  }
  createEquipement(data: Partial<Equipement>): Observable<Equipement> {
    return this.http.post<Equipement>(`${this.baseUrl}/equipements`, data);
  }
  updateEquipement(id: number, data: Partial<Equipement>): Observable<Equipement> {
    return this.http.put<Equipement>(`${this.baseUrl}/equipements/${id}`, data);
  }
  deleteEquipement(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/equipements/${id}`);
  }

  // Techniciens
  getTechniciens(): Observable<Technicien[]> {
    return this.http.get<Technicien[]>(`${this.baseUrl}/techniciens`);
  }
  createTechnicien(data: Partial<Technicien>): Observable<Technicien> {
    return this.http.post<Technicien>(`${this.baseUrl}/techniciens`, data);
  }
  /** NOUVEAU (EF-10) : PUT /api/techniciens/{id} */
  updateTechnicien(id: number, data: Partial<Technicien>): Observable<Technicien> {
    return this.http.put<Technicien>(`${this.baseUrl}/techniciens/${id}`, data);
  }
  deleteTechnicien(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/techniciens/${id}`);
  }

  // Interventions
  /** `sort` suit le format Spring : "champ,asc" ou "champ,desc" (ex: "datePlanifiee,desc"). */
  getInterventions(filters?: {
    equipementId?: number; type?: string; statut?: string; page?: number; size?: number; sort?: string;
  }): Observable<Page<Intervention> | Intervention[]> {
    let params = new HttpParams();
    if (filters?.equipementId) params = params.set('equipementId', filters.equipementId);
    if (filters?.type) params = params.set('type', filters.type);
    if (filters?.statut) params = params.set('statut', filters.statut);
    if (filters?.page !== undefined) params = params.set('page', filters.page);
    if (filters?.size !== undefined) params = params.set('size', filters.size);
    if (filters?.sort) params = params.set('sort', filters.sort);
    return this.http.get<Page<Intervention> | Intervention[]>(`${this.baseUrl}/interventions`, { params });
  }
  getInterventionsAVenir(): Observable<Intervention[]> {
    return this.http.get<Intervention[]>(`${this.baseUrl}/interventions/a-venir`);
  }
  planifierIntervention(data: InterventionPayload): Observable<Intervention> {
    return this.http.post<Intervention>(`${this.baseUrl}/interventions`, data);
  }
  /** NOUVEAU (EF-21) : PUT /api/interventions/{id} (intervention non terminée uniquement). */
  updateIntervention(id: number, data: InterventionPayload): Observable<Intervention> {
    return this.http.put<Intervention>(`${this.baseUrl}/interventions/${id}`, data);
  }
  demarrerIntervention(id: number): Observable<Intervention> {
    return this.http.post<Intervention>(`${this.baseUrl}/interventions/${id}/demarrer`, {});
  }
  terminerIntervention(id: number, data: { dateRealisation: string; dureeMin: number; cout: number }): Observable<Intervention> {
    return this.http.post<Intervention>(`${this.baseUrl}/interventions/${id}/terminer`, data);
  }

  // Stats
  getStatsEquipements(): Observable<EquipementStat[]> {
    return this.http.get<EquipementStat[]>(`${this.baseUrl}/stats/equipements`);
  }
  getMttr(): Observable<{ mttrGlobalMinutes: number; parEquipement: EquipementStat[] }> {
    return this.http.get<{ mttrGlobalMinutes: number; parEquipement: EquipementStat[] }>(`${this.baseUrl}/stats/mttr`);
  }

  // Pièces de rechange (lot 1)
  getPieces(): Observable<Piece[]> { return this.http.get<Piece[]>(`${this.baseUrl}/pieces`); }
  createPiece(d: PiecePayload): Observable<Piece> { return this.http.post<Piece>(`${this.baseUrl}/pieces`, d); }
  updatePiece(id: number, d: PiecePayload): Observable<Piece> { return this.http.put<Piece>(`${this.baseUrl}/pieces/${id}`, d); }
  deletePiece(id: number): Observable<void> { return this.http.delete<void>(`${this.baseUrl}/pieces/${id}`); }
  getConsommation(interventionId: number): Observable<Consommation> {
    return this.http.get<Consommation>(`${this.baseUrl}/interventions/${interventionId}/pieces`);
  }
  consommerPiece(interventionId: number, pieceId: number, quantite: number): Observable<Consommation> {
    return this.http.post<Consommation>(`${this.baseUrl}/interventions/${interventionId}/pieces`, { pieceId, quantite });
  }
  annulerConsommation(interventionId: number, ligneId: number): Observable<Consommation> {
    return this.http.delete<Consommation>(`${this.baseUrl}/interventions/${interventionId}/pieces/${ligneId}`);
  }

  // Maintenance préventive récurrente (lot 1)
  getPlans(): Observable<PlanPreventif[]> { return this.http.get<PlanPreventif[]>(`${this.baseUrl}/plans`); }
  createPlan(d: PlanPayload): Observable<PlanPreventif> { return this.http.post<PlanPreventif>(`${this.baseUrl}/plans`, d); }
  updatePlan(id: number, d: PlanPayload): Observable<PlanPreventif> { return this.http.put<PlanPreventif>(`${this.baseUrl}/plans/${id}`, d); }
  deletePlan(id: number): Observable<void> { return this.http.delete<void>(`${this.baseUrl}/plans/${id}`); }
  genererPlans(): Observable<{ interventionsCreees: number }> {
    return this.http.post<{ interventionsCreees: number }>(`${this.baseUrl}/plans/generer`, {});
  }

  // Couche IA : affectation intelligente
  getCompetences(): Observable<Competence[]> { return this.http.get<Competence[]>(`${this.baseUrl}/ia/competences`); }
  getNiveaux(technicienId: number): Observable<NiveauCompetence[]> {
    return this.http.get<NiveauCompetence[]>(`${this.baseUrl}/ia/techniciens/${technicienId}/competences`);
  }
  setNiveaux(technicienId: number, niveaux: { competenceId: number; niveau: number }[]): Observable<NiveauCompetence[]> {
    return this.http.put<NiveauCompetence[]>(`${this.baseUrl}/ia/techniciens/${technicienId}/competences`, { niveaux });
  }
  recommander(description: string): Observable<Affectation> {
    return this.http.post<Affectation>(`${this.baseUrl}/ia/affectation`, { description });
  }
  getEcarts(): Observable<EcartCompetence[]> { return this.http.get<EcartCompetence[]>(`${this.baseUrl}/ia/ecarts`); }
}
