import React, { memo, useEffect, useState } from 'react';
import {
  User,
  ExternalLink,
  UserPlus,
  RefreshCw,
  Settings,
  LogOut,
  ShieldCheck,
  X,
  Info,
} from 'lucide-react';
import { useTabscapeStore } from '@/stores/useTabscapeStore';
import { connectGoogleProfile, disconnectGoogleAuth } from '@/services/googleAuth';

interface Props {
  onClose: () => void;
}

const GOOGLE_ACCOUNT_LINKS = [
  {
    id: 'manage',
    label: 'Manage your Google Account',
    url: 'https://myaccount.google.com',
    icon: ShieldCheck,
  },
  {
    id: 'switch',
    label: 'Switch Google account',
    url: 'https://accounts.google.com/AccountChooser',
    icon: RefreshCw,
  },
  {
    id: 'add',
    label: 'Add another Google account',
    url: 'https://accounts.google.com/AddSession',
    icon: UserPlus,
  },
  {
    id: 'settings',
    label: 'Google Account settings',
    url: 'https://myaccount.google.com/personal-info',
    icon: Settings,
  },
] as const;

/**
 * Theme-adaptive Google Account Popover:
 * - Displays actual authorized Google profile avatar, display name, and email when connected
 * - Never fabricates signed-in account lists or profile info when unauthorized
 * - Provides official Google account management & multi-account chooser links
 * - Clearly distinguishes Tabscape extension authorization from the user's browser session
 */
export const GoogleAccountPopover: React.FC<Props> = memo(({ onClose }) => {
  const googleProfile = useTabscapeStore((s) => s.googleProfile);
  const openLinksInNewTab = useTabscapeStore((s) => s.openLinksInNewTab);
  const setGoogleProfile = useTabscapeStore((s) => s.setGoogleProfile);
  const disconnectGoogleProfile = useTabscapeStore((s) => s.disconnectGoogleProfile);
  const pushToast = useTabscapeStore((s) => s.pushToast);

  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [avatarFailed, setAvatarFailed] = useState(false);

  useEffect(() => {
    setAvatarFailed(false);
  }, [googleProfile.picture]);

  const handleConnect = async () => {
    setBusy(true);
    setNotice(null);
    const res = await connectGoogleProfile();
    setBusy(false);
    if (res.ok) {
      setAvatarFailed(false);
      setGoogleProfile(res.profile);
      pushToast('Google profile connected to Tabscape.', 'success');
    } else {
      setNotice(res.message);
    }
  };

  const handleDisconnect = async () => {
    setBusy(true);
    await disconnectGoogleAuth();
    disconnectGoogleProfile();
    setBusy(false);
    setNotice(null);
    pushToast('Google profile disconnected from Tabscape.', 'info');
  };

  return (
    <div
      className="w-[min(92vw,324px)] rounded-3xl border overflow-hidden ts-popover-surface"
      role="dialog"
      aria-label="Google Account"
      data-testid="google-account-popover"
    >
      {/* Header */}
      <div
        className="flex items-center justify-between px-4 pt-3.5 pb-2.5 border-b"
        style={{ borderColor: 'var(--ts-divider)' }}
      >
        <span
          className="text-xs font-semibold uppercase tracking-wider font-ts-space-grotesk"
          style={{ color: 'var(--ts-fg-secondary)' }}
        >
          Google Account
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Google Account popover"
          className="p-1 rounded-full ts-interactive cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Profile Identity Section */}
      <div className="p-4 space-y-3">
        {googleProfile.connected ? (
          <div className="flex items-center gap-3">
            {googleProfile.picture && !avatarFailed ? (
              <img
                src={googleProfile.picture}
                alt={googleProfile.name ?? 'Google profile avatar'}
                onError={() => setAvatarFailed(true)}
                className="w-12 h-12 rounded-full object-cover border shrink-0"
                style={{ borderColor: 'var(--ts-border)' }}
                referrerPolicy="no-referrer"
              />
            ) : (
              <span
                className="w-12 h-12 rounded-full flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: 'var(--ts-accent-soft)',
                  color: 'var(--ts-accent)',
                }}
              >
                <User className="w-5 h-5" />
              </span>
            )}
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold truncate leading-[1.35]">
                {googleProfile.name || 'Google User'}
              </div>
              {googleProfile.email && (
                <div className="text-xs truncate leading-[1.4] mt-0.5" style={{ color: 'var(--ts-fg-muted)' }}>
                  {googleProfile.email}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="flex items-start gap-3">
            <span
              className="w-11 h-11 rounded-full flex items-center justify-center shrink-0 border"
              style={{
                backgroundColor: 'var(--ts-surface-secondary)',
                borderColor: 'var(--ts-border)',
                color: 'var(--ts-fg-icon)',
              }}
            >
              <User className="w-5 h-5" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold">Profile not connected</div>
              <p className="text-[11.5px] leading-relaxed mt-0.5" style={{ color: 'var(--ts-fg-muted)' }}>
                Google apps already use your browser session. Optionally connect your Google profile
                to show your avatar here.
              </p>
            </div>
          </div>
        )}

        {/* Connect / Reconnect Action */}
        {!googleProfile.connected && (
          <button
            type="button"
            disabled={busy}
            onClick={handleConnect}
            className="w-full py-2 px-3.5 rounded-xl text-xs font-semibold transition-opacity disabled:opacity-60 cursor-pointer"
            style={{
              backgroundColor: 'var(--ts-primary)',
              color: 'var(--ts-primary-fg)',
            }}
            data-testid="google-connect-btn"
          >
            {busy ? 'Connecting…' : 'Connect Google Profile'}
          </button>
        )}

        {/* Honest, non-blocking notice (cancelled, offline, expired, or unavailable) */}
        {notice && (
          <div
            className="flex items-start gap-2 p-2.5 rounded-xl text-[11px] leading-relaxed border"
            style={{
              backgroundColor: 'var(--ts-surface-secondary)',
              borderColor: 'var(--ts-border)',
              color: 'var(--ts-fg-secondary)',
            }}
            role="status"
          >
            <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: 'var(--ts-accent)' }} />
            <span>{notice}</span>
          </div>
        )}
      </div>

      {/* Official Google Account Management Actions */}
      <div
        className="px-2 py-2 border-t space-y-0.5"
        style={{ borderColor: 'var(--ts-divider)' }}
      >
        {GOOGLE_ACCOUNT_LINKS.map(({ id, label, url, icon: Icon }) => (
          <a
            key={id}
            href={url}
            target={openLinksInNewTab ? '_blank' : '_self'}
            rel={openLinksInNewTab ? 'noopener noreferrer' : undefined}
            className="w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl text-xs font-medium ts-menu-item no-underline"
            style={{ color: 'var(--ts-fg-primary)' }}
            data-testid={`google-account-link-${id}`}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <Icon className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--ts-fg-icon)' }} />
              <span className="truncate">{label}</span>
            </span>
            <ExternalLink className="w-3 h-3 shrink-0 opacity-50" />
          </a>
        ))}

        {googleProfile.connected && (
          <>
            <button
              type="button"
              disabled={busy}
              onClick={handleConnect}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium ts-menu-item cursor-pointer"
              style={{ color: 'var(--ts-fg-primary)' }}
            >
              <RefreshCw className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--ts-fg-icon)' }} />
              <span>Reconnect authorized profile</span>
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={handleDisconnect}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium ts-menu-item cursor-pointer text-rose-500"
              data-testid="google-disconnect-btn"
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" />
              <span>Disconnect from Tabscape</span>
            </button>
          </>
        )}
      </div>

      {/* Clear session boundary disclaimer */}
      <div
        className="px-4 py-2.5 border-t text-[10.5px] leading-snug"
        style={{
          borderColor: 'var(--ts-divider)',
          backgroundColor: 'var(--ts-surface-secondary)',
          color: 'var(--ts-fg-muted)',
        }}
      >
        {googleProfile.connected
          ? 'Disconnecting removes your profile from Tabscape only and does not sign you out of Google websites.'
          : 'Uses official Google Account pages. Tabscape never accesses your Google cookies or passwords.'}
      </div>
    </div>
  );
});

GoogleAccountPopover.displayName = 'GoogleAccountPopover';

export default GoogleAccountPopover;
