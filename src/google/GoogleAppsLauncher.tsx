import React, { memo, useMemo, useState } from 'react';
import { Pin, PinOff, RotateCcw, Search, X, ExternalLink } from 'lucide-react';
import { useTabscapeStore } from '@/stores/useTabscapeStore';
import {
  DEFAULT_GOOGLE_FAVORITE_IDS,
  GOOGLE_APPS_CATALOG,
  type GoogleAppDefinition,
} from '@/google/googleAppsCatalog';
import { GoogleAppIcon } from '@/icons/GoogleAppIcons';
import { Tooltip } from '@/components/Tooltip';

interface Props {
  onClose: () => void;
}

/**
 * Theme-adaptive Google Apps Launcher:
 * - Immediate shell rendering using semantic Tabscape tokens (light, dark, image, video adaptive)
 * - Authentic bundled multicolor SVGs for all 27 Google services (zero network icon fetches)
 * - Pinnable, drag-and-drop reorderable Favorites section + Reset defaults
 * - Lightweight filter input with ZERO autoFocus
 */
export const GoogleAppsLauncher: React.FC<Props> = memo(({ onClose }) => {
  const favoriteAppIds = useTabscapeStore((s) => s.googleQuickAccess.favoriteAppIds);
  const openLinksInNewTab = useTabscapeStore((s) => s.openLinksInNewTab);
  const toggleGoogleFavorite = useTabscapeStore((s) => s.toggleGoogleFavorite);
  const reorderGoogleFavorites = useTabscapeStore((s) => s.reorderGoogleFavorites);
  const resetGoogleFavorites = useTabscapeStore((s) => s.resetGoogleFavorites);

  const [filter, setFilter] = useState('');
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  const normalizedFilter = filter.trim().toLowerCase();

  const { favoriteApps, otherApps } = useMemo(() => {
    const matches = (app: GoogleAppDefinition) => {
      if (!normalizedFilter) return true;
      return (
        app.name.toLowerCase().includes(normalizedFilter) ||
        app.shortName.toLowerCase().includes(normalizedFilter) ||
        app.keywords.some((k) => k.includes(normalizedFilter))
      );
    };

    const favSet = new Set(favoriteAppIds);
    const favs: GoogleAppDefinition[] = [];
    for (const id of favoriteAppIds) {
      const found = GOOGLE_APPS_CATALOG.find((a) => a.id === id);
      if (found && matches(found)) favs.push(found);
    }

    const rest = GOOGLE_APPS_CATALOG.filter((a) => !favSet.has(a.id) && matches(a));
    return { favoriteApps: favs, otherApps: rest };
  }, [favoriteAppIds, normalizedFilter]);

  const isDefaultOrder =
    favoriteAppIds.length === DEFAULT_GOOGLE_FAVORITE_IDS.length &&
    favoriteAppIds.every((id, idx) => id === DEFAULT_GOOGLE_FAVORITE_IDS[idx]);

  const renderAppTile = (app: GoogleAppDefinition, isFavorite: boolean) => {
    const isDropTarget = dragOverId === app.id && draggingId !== null && draggingId !== app.id;
    return (
      <div
        key={app.id}
        draggable={isFavorite && !normalizedFilter}
        onDragStart={(e) => {
          if (!isFavorite) return;
          setDraggingId(app.id);
          e.dataTransfer.effectAllowed = 'move';
          e.dataTransfer.setData('text/plain', app.id);
        }}
        onDragOver={(e) => {
          if (!isFavorite || !draggingId) return;
          e.preventDefault();
          e.dataTransfer.dropEffect = 'move';
          if (dragOverId !== app.id) setDragOverId(app.id);
        }}
        onDragLeave={() => {
          if (dragOverId === app.id) setDragOverId(null);
        }}
        onDrop={(e) => {
          e.preventDefault();
          if (isFavorite && draggingId && draggingId !== app.id) {
            reorderGoogleFavorites(draggingId, app.id);
          }
          setDraggingId(null);
          setDragOverId(null);
        }}
        onDragEnd={() => {
          setDraggingId(null);
          setDragOverId(null);
        }}
        className="group relative rounded-2xl transition-colors"
        style={
          isDropTarget
            ? {
                outline: '2px solid var(--ts-accent)',
                outlineOffset: '-1px',
                backgroundColor: 'var(--ts-accent-soft)',
              }
            : undefined
        }
        data-testid={`google-app-${app.id}`}
      >
        <a
          href={app.url}
          target={openLinksInNewTab ? '_blank' : '_self'}
          rel={openLinksInNewTab ? 'noopener noreferrer' : undefined}
          title={app.workspaceNote ? `${app.name} — ${app.workspaceNote}` : app.name}
          className="flex flex-col items-center justify-center gap-1.5 px-1.5 py-2.5 rounded-2xl ts-app-tile no-underline"
          style={{ color: 'var(--ts-fg-primary)' }}
        >
          <span
            className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
            style={{ backgroundColor: 'var(--ts-surface-secondary)' }}
          >
            <GoogleAppIcon appId={app.id} className="w-6 h-6" />
          </span>
          <span
            className="text-[11.5px] font-medium leading-[1.4] py-0.5 text-center truncate w-full"
            style={{ color: 'var(--ts-fg-primary)' }}
          >
            {app.shortName}
          </span>
        </a>

        {/* Contextual Pin / Unpin button — appears only on hover or keyboard focus */}
        <Tooltip content={isFavorite ? `Unpin ${app.shortName}` : `Pin ${app.shortName} to Favorites`}>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              toggleGoogleFavorite(app.id);
            }}
            aria-label={isFavorite ? `Unpin ${app.name}` : `Pin ${app.name}`}
            className="absolute top-1 right-1 p-1 rounded-lg opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity cursor-pointer"
            style={{
              backgroundColor: 'var(--ts-surface-elevated)',
              color: isFavorite ? 'var(--ts-accent)' : 'var(--ts-fg-muted)',
              boxShadow: 'var(--ts-shadow-soft)',
            }}
            data-testid={`google-pin-${app.id}`}
          >
            {isFavorite ? <PinOff className="w-3 h-3" /> : <Pin className="w-3 h-3" />}
          </button>
        </Tooltip>
      </div>
    );
  };

  return (
    <div
      className="w-[min(92vw,356px)] rounded-3xl border overflow-hidden ts-popover-surface"
      role="dialog"
      aria-label="Google Apps Launcher"
      data-testid="google-apps-launcher"
    >
      {/* Header */}
      <div
        className="flex items-center justify-between px-4 pt-3.5 pb-2.5 border-b"
        style={{ borderColor: 'var(--ts-divider)' }}
      >
        <div className="flex items-center gap-2">
          <GoogleAppIcon appId="search" className="w-4 h-4 shrink-0" />
          <span
            className="text-xs font-semibold uppercase tracking-wider font-ts-space-grotesk"
            style={{ color: 'var(--ts-fg-secondary)' }}
          >
            Google Apps
          </span>
        </div>
        <div className="flex items-center gap-1">
          {!isDefaultOrder && (
            <Tooltip content="Restore default favorites">
              <button
                type="button"
                onClick={resetGoogleFavorites}
                aria-label="Restore default Google favorites"
                className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10.5px] font-medium ts-interactive cursor-pointer"
                data-testid="google-favorites-reset"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            </Tooltip>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Google Apps"
            className="p-1 rounded-full ts-interactive cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Lightweight Filter Bar (NEVER auto-focused on open) */}
      <div className="px-3.5 pt-2.5 pb-1">
        <div
          className="flex items-center gap-2 px-3 py-1.5 rounded-xl border"
          style={{
            backgroundColor: 'var(--ts-surface-secondary)',
            borderColor: 'var(--ts-border)',
          }}
        >
          <Search className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--ts-fg-muted)' }} />
          <input
            type="text"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter 27 Google apps…"
            aria-label="Filter Google apps"
            className="w-full text-xs ts-bare-input"
            data-testid="google-apps-filter"
          />
          {filter && (
            <button
              type="button"
              onClick={() => setFilter('')}
              aria-label="Clear filter"
              className="p-0.5 rounded-full ts-interactive cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      {/* Scrollable Apps Body */}
      <div className="px-3 py-2.5 max-h-[min(64vh,420px)] overflow-y-auto space-y-3">
        {/* Favorites Section */}
        {favoriteApps.length > 0 && (
          <section aria-label="Pinned Google Favorites">
            <div className="flex items-center justify-between px-1.5 mb-1.5">
              <span
                className="text-[10.5px] font-semibold uppercase tracking-wider"
                style={{ color: 'var(--ts-fg-muted)' }}
              >
                Favorites
              </span>
              {!normalizedFilter && (
                <span className="text-[10px]" style={{ color: 'var(--ts-fg-muted)' }}>
                  Drag to reorder
                </span>
              )}
            </div>
            <div className="grid grid-cols-4 gap-1" data-testid="google-favorites-grid">
              {favoriteApps.map((app) => renderAppTile(app, true))}
            </div>
          </section>
        )}

        {/* Divider */}
        {favoriteApps.length > 0 && otherApps.length > 0 && (
          <div className="h-px mx-1.5" style={{ backgroundColor: 'var(--ts-divider)' }} />
        )}

        {/* Remaining Google Apps */}
        {otherApps.length > 0 && (
          <section aria-label="All Google Apps">
            <div className="px-1.5 mb-1.5">
              <span
                className="text-[10.5px] font-semibold uppercase tracking-wider"
                style={{ color: 'var(--ts-fg-muted)' }}
              >
                {favoriteApps.length > 0 ? 'More Google Apps' : 'Google Apps'}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1" data-testid="google-all-apps-grid">
              {otherApps.map((app) => renderAppTile(app, false))}
            </div>
          </section>
        )}

        {favoriteApps.length === 0 && otherApps.length === 0 && (
          <div className="py-8 text-center text-xs" style={{ color: 'var(--ts-fg-muted)' }}>
            No Google apps match &ldquo;{filter}&rdquo;.
          </div>
        )}
      </div>

      {/* Subtle Footer */}
      <div
        className="px-4 py-2.5 border-t flex items-center justify-between"
        style={{
          borderColor: 'var(--ts-divider)',
          backgroundColor: 'var(--ts-surface-secondary)',
        }}
      >
        <span className="text-[10.5px]" style={{ color: 'var(--ts-fg-muted)' }}>
          Uses your Google browser session
        </span>
        <a
          href="https://about.google/products/"
          target={openLinksInNewTab ? '_blank' : '_self'}
          rel={openLinksInNewTab ? 'noopener noreferrer' : undefined}
          className="inline-flex items-center gap-1 text-[11px] font-semibold no-underline hover:underline"
          style={{ color: 'var(--ts-accent)' }}
        >
          <span>All Products</span>
          <ExternalLink className="w-3 h-3" />
        </a>
      </div>
    </div>
  );
});

GoogleAppsLauncher.displayName = 'GoogleAppsLauncher';

export default GoogleAppsLauncher;
