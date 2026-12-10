import { beforeEach, describe, expect, it, vi } from 'vitest';

class MemoryStorage {
  data = new Map<string, string>();
  getItem(k: string) {
    return this.data.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    this.data.set(k, v);
  }
  removeItem(k: string) {
    this.data.delete(k);
  }
}

describe('persistence under oddslab:v1', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it('writes campaign progress to the single versioned key', async () => {
    const mem = new MemoryStorage();
    vi.stubGlobal('localStorage', mem);
    const { useApp } = await import('../../src/store/appStore');
    useApp.getState().updateProgress((p) => ({
      ...p,
      campaign: {
        ...p.campaign,
        levels: { 'bac-01': { stars: 2, bestAccuracy: 0.9, completions: 1, lastPlayed: 1 } },
      },
    }));
    const saved = JSON.parse(mem.getItem('oddslab:v1')!);
    expect(saved.version).toBe(1);
    expect(saved.state.progress.campaign.levels['bac-01'].stars).toBe(2);
    expect([...mem.data.keys()]).toEqual(['oddslab:v1']);
  });

  it('reloads saved progress', async () => {
    const mem = new MemoryStorage();
    mem.setItem(
      'oddslab:v1',
      JSON.stringify({
        version: 1,
        state: { ageGate: 'adult', progress: { lessons: { 'basics-ev': { completedAt: 5 } } } },
      }),
    );
    vi.stubGlobal('localStorage', mem);
    const { useApp } = await import('../../src/store/appStore');
    expect(useApp.getState().ageGate).toBe('adult');
    expect(useApp.getState().progress.lessons['basics-ev'].completedAt).toBe(5);
  });

  it('survives corrupt or cleared storage without crashing', async () => {
    const mem = new MemoryStorage();
    mem.setItem('oddslab:v1', '{not json');
    vi.stubGlobal('localStorage', mem);
    const { useApp } = await import('../../src/store/appStore');
    expect(useApp.getState().ageGate).toBe('unknown');
    expect(useApp.getState().progress.campaign.levels).toEqual({});
  });

  it('survives storage that throws on every call', async () => {
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
      removeItem: () => {
        throw new Error('blocked');
      },
    });
    const { useApp } = await import('../../src/store/appStore');
    expect(() => useApp.getState().setAge('adult')).not.toThrow();
    expect(useApp.getState().ageGate).toBe('adult');
  });
});
