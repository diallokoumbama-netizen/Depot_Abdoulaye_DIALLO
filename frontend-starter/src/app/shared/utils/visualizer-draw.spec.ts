import { describe, expect, it } from 'vitest';
import { barHeights, waveformPoints } from './visualizer-draw';

describe('waveformPoints', () => {
  it('retourne une liste vide s’il y a moins de 2 échantillons', () => {
    expect(waveformPoints(new Uint8Array(0), 600, 100)).toEqual([]);
    expect(waveformPoints(new Uint8Array(1), 600, 100)).toEqual([]);
  });

  it('étale les points de x = 0 à x = largeur', () => {
    const points = waveformPoints(new Uint8Array(10).fill(128), 600, 100);

    expect(points[0].x).toBe(0);
    expect(points[points.length - 1].x).toBe(600);
  });

  it('place le silence (128) au milieu, le max (255) en haut et le min (0) en bas', () => {
    const [silence] = waveformPoints(new Uint8Array(4).fill(128), 600, 100);
    const [max] = waveformPoints(new Uint8Array(4).fill(255), 600, 100);
    const [min] = waveformPoints(new Uint8Array(4).fill(0), 600, 100);

    expect(silence.y).toBeCloseTo(50, 0);
    expect(max.y).toBe(0);
    expect(min.y).toBe(100);
  });

  it('limite le nombre de points à la largeur du canvas', () => {
    expect(waveformPoints(new Uint8Array(2048), 600, 100).length).toBe(600);
  });
});

describe('barHeights', () => {
  it('retourne autant de barres que demandé', () => {
    expect(barHeights(new Uint8Array(1024), 48, 120).length).toBe(48);
  });

  it('donne 0 pour un spectre silencieux et la hauteur max pour un spectre plein', () => {
    expect(barHeights(new Uint8Array(1024).fill(0), 8, 120).every((h) => h === 0)).toBe(true);
    expect(barHeights(new Uint8Array(1024).fill(255), 8, 120).every((h) => h === 120)).toBe(true);
  });

  it('fait la moyenne de chaque groupe de bandes', () => {
    const data = new Uint8Array([255, 255, 255, 255, 0, 0, 0, 0]);

    expect(barHeights(data, 2, 100, 1)).toEqual([100, 0]);
  });

  it('retourne une liste vide si le spectre est vide', () => {
    expect(barHeights(new Uint8Array(0), 48, 120)).toEqual([]);
  });
});
