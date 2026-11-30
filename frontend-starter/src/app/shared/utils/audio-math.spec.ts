import { describe, expect, it } from 'vitest';
import { balanceLabel, clampBalance, levelToPercent, rmsLevel, smoothLevel } from './audio-math';

describe('rmsLevel', () => {
  it('vaut 0 pour un tableau vide ou un silence (128)', () => {
    expect(rmsLevel(new Uint8Array(0))).toBe(0);
    expect(rmsLevel(new Uint8Array(100).fill(128))).toBe(0);
  });

  it('vaut presque 1 pour un signal à pleine échelle', () => {
    expect(rmsLevel(new Uint8Array([255, 0, 255, 0]))).toBeGreaterThan(0.99);
  });

  it('vaut 0.5 pour un signal à demi-amplitude', () => {
    expect(rmsLevel(new Uint8Array([192, 64, 192, 64]))).toBeCloseTo(0.5, 2);
  });
});

describe('smoothLevel', () => {
  it('monte immédiatement', () => {
    expect(smoothLevel(0.2, 0.8)).toBe(0.8);
  });

  it('redescend progressivement', () => {
    expect(smoothLevel(1, 0)).toBeCloseTo(0.85);
    expect(smoothLevel(1, 0, 0.5)).toBe(0.5);
  });
});

describe('levelToPercent', () => {
  it('convertit en décibels : 0 → 0 %, 1 → 100 %, -60 dB → 0 %, -20 dB → ~67 %', () => {
    expect(levelToPercent(0)).toBe(0);
    expect(levelToPercent(1)).toBe(100);
    expect(levelToPercent(0.001)).toBeCloseTo(0);
    expect(levelToPercent(0.1)).toBeCloseTo(66.67, 1);
  });

  it('reste entre 0 et 100', () => {
    expect(levelToPercent(5)).toBe(100);
    expect(levelToPercent(0.00001)).toBe(0);
  });
});

describe('clampBalance', () => {
  it('limite la valeur entre -1 et 1 et rejette les valeurs invalides', () => {
    expect(clampBalance(2)).toBe(1);
    expect(clampBalance(-2)).toBe(-1);
    expect(clampBalance(0.3)).toBe(0.3);
    expect(clampBalance(NaN)).toBe(0);
  });
});

describe('balanceLabel', () => {
  it('décrit la balance en français', () => {
    expect(balanceLabel(0)).toBe('Centre');
    expect(balanceLabel(-0.3)).toBe('Gauche 30 %');
    expect(balanceLabel(0.5)).toBe('Droite 50 %');
    expect(balanceLabel(-1)).toBe('Gauche 100 %');
  });
});
