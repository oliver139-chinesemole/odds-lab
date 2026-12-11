import { useEffect, useRef } from 'react';
import { describeRules } from '../games/blackjack/rules';
import { useApp } from '../store/appStore';
import { Segmented, Select, Toggle } from './ui';

export function SettingsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const settings = useApp((s) => s.settings);
  const update = useApp((s) => s.updateSettings);
  const updateRules = useApp((s) => s.updateBjRules);
  const r = settings.bjRules;

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal?.();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby="settings-h"
      className="w-[min(94vw,36rem)] rounded-[26px] border-[1.5px] border-border bg-surface p-0 text-ink shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-sm"
    >
      <div className="flex items-center justify-between border-b border-border px-5 py-3">
        <h2 id="settings-h" className="text-2xl font-bold">
          Settings
        </h2>
        <button type="button" className="btn-ghost" onClick={onClose} aria-label="Close settings">
          ✕
        </button>
      </div>
      <div className="max-h-[75vh] space-y-5 overflow-y-auto px-5 py-4">
        <Segmented
          label="Odds format"
          value={settings.oddsFormat}
          onChange={(v) => update({ oddsFormat: v })}
          options={[
            { value: 'percent', label: '%' },
            { value: 'oneIn', label: '1 in N' },
            { value: 'against', label: 'Odds against' },
          ]}
        />
        <Segmented
          label="Theme"
          value={settings.theme}
          onChange={(v) => update({ theme: v })}
          options={[
            { value: 'dark', label: 'Dark felt' },
            { value: 'light', label: 'Light' },
          ]}
        />
        <Segmented
          label="Animation speed"
          value={settings.animationSpeed}
          onChange={(v) => update({ animationSpeed: v })}
          options={[
            { value: 'slow', label: 'Slow' },
            { value: 'normal', label: 'Normal' },
            { value: 'fast', label: 'Fast' },
          ]}
        />
        <Segmented
          label="Reduced motion"
          value={settings.reducedMotion}
          onChange={(v) => update({ reducedMotion: v })}
          options={[
            { value: 'system', label: 'Follow system' },
            { value: 'on', label: 'On' },
            { value: 'off', label: 'Off' },
          ]}
        />
        <Toggle
          label="Sound"
          checked={settings.sound}
          onChange={(v) => update({ sound: v })}
          description="Short tones for correct and mistaken decisions."
        />
        <Toggle
          label="Four-color deck"
          checked={settings.fourColorDeck}
          onChange={(v) => update({ fourColorDeck: v })}
          description="Spades black, hearts red, diamonds blue, clubs green."
        />
        <fieldset className="space-y-3 rounded-[20px] border border-border p-4">
          <legend className="px-1 font-semibold">Default blackjack rules</legend>
          <p className="text-xs text-muted">{describeRules(r)}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <Select
              label="Decks"
              value={r.decks}
              onChange={(v) => updateRules({ decks: v })}
              options={[1, 2, 6, 8].map((d) => ({
                value: d as 1 | 2 | 6 | 8,
                label: `${d} deck${d > 1 ? 's' : ''}`,
              }))}
            />
            <Select
              label="Dealer soft 17"
              value={r.dealerHitsSoft17 ? 'H17' : 'S17'}
              onChange={(v) => updateRules({ dealerHitsSoft17: v === 'H17' })}
              options={[
                { value: 'S17', label: 'Stands (S17)' },
                { value: 'H17', label: 'Hits (H17)' },
              ]}
            />
            <Select
              label="Blackjack pays"
              value={r.blackjackPays}
              onChange={(v) => updateRules({ blackjackPays: v })}
              options={[
                { value: 1.5 as const, label: '3:2' },
                { value: 1.2 as const, label: '6:5' },
              ]}
            />
            <Select
              label="Double on"
              value={r.doubleOn}
              onChange={(v) => updateRules({ doubleOn: v })}
              options={[
                { value: 'any' as const, label: 'Any two cards' },
                { value: '9-11' as const, label: '9–11 only' },
                { value: '10-11' as const, label: '10–11 only' },
              ]}
            />
          </div>
          <Toggle
            label="Double after split (DAS)"
            checked={r.doubleAfterSplit}
            onChange={(v) => updateRules({ doubleAfterSplit: v })}
          />
          <Toggle
            label="Late surrender"
            checked={r.lateSurrender}
            onChange={(v) => updateRules({ lateSurrender: v })}
          />
        </fieldset>
      </div>
    </dialog>
  );
}
