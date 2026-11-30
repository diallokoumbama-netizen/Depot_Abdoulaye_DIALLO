/** Niveau efficace (RMS) d'un signal 0..255 centré sur 128 : 0 = silence, 1 = pleine échelle. */
export function rmsLevel(data: Uint8Array): number {
  if (data.length === 0) return 0;
  let sum = 0;
  for (const value of data) {
    const centered = (value - 128) / 128;
    sum += centered * centered;
  }
  return Math.min(1, Math.sqrt(sum / data.length));
}

/** Monte tout de suite, redescend progressivement : l'aiguille d'un vu-mètre ne « saute » pas vers le bas. */
export function smoothLevel(previous: number, next: number, decay = 0.85): number {
  return Math.max(next, previous * decay);
}

/** Convertit un niveau (0..1) en pourcentage d'affichage sur une échelle en décibels (-60 dB → 0 %, 0 dB → 100 %). */
export function levelToPercent(level: number): number {
  if (level <= 0) return 0;
  const decibels = 20 * Math.log10(level);
  return Math.min(100, Math.max(0, ((decibels + 60) / 60) * 100));
}

/** Balance entre -1 (tout à gauche) et 1 (tout à droite). */
export function clampBalance(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(-1, value));
}

export function balanceLabel(value: number): string {
  const percent = Math.round(Math.abs(value) * 100);
  if (percent === 0) return 'Centre';
  return value < 0 ? `Gauche ${percent} %` : `Droite ${percent} %`;
}