import React, { lazy, memo, Suspense, useEffect, useRef, useState } from 'react';
import { User } from 'lucide-react';
import { useTabscapeStore } from '@/stores/useTabscapeStore';
import { Tooltip } from '@/components/Tooltip';
import { pauseVideoAnalysisTemporarily } from '@/theme-engine/videoAnalyzer';
import { refreshGoogleProfileIfStale } from '@/services/googleAuth';

const loadGoogleAppsLauncher = () => import('@/google/GoogleAppsLauncher');
const loadGoogleAccountPopover = () => import('@/google/GoogleAccountPopover');

const GoogleAppsLauncher = lazy(loadGoogleAppsLauncher);
const GoogleAccountPopover = lazy(loadGoogleAccountPopover);

let googleChunksPreloaded = false;
function preloadGooglePopoversOnIdle(): void {
  if (googleChunksPreloaded || typeof window === 'undefined') return;
  googleChunksPreloaded = true;
  const run = () => {
    void loadGoogleAppsLauncher();
    void loadGoogleAccountPopover();
  };
  if (typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(run, { timeout: 700 });
  } else {
    globalThis.setTimeout(run, 420);
  }
}

type GooglePopoverId = null | 'apps' | 'account';

interface Props {
  closeSignal?: number;
  onPopoverOpen?: () => void;
}

const NineDotsIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 18 18" className={className} fill="currentColor" aria-hidden="true">
    <circle cx="3" cy="3" r="1.5" />
    <circle cx="9" cy="3" r="1.5" />
    <circle cx="15" cy="3" r="1.5" />
    <circle cx="3" cy="9" r="1.5" />
    <circle cx="9" cy="9" r="1.5" />
    <circle cx="15" cy="9" r="1.5" />
    <circle cx="3" cy="15" r="1.5" />
    <circle cx="9" cy="15" r="1.5" />
    <circle cx="15" cy="15" r="1.5" />
  </svg>
);

/**
 * Compact, theme-adaptive Google Quick Access utility pill for the upper-right header:
 * - Gmail shortcut, Google Images shortcut, 9-dot Google Apps Launcher, Google Account Profile Avatar
 * - Matches Tabscape's Dynamic Capsule grammar & adaptive tokens seamlessly
 * - Coordinates with DynamicCapsule so only one popover is open at a time
 */
export const GoogleQuickAccess: React.FC<Props> = memo(({ closeSignal, onPopoverOpen }) => {
  const showGmail = useTabscapeStore((s) => s.googleQuickAccess.showGmail);
  const showImages = useTabscapeStore((s) => s.googleQuickAccess.showImages);
  const showAppsLauncher = useTabscapeStore((s) => s.googleQuickAccess.showAppsLauncher);
  const showProfileAvatar = useTabscapeStore((s) => s.googleQuickAccess.showProfileAvatar);
  const toolbarVisibility = useTabscapeStore((s) => s.navigation.googleToolbar);
  const googleProfile = useTabscapeStore((s) => s.googleProfile);
  const setGoogleProfile = useTabscapeStore((s) => s.setGoogleProfile);
  const disconnectGoogleProfile = useTabscapeStore((s) => s.disconnectGoogleProfile);
  const openLinksInNewTab = useTabscapeStore((s) => s.openLinksInNewTab);

  const [openPopover, setOpenPopover] = useState<GooglePopoverId>(null);
  const [hoveredOpen, setHoveredOpen] = useState(false);
  const [avatarError, setAvatarError] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const revealTimerRef = useRef<number | null>(null);
  const hideTimerRef = useRef<number | null>(null);

  const hasAnyVisible =
    toolbarVisibility !== 'hidden' &&
    (showGmail || showImages || showAppsLauncher || showProfileAvatar);
  const isAutoHide = toolbarVisibility === 'auto-hide';
  const isToolbarShown = !isAutoHide || hoveredOpen || openPopover !== null;

  const scheduleReveal = () => {
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
    if (hoveredOpen) return;
    if (revealTimerRef.current === null) {
      revealTimerRef.current = window.setTimeout(() => {
        revealTimerRef.current = null;
        setHoveredOpen(true);
      }, 90);
    }
  };

  const scheduleHide = () => {
    if (revealTimerRef.current !== null) {
      window.clearTimeout(revealTimerRef.current);
      revealTimerRef.current = null;
    }
    if (!isAutoHide || openPopover !== null) return;
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
    }
    hideTimerRef.current = window.setTimeout(() => {
      hideTimerRef.current = null;
      setHoveredOpen(false);
    }, 260);
  };

  useEffect(() => {
    return () => {
      if (revealTimerRef.current !== null) window.clearTimeout(revealTimerRef.current);
      if (hideTimerRef.current !== null) window.clearTimeout(hideTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (hasAnyVisible) {
      preloadGooglePopoversOnIdle();
    }
  }, [hasAnyVisible]);

  useEffect(() => {
    setAvatarError(false);
  }, [googleProfile.picture]);

  // Silent, non-blocking profile refresh only if already authorized and stale
  // Never shows an auth popup automatically; keeps cached profile when offline
  useEffect(() => {
    if (!googleProfile.connected) return;
    let active = true;
    refreshGoogleProfileIfStale(googleProfile).then((result) => {
      if (!active) return;
      if (result.status === 'updated') {
        setAvatarError(false);
        setGoogleProfile(result.profile);
      } else if (result.status === 'revoked') {
        disconnectGoogleProfile();
      }
    });
    return () => {
      active = false;
    };
  }, [
    googleProfile.connected,
    googleProfile.fetchedAt,
    googleProfile.picture,
    setGoogleProfile,
    disconnectGoogleProfile,
  ]);

  useEffect(() => {
    if (closeSignal && closeSignal > 0) {
      setOpenPopover(null);
    }
  }, [closeSignal]);

  useEffect(() => {
    if (!openPopover) return;
    const onDocClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpenPopover(null);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenPopover(null);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [openPopover]);

  if (!hasAnyVisible) return null;

  const togglePopover = (id: GooglePopoverId) => {
    pauseVideoAnalysisTemporarily(260);
    setOpenPopover((cur) => {
      const next = cur === id ? null : id;
      if (next) onPopoverOpen?.();
      return next;
    });
  };

  return (
    <>
      {/* Top-right auto-hide hotzone (only when Google Toolbar is set to Auto-hide) */}
      {isAutoHide && (
        <div
          aria-hidden="true"
          onPointerEnter={scheduleReveal}
          onPointerLeave={scheduleHide}
          className="fixed top-0 right-0 w-48 h-16 z-40"
          data-testid="google-toolbar-hotzone"
        />
      )}

      <div
        ref={containerRef}
        onPointerEnter={isAutoHide ? scheduleReveal : undefined}
        onPointerLeave={isAutoHide ? scheduleHide : undefined}
        className="fixed top-4 right-4 sm:top-5 sm:right-5 z-40 flex items-center"
        style={{
          transform: isToolbarShown ? 'translate3d(0, 0, 0)' : 'translate3d(0, -14px, 0)',
          opacity: isToolbarShown ? 1 : 0,
          pointerEvents: isToolbarShown ? 'auto' : 'none',
          transition: isToolbarShown
            ? 'transform 200ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease-out'
            : 'transform 165ms cubic-bezier(0.4, 0, 0.2, 1), opacity 150ms ease-in',
        }}
        data-testid="google-quick-access"
        data-toolbar-mode={toolbarVisibility}
        data-toolbar-visible={isToolbarShown ? 'true' : 'false'}
      >
      <div
        className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 h-[var(--ts-nav-h)] rounded-full border backdrop-blur-md transition-colors duration-150"
        style={{
          backgroundColor: 'var(--ts-nav-surface)',
          borderColor: 'var(--ts-border)',
          boxShadow: 'var(--ts-surface-highlight), var(--ts-shadow-elevated)',
        }}
        role="region"
        aria-label="Google Quick Access"
      >
        {showGmail && (
          <a
            href="https://mail.google.com"
            target={openLinksInNewTab ? '_blank' : '_self'}
            rel={openLinksInNewTab ? 'noopener noreferrer' : undefined}
            className="px-3 py-1.5 rounded-full font-medium leading-[1.35] ts-interactive no-underline"
            style={{ color: 'var(--ts-fg-primary)', fontSize: 'var(--ts-nav-text)' }}
            data-testid="google-quick-gmail"
          >
            Gmail
          </a>
        )}

        {showImages && (
          <a
            href="https://www.google.com/imghp"
            target={openLinksInNewTab ? '_blank' : '_self'}
            rel={openLinksInNewTab ? 'noopener noreferrer' : undefined}
            className="px-3 py-1.5 rounded-full font-medium leading-[1.35] ts-interactive no-underline"
            style={{ color: 'var(--ts-fg-primary)', fontSize: 'var(--ts-nav-text)' }}
            data-testid="google-quick-images"
          >
            Images
          </a>
        )}

        {(showGmail || showImages) && (showAppsLauncher || showProfileAvatar) && (
          <div className="w-px h-5 mx-0.5 shrink-0" style={{ backgroundColor: 'var(--ts-divider)' }} />
        )}

        {showAppsLauncher && (
          <Tooltip content={openPopover === 'apps' ? '' : 'Google Apps'}>
            <button
              type="button"
              onClick={() => togglePopover('apps')}
              aria-label="Google Apps"
              aria-expanded={openPopover === 'apps'}
              aria-haspopup="dialog"
              className="w-[var(--ts-avatar-size)] h-[var(--ts-avatar-size)] rounded-full ts-interactive cursor-pointer flex items-center justify-center"
              style={
                openPopover === 'apps'
                  ? { backgroundColor: 'var(--ts-accent-soft)', color: 'var(--ts-accent)' }
                  : undefined
              }
              data-testid="google-apps-trigger"
            >
              <NineDotsIcon className="w-[var(--ts-nav-icon)] h-[var(--ts-nav-icon)]" />
            </button>
          </Tooltip>
        )}

        {showProfileAvatar && (
          <Tooltip
            content={
              openPopover === 'account'
                ? ''
                : googleProfile.connected && googleProfile.name
                ? `${googleProfile.name} (${googleProfile.email ?? 'Google Account'})`
                : 'Google Account'
            }
          >
            <button
              type="button"
              onClick={() => togglePopover('account')}
              aria-label="Google Account"
              aria-expanded={openPopover === 'account'}
              aria-haspopup="dialog"
              className="w-[var(--ts-avatar-size)] h-[var(--ts-avatar-size)] rounded-full flex items-center justify-center overflow-hidden border transition-transform duration-120 hover:scale-[1.04] active:scale-95 cursor-pointer shrink-0"
              style={{
                borderColor:
                  openPopover === 'account' ? 'var(--ts-accent)' : 'var(--ts-border)',
                backgroundColor: 'var(--ts-surface-secondary)',
                color: 'var(--ts-fg-icon)',
              }}
              data-testid="google-account-trigger"
            >
              {googleProfile.connected && googleProfile.picture && !avatarError ? (
                <img
                  src={googleProfile.picture}
                  alt={googleProfile.name ?? 'Google profile'}
                  onError={() => setAvatarError(true)}
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <User className="w-[var(--ts-nav-icon)] h-[var(--ts-nav-icon)]" />
              )}
            </button>
          </Tooltip>
        )}
      </div>

      {/* Anchored Floating Popover (absolute positioned = zero layout shift, GPU transform+opacity) */}
      {openPopover && (
        <div className="absolute top-full right-0 mt-2.5 z-50">
          <Suspense fallback={null}>
            {openPopover === 'apps' && (
              <GoogleAppsLauncher onClose={() => setOpenPopover(null)} />
            )}
            {openPopover === 'account' && (
              <GoogleAccountPopover onClose={() => setOpenPopover(null)} />
            )}
          </Suspense>
        </div>
      )}
    </div>
    </>
  );
});

GoogleQuickAccess.displayName = 'GoogleQuickAccess';
