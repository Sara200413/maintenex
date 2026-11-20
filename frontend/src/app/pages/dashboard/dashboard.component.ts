import { Component, OnInit, inject, signal, ViewChild, ElementRef, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ApiService } from '../../services/api.service';
import { Equipement, EquipementStat, Intervention } from '../../models/maintenex.models';
import { Chart, registerables } from 'chart.js';

Chart.register(...registerables);

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule],
  template: `
    <h2>Tableau de Bord Maintenance (GMAO)</h2>
    <p style="color:#64748b; margin-bottom:20px;">Vue synthétique de la fiabilité du parc et des alertes</p>

    @if (loading()) {
      <div class="card">Chargement des indicateurs...</div>
    } @else if (error()) {
      <div class="alert-error">{{ error() }}</div>
    } @else {
      <!-- KPIs -->
      <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap:16px; margin-bottom:20px;">
        <div class="card" style="border-left: 4px solid #2563eb;">
          <div style="font-size:13px; color:#64748b;">Total Équipements</div>
          <div style="font-size:28px; font-weight:bold; margin-top:4px;">{{ equipements().length }}</div>
        </div>
        <div class="card" style="border-left: 4px solid #dc2626;">
          <div style="font-size:13px; color:#64748b;">En Panne / Maintenance</div>
          <div style="font-size:28px; font-weight:bold; color:#dc2626; margin-top:4px;">{{ horsServiceCount() }}</div>
        </div>
        <div class="card" style="border-left: 4px solid #d97706;">
          <div style="font-size:13px; color:#64748b;">MTTR Global</div>
          <div style="font-size:28px; font-weight:bold; margin-top:4px;">{{ mttrGlobal() }} <span style="font-size:14px; font-weight:normal;">min</span></div>
        </div>
        <div class="card" style="border-left: 4px solid #16a34a;">
          <div style="font-size:13px; color:#64748b;">Coût Total Maintenance</div>
          <div style="font-size:28px; font-weight:bold; margin-top:4px;">{{ coutGlobal() | number:'1.2-2' }} <span style="font-size:14px; font-weight:normal;">MAD</span></div>
        </div>
      </div>

      <!-- Graphiques -->
      <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(350px, 1fr)); gap:20px; margin-bottom:20px;">
        <div class="card">
          <h3>Répartition des Équipements par Statut</h3>
          <div style="max-height: 260px; display:flex; justify-content:center; margin-top:12px;">
            <canvas #statusChart></canvas>
          </div>
        </div>
        <div class="card">
          <h3>Nombre de Pannes par Équipement</h3>
          <div style="max-height: 260px; margin-top:12px;">
            <canvas #pannesChart></canvas>
          </div>
        </div>
      </div>

      <!-- Alertes Retards -->
      <div class="card">
        <h3>⚠️ Alertes : Interventions en Retard ({{ retards().length }})</h3>
        @if (retards().length === 0) {
          <p style="color:#16a34a; margin-top:10px;">Aucune intervention en retard. Tout est à jour !</p>
        } @else {
          <table>
            <thead>
              <tr>
                <th>Équipement</th>
                <th>Type</th>
                <th>Date Planifiée</th>
                <th>Technicien</th>
                <th>Description</th>
              </tr>
            </thead>
            <tbody>
              @for (item of retards(); track item.id) {
                <tr>
                  <td><strong>{{ item.equipementCode }}</strong> - {{ item.equipementNom }}</td>
                  <td><span class="badge badge-red">{{ item.type }}</span></td>
                  <td style="color:#dc2626; font-weight:bold;">{{ item.datePlanifiee }}</td>
                  <td>{{ item.technicienNom }}</td>
                  <td>{{ item.description }}</td>
                </tr>
              }
            </tbody>
          </table>
        }
      </div>

      <!-- Tableau Coûts & MTTR par équipement -->
      <div class="card">
        <h3>Fiabilité et Coûts par Équipement</h3>
        <table>
          <thead>
            <tr>
              <th>Code</th>
              <th>Nom</th>
              <th>Pannes</th>
              <th>MTTR (min)</th>
              <th>Coût Total (MAD)</th>
            </tr>
          </thead>
          <tbody>
            @for (s of stats(); track s.equipementId) {
              <tr>
                <td><strong>{{ s.code }}</strong></td>
                <td>{{ s.nom }}</td>
                <td>{{ s.nbPannes }}</td>
                <td>{{ s.mttrMinutes }}</td>
                <td>{{ s.coutTotal | number:'1.2-2' }}</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    }
  `
})
export class DashboardComponent implements OnInit {
  private api = inject(ApiService);

  @ViewChild('statusChart') statusChartRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('pannesChart') pannesChartRef!: ElementRef<HTMLCanvasElement>;

  loading = signal(true);
  error = signal('');
  equipements = signal<Equipement[]>([]);
  stats = signal<EquipementStat[]>([]);
  mttrGlobal = signal(0);
  retards = signal<Intervention[]>([]);
  horsServiceCount = signal(0);
  coutGlobal = signal(0);

  ngOnInit() {
    this.api.getEquipements().subscribe({
      next: (eqs) => {
        this.equipements.set(eqs);
        this.horsServiceCount.set(eqs.filter(e => e.statut !== 'EN_SERVICE').length);
        this.api.getMttr().subscribe({
          next: (res) => {
            this.mttrGlobal.set(res.mttrGlobalMinutes);
            this.stats.set(res.parEquipement);
            const total = res.parEquipement.reduce((acc, s) => acc + s.coutTotal, 0);
            this.coutGlobal.set(total);

            this.api.getInterventionsAVenir().subscribe({
              next: (av) => {
                this.retards.set(av.filter(i => i.enRetard));
                this.loading.set(false);
                setTimeout(() => this.renderCharts(), 50);
              }
            });
          }
        });
      },
      error: () => {
        this.error.set('Impossible de contacter le serveur Spring Boot (port 8080).');
        this.loading.set(false);
      }
    });
  }

  renderCharts() {
    const eqs = this.equipements();
    const enService = eqs.filter(e => e.statut === 'EN_SERVICE').length;
    const enPanne = eqs.filter(e => e.statut === 'EN_PANNE').length;
    const enMaint = eqs.filter(e => e.statut === 'EN_MAINTENANCE').length;

    if (this.statusChartRef) {
      new Chart(this.statusChartRef.nativeElement, {
        type: 'doughnut',
        data: {
          labels: ['En Service', 'En Panne', 'En Maintenance'],
          datasets: [{ data: [enService, enPanne, enMaint], backgroundColor: ['#16a34a', '#dc2626', '#d97706'] }]
        }
      });
    }

    const st = this.stats();
    if (this.pannesChartRef) {
      new Chart(this.pannesChartRef.nativeElement, {
        type: 'bar',
        data: {
          labels: st.map(s => s.code),
          datasets: [{ label: 'Nombre de pannes', data: st.map(s => s.nbPannes), backgroundColor: '#2563eb' }]
        },
        options: { scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } } }
      });
    }
  }
}
