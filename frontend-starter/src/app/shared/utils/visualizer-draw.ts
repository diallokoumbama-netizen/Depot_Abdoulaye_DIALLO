export interface Point {
  x: number;
  y: number;
}

/**
 * Transforme les échantillons audio (0..255, silence = 128) en points à tracer.
 * On limite le nombre de points à la largeur du canvas (inutile d'en tracer plus que de pixels).
 */
export function waveformPoints(data: Uint8Array, width: number, height: number): Point[] {
  const count = Math.min(data.length, width);
  if (count < 2) return [];

  return Array.from({ length: count }, (_, i) => {
    const sample = data[Math.floor((i * data.length) / count)];
    return {
      x: (i / (count - 1)) * width,
      y: (1 - sample / 255) * height, // 255 = en haut, 0 = en bas
    };
  });
}

/**
 * Regroupe le spectre en `barCount` barres (moyenne par groupe de bandes) et renvoie leurs hauteurs.
 * On n'utilise que le début du spectre (les graves et médiums) : au-delà, presque rien ne bouge.
 */
export function barHeights(
  data: Uint8Array,
  barCount: number,
  maxHeight: number,
  usableRatio = 0.5,
): number[] {
  const usable = Math.floor(data.length * usableRatio);
  const groupSize = Math.floor(usable / barCount);
  if (groupSize < 1) return [];

  return Array.from({ length: barCount }, (_, bar) => {
    let sum = 0;
    for (let i = bar * groupSize; i < (bar + 1) * groupSize; i++) sum += data[i];
    return (sum / groupSize / 255) * maxHeight;
  });
}