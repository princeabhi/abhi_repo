import { contrastRatio, palettes, readableOn } from '@/design/tokens';

describe('design tokens contrast (WCAG AA 4.5:1)', () => {
  for (const mode of ['dark', 'light'] as const) {
    const p = palettes[mode];
    it(`${mode}: body text colours on bg/surface`, () => {
      for (const fg of [p.text, p.textMuted, p.textSubtle]) {
        for (const bg of [p.bg, p.surface, p.surface2]) {
          expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(4.5);
        }
      }
    });
    it(`${mode}: status/link text on surfaces`, () => {
      for (const fg of [p.successText, p.warningText, p.dangerText, p.primaryText, p.accentText]) {
        expect(contrastRatio(fg, p.surface)).toBeGreaterThanOrEqual(4.5);
      }
    });
  }

  it('white on primary meets large-text/UI contrast', () => {
    expect(contrastRatio('#FFFFFF', palettes.light.primary)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio('#FFFFFF', palettes.dark.primary)).toBeGreaterThanOrEqual(4.5);
  });

  it('picks readable monogram text', () => {
    expect(readableOn('#E50914')).toBe('#FFFFFF');
    expect(readableOn('#2DD4BF')).toBe('#0B1020');
  });
});
