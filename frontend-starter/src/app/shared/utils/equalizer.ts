export interface EqBand {
  frequency: number; // fréquence centrale de la bande, en Hz
  type: BiquadFilterType;
}

/**
 * 5 bandes : graves (shelf), bas-médiums, médiums, hauts-médiums, aigus (shelf).
 * Un filtre « shelf » relève ou baisse TOUT ce qui est sous (ou au-dessus de) sa fréquence ;
 * un filtre « peaking » agit seulement autour de sa fréquence.
 */
export const EQ_BANDS: readonly EqBand[] = [
  { frequency: 60, type: 'lowshelf' },
  { frequency: 250, type: 'peaking' },
  { frequency: 1000, type: 'peaking' },
  { frequency: 4000, type: 'peaking' },
  { frequency: 12000, type: 'highshelf' },
];

export const EQ_MIN_GAIN = -12;
export const EQ_MAX_GAIN = 12;

/** Limite un gain en décibels entre -12 et +12 (0 si la valeur est invalide). */
export function clampGain(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(EQ_MAX_GAIN, Math.max(EQ_MIN_GAIN, value));
}

export function gainLabel(decibels: number): string {
  const rounded = Math.round(decibels * 10) / 10;
  return `${rounded > 0 ? '+' : ''}${rounded} dB`;
}

export function frequencyLabel(hertz: number): string {
  return hertz >= 1000 ? `${hertz / 1000} kHz` : `${hertz} Hz`;
}