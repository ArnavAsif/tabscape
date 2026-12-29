import React, { memo, useRef, useState } from 'react';
import { Pencil, Check } from 'lucide-react';
import { useTabscapeStore } from '@/stores/useTabscapeStore';
import { Tooltip } from '@/components/Tooltip';

function getTimeGreeting(hour: number): string {
  if (hour >= 5 && hour < 12) return 'Good Morning';
  if (hour >= 12 && hour < 17) return 'Good Afternoon';
  if (hour >= 17 && hour < 21) return 'Good Evening';
  return 'Good Night';
}

export const GreetingBanner: React.FC<{ align?: 'left' | 'center' | 'right' }> = memo(({
  align = 'center',
}) => {
  const greeting = useTabscapeStore((s) => s.greeting);
  const updateGreeting = useTabscapeStore((s) => s.updateGreeting);
  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState(greeting.userName);
  const inputRef = useRef<HTMLInputElement | null>(null);

  if (!greeting.visible) return null;

  const basePhrase = greeting.customGreeting.trim() || getTimeGreeting(new Date().getHours());
  const displayLine = greeting.userName.trim()
    ? `${basePhrase}, ${greeting.userName.trim()}`
    : basePhrase;

  const saveName = () => {
    updateGreeting({ userName: draftName.trim() });
    setEditing(false);
  };

  const alignClass =
    align === 'left'
      ? 'items-start text-left'
      : align === 'right'
      ? 'items-end text-right'
      : 'items-center text-center';

  return (
    <div
      className={`flex flex-col ${alignClass} gap-1`}
      style={{ fontSize: `${greeting.fontScale}em` }}
      data-testid="greeting-banner"
    >
      <div className="group inline-flex items-center gap-1.5">
        {editing ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveName();
            }}
            className="inline-flex items-center gap-2"
          >
            <span
              className="text-lg sm:text-xl font-medium font-ts-jakarta leading-[1.45]"
              style={{ color: 'var(--ts-hero-fg)' }}
            >
              {basePhrase},
            </span>
            <input
              ref={inputRef}
              type="text"
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setEditing(false);
              }}
              placeholder="Your name"
              aria-label="Your display name"
              className="w-36 px-3 py-1 rounded-full text-sm font-medium ts-input"
            />
            <button
              type="submit"
              aria-label="Save name"
              className="p-1.5 rounded-full text-white cursor-pointer"
              style={{ backgroundColor: 'var(--ts-success)' }}
            >
              <Check className="w-3.5 h-3.5" />
            </button>
          </form>
        ) : (
          <h1
            className="font-semibold tracking-[-0.015em] font-ts-jakarta flex items-center gap-2 leading-[1.48] py-1 overflow-visible"
            style={{
              color: 'var(--ts-hero-fg)',
              fontSize: 'var(--ts-greeting-size)',
              textShadow: 'var(--ts-hero-text-shadow)',
            }}
          >
            <span className="inline-block pb-[2px] leading-[1.45]">{displayLine}</span>
            <Tooltip content="Edit display name">
              <button
                type="button"
                onClick={() => {
                  setDraftName(greeting.userName);
                  setEditing(true);
                  requestAnimationFrame(() => inputRef.current?.focus());
                }}
                aria-label="Edit your name"
                className="opacity-0 group-hover:opacity-75 focus-visible:opacity-100 hover:!opacity-100 p-1 rounded-full ts-interactive cursor-pointer"
                style={{ color: 'var(--ts-hero-fg-muted)' }}
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
            </Tooltip>
          </h1>
        )}
      </div>

      {greeting.showSubtitle && greeting.subtitle.trim() && (
        <p
          className="text-xs sm:text-[13.5px] font-normal font-ts-jakarta max-w-md leading-[1.5] pb-0.5 overflow-visible"
          style={{
            color: 'var(--ts-hero-fg-muted)',
            textShadow: 'var(--ts-hero-text-shadow)',
          }}
        >
          {greeting.subtitle}
        </p>
      )}
    </div>
  );
});

GreetingBanner.displayName = 'GreetingBanner';
