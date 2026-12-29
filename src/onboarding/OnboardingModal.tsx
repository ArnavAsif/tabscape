import React, { useState } from 'react';
import { Check, Compass, LayoutGrid, Palette } from 'lucide-react';
import type { ExperienceMode } from '@/types';
import { useActiveSpace, useTabscapeStore } from '@/stores/useTabscapeStore';
import { BUILTIN_THEMES, getThemePreviewCss } from '@/themes/presets';

const FEATURED_THEMES = [
  'aurora-flow',
  'ember-horizon',
  'ocean-drift',
  'velvet-dusk',
  'graphite-studio',
  'forest-mist',
];

export const OnboardingModal: React.FC = () => {
  const onboardingCompleted = useTabscapeStore((s) => s.onboardingCompleted);
  const hydrated = useTabscapeStore((s) => s.hydrated);
  const greeting = useTabscapeStore((s) => s.greeting);
  const applyTheme = useTabscapeStore((s) => s.applyTheme);
  const setExperienceMode = useTabscapeStore((s) => s.setExperienceMode);
  const completeOnboarding = useTabscapeStore((s) => s.completeOnboarding);
  const activeSpace = useActiveSpace();

  const [name, setName] = useState(greeting.userName);
  const [selectedTheme, setSelectedTheme] = useState(activeSpace.appearance.themeId);
  const [selectedMode, setSelectedMode] = useState<ExperienceMode>('immersive');

  if (!hydrated || onboardingCompleted) return null;

  const themes = BUILTIN_THEMES.filter((t) => FEATURED_THEMES.includes(t.id));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/35 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Welcome to Tabscape"
      data-testid="onboarding-modal"
    >
      <div
        className="w-full max-w-lg rounded-[28px] border p-6 sm:p-7 shadow-2xl space-y-5"
        style={{
          backgroundColor: 'var(--ts-surface-elevated)',
          borderColor: 'var(--ts-border)',
          color: 'var(--ts-fg-primary)',
        }}
      >
        <div className="flex items-center gap-3">
          <img src="/icons/icon-48.png" alt="Tabscape" className="w-11 h-11 rounded-2xl" />
          <div>
            <h2 className="text-lg font-bold font-ts-space-grotesk tracking-tight">
              Welcome to Tabscape
            </h2>
            <p className="text-xs" style={{ color: 'var(--ts-fg-muted)' }}>
              Beyond the ordinary tab — private, adaptive, and wallpaper-first.
            </p>
          </div>
        </div>

        {/* Optional Name */}
        <label className="block text-xs font-semibold">
          Display name <span className="font-normal opacity-60">(optional)</span>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="How should Tabscape greet you?"
            className="mt-1.5 w-full px-3.5 py-2.5 text-sm ts-input"
          />
        </label>

        {/* Visual Style */}
        <div>
          <div className="text-xs font-semibold mb-2 flex items-center gap-1.5">
            <Palette className="w-3.5 h-3.5" style={{ color: 'var(--ts-primary)' }} /> Visual Style
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {themes.map((t) => {
              const active = selectedTheme === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setSelectedTheme(t.id);
                    applyTheme(t.id);
                  }}
                  className="p-2.5 rounded-2xl border text-left transition-colors cursor-pointer"
                  style={{
                    borderColor: active ? 'var(--ts-primary)' : 'var(--ts-border)',
                    backgroundColor: active ? 'var(--ts-accent-soft)' : 'var(--ts-surface-secondary)',
                  }}
                >
                  <div
                    className="h-10 w-full rounded-xl mb-1.5 border border-white/10"
                    style={{ background: getThemePreviewCss(t) }}
                  />
                  <div className="text-xs font-semibold truncate leading-[1.35]">{t.name}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Experience Mode */}
        <div>
          <div className="text-xs font-semibold mb-2">Default Experience</div>
          <div className="grid grid-cols-2 gap-2.5">
            {(
              [
                ['immersive', 'Immersive', 'Wallpaper-first', Compass],
                ['productivity', 'Workspace', 'Modular Bento widgets', LayoutGrid],
              ] as const
            ).map(([mode, label, desc, Icon]) => {
              const active = selectedMode === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => {
                    setSelectedMode(mode);
                    setExperienceMode(mode);
                  }}
                  className="p-2.5 rounded-2xl border text-left transition-colors cursor-pointer"
                  style={{
                    borderColor: active ? 'var(--ts-primary)' : 'var(--ts-border)',
                    backgroundColor: active ? 'var(--ts-accent-soft)' : 'var(--ts-surface-secondary)',
                  }}
                >
                  <div className="text-xs font-semibold flex items-center gap-1.5">
                    <Icon className="w-3.5 h-3.5" /> {label}
                  </div>
                  <div className="text-[10.5px] mt-0.5" style={{ color: 'var(--ts-fg-muted)' }}>
                    {desc}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-between pt-1">
          <button
            type="button"
            onClick={() => completeOnboarding()}
            className="text-xs font-medium opacity-65 hover:opacity-100 cursor-pointer"
          >
            Skip setup
          </button>
          <button
            type="button"
            onClick={() => {
              setExperienceMode(selectedMode);
              completeOnboarding(name);
            }}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full text-xs font-semibold transition hover:brightness-105 cursor-pointer"
            style={{
              backgroundColor: 'var(--ts-primary)',
              color: 'var(--ts-primary-fg)',
            }}
          >
            <Check className="w-4 h-4" /> Start Using Tabscape
          </button>
        </div>
      </div>
    </div>
  );
};
