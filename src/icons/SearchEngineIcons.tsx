import React from 'react';
import type { SearchEngineId } from '@/types';
import { Globe } from 'lucide-react';

/**
 * Authentic vector brand marks for search engines — zero letter-square placeholders.
 */
export const SearchEngineIcon: React.FC<{ engine: SearchEngineId; className?: string }> = ({
  engine,
  className = 'w-4 h-4',
}) => {
  switch (engine) {
    case 'google':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            fill="#4285F4"
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09Z"
          />
          <path
            fill="#34A853"
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23Z"
          />
          <path
            fill="#FBBC05"
            d="M5.84 14.09A6.97 6.97 0 0 1 5.48 12c0-.72.13-1.43.36-2.09V7.07H2.18A11 11 0 0 0 1 12c0 1.77.42 3.45 1.18 4.93l3.66-2.84Z"
          />
          <path
            fill="#EA4335"
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53Z"
          />
        </svg>
      );

    case 'bing':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            fill="#008373"
            d="M5.4 2.5 9.8 4v11.6l6.2-3.6-2.8-1.3-1.8-4.4 9 3.2v4.6l-10.6 6.1-4.4-2.4V2.5Z"
          />
        </svg>
      );

    case 'duckduckgo':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="10.5" fill="#DE5833" />
          <path
            fill="#FFFFFF"
            d="M9.6 6.6c2.6-.7 5.2.9 5.7 3.7.3 1.7-.1 3.7-.7 5.3-.5 1.3-1.8 2.1-3.3 2.1-1.9 0-3.4-1.3-3.6-3.1-.3-2.5.1-7.4 1.9-8Z"
          />
          <ellipse cx="14.5" cy="12.6" rx="3.1" ry="1.25" fill="#F6C324" />
          <circle cx="10.8" cy="10.3" r="0.9" fill="#1F2937" />
          <circle cx="13.2" cy="10.2" r="0.85" fill="#1F2937" />
          <path fill="#65BC46" d="M9.4 16.7 11.7 15.6 14 16.7 11.7 17.8Z" />
        </svg>
      );

    case 'brave':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            fill="#FB542B"
            d="M12 2 5 4.6 3.5 9.8l2 7.2L12 22l6.5-5 2-7.2L19 4.6 12 2Z"
          />
          <path
            fill="#FFFFFF"
            d="m12 6.2 4 2.1-.8 3.2-1.8 1.2.6 2.1L12 16.3l-2-1.5.6-2.1-1.8-1.2L8 8.3l4-2.1Z"
          />
        </svg>
      );

    case 'yahoo':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="5" fill="#6001D2" />
          <path
            fill="#FFFFFF"
            d="m6.5 7.5 3.6 6.2v3.8h2.2v-3.8L16 7.5h-2.5l-2.3 4.2-2.2-4.2H6.5Zm10.7 1.2-1.1 5.1h1.7l1.2-5.1h-1.8Zm-1.2 6.4a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2Z"
          />
        </svg>
      );

    case 'custom':
    default:
      return <Globe className={className} style={{ color: 'var(--ts-accent)' }} />;
  }
};
