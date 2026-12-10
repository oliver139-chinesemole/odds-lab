import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, exportState, parseImport, sanitizePersisted } from '../../src/store/appStore';

describe('persisted state', () => {
  it('fills defaults for empty or garbage input', () => {
    for (const raw of [undefined, null, 42, 'x', [], { settings: 'nope', progress: [] }]) {
      const s = sanitizePersisted(raw);
      expect(s.ageGate).toBe('unknown');
      expect(s.settings).toEqual(DEFAULT_SETTINGS);
      expect(s.progress.campaign.levels).toEqual({});
    }
  });
  it('drops malformed fields but keeps valid ones', () => {
    const s = sanitizePersisted({
      ageGate: 'adult',
      settings: { oddsFormat: 'oneIn', theme: 'purple', bjRules: { decks: 3, dealerHitsSoft17: true } },
      progress: { campaign: { levels: { 'bj-01': { stars: 9, bestAccuracy: 0.9 } }, badges: ['x', 5] } },
    });
    expect(s.ageGate).toBe('adult');
    expect(s.settings.oddsFormat).toBe('oneIn');
    expect(s.settings.theme).toBe('dark');
    expect(s.settings.bjRules.decks).toBe(6);
    expect(s.settings.bjRules.dealerHitsSoft17).toBe(true);
    expect(s.progress.campaign.levels['bj-01'].stars).toBe(3);
    expect(s.progress.campaign.badges).toEqual(['x']);
  });
  it('round-trips export and import', () => {
    const s = sanitizePersisted({ ageGate: 'adult' });
    s.progress.lessons['basics-ev'] = { completedAt: 123 };
    const back = parseImport(exportState(s));
    expect(back).toEqual(s);
    expect(parseImport('{"app":"other"}')).toBeNull();
    expect(parseImport('not json')).toBeNull();
  });
});
