/** Chemin SVG d'un engrenage centré sur (0,0). */
export function gearPath(teeth: number, outer: number, inner: number, hole: number): string {
  const step = (Math.PI * 2) / teeth;
  const points: string[] = [];
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    for (const [offset, r] of [[0, inner], [0.18, outer], [0.48, outer], [0.66, inner]]) {
      const angle = a + offset * step;
      points.push(`${(Math.cos(angle) * r).toFixed(1)} ${(Math.sin(angle) * r).toFixed(1)}`);
    }
  }
  return `M${points.join('L')}Z M${hole} 0A${hole} ${hole} 0 1 0 ${-hole} 0A${hole} ${hole} 0 1 0 ${hole} 0Z`;
}
