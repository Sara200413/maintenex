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
    <div class="page-header">
      <h2>Tableau de bord</h2>
      <p class="page-sub">Vue synthétique de la fiabilité du parc et des alertes</p>
    </div>

    @if (loading()) {
      <div class="card">Chargement des indicateurs...</div>
    } @else if (error()) {
      <div class="alert-error">{{ error() }}</div>
    } @else {
      <!-- KPIs -->
      <div class="kpi-grid">
        <div class="card kpi">
          <div class="kpi-label">Total équipements</div>
          <div class="kpi-value">{{ equipements().length }}</div>
        </div>
        <div class="card kpi" [class.kpi--danger]="horsServiceCount() > 0">
          <div class="kpi-label">En panne / maintenance</div>
          <div class="kpi-value">{{ horsServiceCount() }}</div>
        </div>
        <div class="card kpi">
          <div class="kpi-label">MTTR global</div>
          <div class="kpi-value">{{ mttrGlobal() }}<span class="kpi-unit">min</span></div>
        </div>
        <div class="card kpi">
          <div class="kpi-label">Coût total maintenance</div>
          <div class="kpi-value">{{ coutGlobal() | number:'1.2-2' }}<span class="kpi-unit">MAD</span></div>
        </div>
      </div>

      <!-- Graphiques -->
      <div class="grid-2">
        <div class="card">
          <div class="card-header"><h3>Répartition des équipements par statut</h3></div>
          <div class="chart-box"><canvas #statusChart></canvas></div>
        </div>
        <div class="card">
          <div class="card-header"><h3>Nombre de pannes par équipement</h3></div>
          <div class="chart-box"><canvas #pannesChart></canvas></div>
        </div>
      </div>

      <!-- Alertes retards -->
      <div class="card card--flush">
        <div class="card-header">
          <h3>Interventions en retard <span class="count">{{ retards().length }}</span></h3>
        </div>
        @if (retards().length === 0) {
          <p class="empty ok-text">Aucune intervention en retard. Tout est à jour.</p>
        } @else {
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Équipement</th>
                  <th>Type</th>
                  <th>Date planifiée</th>
                  <th>Technicien</th>
                  <th>Description</th>
                </tr>
              </thead>
              <tbody>
                @for (item of retards(); track item.id) {
                  <tr class="row-late">
                    <td><span class="code">{{ item.equipementCode }}</span> <span class="muted">{{ item.equipementNom }}</span></td>
                    <td><span class="badge badge-red">{{ lbl(item.type) }}</span></td>
                    <td class="late-date">{{ item.datePlanifiee }}</td>
                    <td>{{ item.technicienNom }}</td>
                    <td class="muted">{{ item.description }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </div>

      <!-- Coûts & MTTR par équipement -->
      <div class="card card--flush">
        <div class="card-header"><h3>Fiabilité et coûts par équipement</h3></div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Code</th>
                <th>Nom</th>
                <th class="num">Pannes</th>
                <th class="num">MTTR (min)</th>
                <th class="num">Coût total (MAD)</th>
              </tr>
            </thead>
            <tbody>
              @for (s of stats(); track s.equipementId) {
                <tr>
                  <td><span class="code">{{ s.code }}</span></td>
                  <td>{{ s.nom }}</td>
                  <td class="num">{{ s.nbPannes }}</td>
                  <td class="num">{{ s.mttrMinutes }}</td>
                  <td class="num">{{ s.coutTotal | number:'1.2-2' }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    }
  `
})
export class DashboardComponent implements OnInit {
  lbl(s?: string | null): string { return (s ?? '').replace(/_/g, ' '); }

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

    const font = "'IBM Plex Sans', 'Segoe UI', sans-serif";
    Chart.defaults.font.family = font;
    Chart.defaults.color = '#475467';

    if (this.statusChartRef) {
      new Chart(this.statusChartRef.nativeElement, {
        type: 'doughnut',
        data: {
          labels: ['En service', 'En panne', 'En maintenance'],
          datasets: [{ data: [enService, enPanne, enMaint], backgroundColor: ['#15803d', '#b91c1c', '#b45309'], borderColor: '#ffffff', borderWidth: 3 }]
        },
        options: {
          maintainAspectRatio: false,
          cutout: '68%',
          plugins: { legend: { position: 'bottom', labels: { usePointStyle: true, boxWidth: 8, padding: 16 } } }
        }
      });
    }

    const st = this.stats();
    if (this.pannesChartRef) {
      new Chart(this.pannesChartRef.nativeElement, {
        type: 'bar',
        data: {
          labels: st.map(s => s.code),
          datasets: [{ label: 'Nombre de pannes', data: st.map(s => s.nbPannes), backgroundColor: '#0e7490', borderRadius: 4, maxBarThickness: 36 }]
        },
        options: {
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: {
            x: { grid: { display: false } },
            y: { beginAtZero: true, ticks: { stepSize: 1 }, grid: { color: '#eef0f3' }, border: { display: false } }
          }
        }
      });
    }
  }
}
