import { clampGain, EQ_BANDS, frequencyLabel, gainLabel } from './equalizer';

describe('EQ_BANDS', () => {
  it('définit 5 bandes, de la plus grave à la plus aiguë', () => {
    const frequencies = EQ_BANDS.map((band) => band.frequency);

    expect(frequencies.length).toBe(5);
    expect(frequencies).toEqual([...frequencies].sort((a, b) => a - b));
  });

  it('utilise des filtres shelf aux extrémités et peaking au milieu', () => {
    expect(EQ_BANDS.map((band) => band.type)).toEqual([
      'lowshelf',
      'peaking',
      'peaking',
      'peaking',
      'highshelf',
    ]);
  });
});

describe('clampGain', () => {
  it('limite le gain entre -12 et +12 dB et rejette les valeurs invalides', () => {
    expect(clampGain(20)).toBe(12);
    expect(clampGain(-20)).toBe(-12);
    expect(clampGain(3.5)).toBe(3.5);
    expect(clampGain(NaN)).toBe(0);
  });
});

describe('gainLabel', () => {
  it('affiche le signe et l’unité', () => {
    expect(gainLabel(0)).toBe('0 dB');
    expect(gainLabel(6)).toBe('+6 dB');
    expect(gainLabel(-3.5)).toBe('-3.5 dB');
  });
});

describe('frequencyLabel', () => {
  it('affiche Hz sous 1000 et kHz au-dessus', () => {
    expect(frequencyLabel(60)).toBe('60 Hz');
    expect(frequencyLabel(1000)).toBe('1 kHz');
    expect(frequencyLabel(12000)).toBe('12 kHz');
  });
});