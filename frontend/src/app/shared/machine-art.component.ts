import { Component, computed, input } from '@angular/core';

/** Illustration SVG d'une machine, choisie d'après le type d'équipement. */
@Component({
  selector: 'app-machine-art',
  template: `
    <svg viewBox="0 0 240 120" role="img" [attr.aria-label]="type() || 'Machine'" [style.--s]="color()">
      <rect width="240" height="120" rx="10" fill="#0b1216"/>
      <path d="M0 100H240" stroke="#253540" stroke-width="2"/>
      @switch (kind()) {
        @case ('compresseur') {
          <rect x="40" y="52" width="120" height="40" rx="20" fill="#2c414d"/>
          <rect x="70" y="30" width="46" height="22" rx="4" fill="#3d5866"/>
          <circle cx="182" cy="66" r="24" fill="#1d2d36" stroke="#4d6b7a" stroke-width="4"/>
          <g class="rot" style="transform-origin:182px 66px"><path d="M182 48v36M164 66h36" stroke="#8ca2ae" stroke-width="5"/></g>
          <path d="M60 92v8M140 92v8M93 30V18h60v24" stroke="#4d6b7a" stroke-width="6" fill="none"/>
        }
        @case ('convoyeur') {
          <rect x="22" y="70" width="196" height="18" rx="9" fill="#2c414d"/>
          <path class="flow" d="M30 79H210" stroke="#8ca2ae" stroke-width="3" stroke-dasharray="8 8"/>
          <rect x="52" y="44" width="30" height="26" fill="#a9743d"/><rect x="108" y="44" width="30" height="26" fill="#c08a4b"/><rect x="164" y="44" width="30" height="26" fill="#a9743d"/>
          <path d="M45 88v12M195 88v12" stroke="#4d6b7a" stroke-width="7"/>
        }
        @case ('pompe') {
          <path d="M20 76H80M160 56h60" stroke="#3d5866" stroke-width="16"/>
          <circle cx="120" cy="64" r="34" fill="#2c414d" stroke="#4d6b7a" stroke-width="5"/>
          <g class="rot" style="transform-origin:120px 64px"><path d="M120 40q18 24 0 24t0 24M96 64q24-18 24 0t24 0" stroke="#8ca2ae" stroke-width="4" fill="none"/></g>
        }
        @case ('cnc') {
          <rect x="48" y="22" width="144" height="78" rx="8" fill="#2c414d"/>
          <rect x="62" y="34" width="80" height="48" fill="#0b1216"/>
          <path class="bob" d="M102 34v22l-6 8h12l-6-8" stroke="#ffc247" stroke-width="4" fill="none"/>
          <path d="M78 76h48" stroke="#8ca2ae" stroke-width="6"/>
          <rect x="154" y="38" width="26" height="16" fill="#12323a"/><circle cx="160" cy="68" r="4" fill="#ff8a1f"/><circle cx="174" cy="68" r="4" fill="#2dd4bf"/>
        }
        @default {
          <rect x="62" y="40" width="96" height="52" rx="10" fill="#2c414d"/>
          <path d="M76 40v52M90 40v52M104 40v52" stroke="#3d5866" stroke-width="5"/>
          <rect x="158" y="60" width="32" height="12" fill="#8ca2ae"/>
          <g class="rot" style="transform-origin:196px 66px"><circle cx="196" cy="66" r="16" fill="none" stroke="#4d6b7a" stroke-width="6" stroke-dasharray="7 5"/></g>
          <path d="M74 92v8M146 92v8" stroke="#4d6b7a" stroke-width="7"/>
        }
      }
      <circle class="led" cx="220" cy="18" r="6" fill="var(--s)"/>
    </svg>`,
  styles: `svg{width:100%;display:block}.rot{animation:spin 3s linear infinite}
    .flow{animation:f 1s linear infinite}.bob{animation:b 1.6s ease-in-out infinite}
    .led{filter:drop-shadow(0 0 6px var(--s));animation:l 1.6s ease-in-out infinite}
    @keyframes f{to{stroke-dashoffset:-16}}@keyframes b{50%{transform:translateY(8px)}}@keyframes l{50%{opacity:.35}}`,
})
export class MachineArtComponent {
  type = input<string | undefined>('');
  statut = input<string>('EN_SERVICE');

  kind = computed(() => {
    const t = (this.type() ?? '').toLowerCase();
    if (t.includes('compres')) return 'compresseur';
    if (t.includes('convoy')) return 'convoyeur';
    if (t.includes('pompe')) return 'pompe';
    if (t.includes('cnc') || t.includes('tour') || t.includes('fraise') || t.includes('presse')) return 'cnc';
    return 'moteur';
  });
  color = computed(() => this.statut() === 'EN_PANNE' ? '#ff5d6c' : this.statut() === 'EN_MAINTENANCE' ? '#ffc247' : '#3ddc84');
}
