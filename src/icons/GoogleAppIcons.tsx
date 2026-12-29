import React, { memo } from 'react';

interface GoogleAppIconProps {
  appId: string;
  className?: string;
}

/**
 * Bundled authentic multicolor SVG icons for all 27 Google applications.
 * Zero network fetches, zero emoji icons, zero artificial letter squares.
 * Preserves authentic Google brand colors across light, dark, image, and video themes.
 */
export const GoogleAppIcon: React.FC<GoogleAppIconProps> = memo(({ appId, className = 'w-7 h-7' }) => {
  switch (appId) {
    case 'account':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="10.2" fill="none" stroke="#4285F4" strokeWidth="2.1" strokeDasharray="16 48" strokeDashoffset="0" />
          <circle cx="12" cy="12" r="10.2" fill="none" stroke="#EA4335" strokeWidth="2.1" strokeDasharray="16 48" strokeDashoffset="-16" />
          <circle cx="12" cy="12" r="10.2" fill="none" stroke="#FBBC05" strokeWidth="2.1" strokeDasharray="16 48" strokeDashoffset="-32" />
          <circle cx="12" cy="12" r="10.2" fill="none" stroke="#34A853" strokeWidth="2.1" strokeDasharray="16.5 48" strokeDashoffset="-48" />
          <circle cx="12" cy="9.4" r="3" fill="#4285F4" />
          <path d="M6.8 17.6a5.8 5.8 0 0 1 10.4 0" fill="#4285F4" />
        </svg>
      );

    case 'search':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09Z" />
          <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23Z" />
          <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62Z" />
          <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53Z" />
        </svg>
      );

    case 'gmail':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path fill="#4285F4" d="M2 7.2V18a2 2 0 0 0 2 2h2.5v-8.5L2 7.2Z" />
          <path fill="#34A853" d="M22 7.2V18a2 2 0 0 1-2 2h-2.5v-8.5L22 7.2Z" />
          <path fill="#FBBC05" d="M17.5 11.5V6l3-2.3A1.5 1.5 0 0 1 22 5v2.2l-4.5 4.3Z" />
          <path fill="#EA4335" d="M6.5 11.5V6L12 10.2 17.5 6v5.5L12 15.7l-5.5-4.2Z" />
          <path fill="#C5221F" d="M2 7.2V5a1.5 1.5 0 0 1 2.4-1.2L6.5 6v5.5L2 7.2Z" />
        </svg>
      );

    case 'drive':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path fill="#0066DA" d="M4.2 19.6 7.9 13.2h12.6l-3.7 6.4H4.2Z" />
          <path fill="#00AC47" d="M1.5 14.9 8.2 3.4l3.7 6.4-6.7 11.5L1.5 14.9Z" />
          <path fill="#FFBA00" d="M15.8 3.4H8.2l6.7 11.5h7.6L15.8 3.4Z" />
          <path fill="#00832D" d="M7.9 13.2 4.2 19.6l-2.7-4.7 3.7-6.4 2.7 4.7Z" opacity="0.25" />
        </svg>
      );

    case 'docs':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path fill="#4285F4" d="M6 2h8.5L20 7.5V20a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z" />
          <path fill="#1967D2" d="M14.5 2V7.5H20L14.5 2Z" />
          <rect x="7.5" y="10.5" width="9" height="1.5" rx="0.75" fill="#FFFFFF" />
          <rect x="7.5" y="13.5" width="9" height="1.5" rx="0.75" fill="#FFFFFF" />
          <rect x="7.5" y="16.5" width="6" height="1.5" rx="0.75" fill="#FFFFFF" />
        </svg>
      );

    case 'sheets':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path fill="#34A853" d="M6 2h8.5L20 7.5V20a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z" />
          <path fill="#188038" d="M14.5 2V7.5H20L14.5 2Z" />
          <rect x="7.2" y="10.5" width="9.6" height="7.6" rx="1" fill="none" stroke="#FFFFFF" strokeWidth="1.4" />
          <line x1="7.2" y1="14.3" x2="16.8" y2="14.3" stroke="#FFFFFF" strokeWidth="1.3" />
          <line x1="11.4" y1="10.5" x2="11.4" y2="18.1" stroke="#FFFFFF" strokeWidth="1.3" />
        </svg>
      );

    case 'slides':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path fill="#FBBC04" d="M6 2h8.5L20 7.5V20a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z" />
          <path fill="#F29900" d="M14.5 2V7.5H20L14.5 2Z" />
          <rect x="7" y="10.5" width="10" height="7.2" rx="1.1" fill="#FFFFFF" />
          <rect x="8.8" y="12.2" width="6.4" height="3.8" rx="0.5" fill="#FBBC04" />
        </svg>
      );

    case 'forms':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path fill="#7B1FA2" d="M6 2h8.5L20 7.5V20a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z" />
          <path fill="#4A148C" d="M14.5 2V7.5H20L14.5 2Z" />
          <circle cx="8.2" cy="11.2" r="1" fill="#FFFFFF" />
          <rect x="10.5" y="10.5" width="6.2" height="1.4" rx="0.7" fill="#FFFFFF" />
          <circle cx="8.2" cy="14.4" r="1" fill="#FFFFFF" />
          <rect x="10.5" y="13.7" width="6.2" height="1.4" rx="0.7" fill="#FFFFFF" />
          <circle cx="8.2" cy="17.6" r="1" fill="#FFFFFF" />
          <rect x="10.5" y="16.9" width="4.4" height="1.4" rx="0.7" fill="#FFFFFF" />
        </svg>
      );

    case 'calendar':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="3.5" fill="#4285F4" />
          <rect x="6.5" y="7" width="11" height="10.5" rx="1.5" fill="#FFFFFF" />
          <path fill="#EA4335" d="M17.5 17.5h3.5v-3.5l-3.5 3.5Z" />
          <path fill="#FBBC05" d="M17.5 3H21v11h-3.5V3Z" />
          <path fill="#34A853" d="M6.5 17.5h11V21h-11v-3.5Z" />
          <text x="12" y="15" textAnchor="middle" fontSize="8" fontWeight="800" fill="#1A73E8" fontFamily="sans-serif">
            31
          </text>
        </svg>
      );

    case 'photos':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path fill="#EA4335" d="M12 12H6.5A4.5 4.5 0 0 1 11 7.5H12V12Z" />
          <path fill="#FBBC04" d="M12 12V6.5A4.5 4.5 0 0 1 16.5 11V12H12Z" />
          <path fill="#34A853" d="M12 12h5.5A4.5 4.5 0 0 1 13 16.5H12V12Z" />
          <path fill="#4285F4" d="M12 12v5.5A4.5 4.5 0 0 1 7.5 13V12H12Z" />
          <path fill="#EA4335" d="M12 2.5a4.8 4.8 0 0 0-4.8 4.8V12h4.8V2.5Z" opacity="0.92" />
          <path fill="#FBBC04" d="M21.5 12a4.8 4.8 0 0 0-4.8-4.8H12V12h9.5Z" opacity="0.92" />
          <path fill="#34A853" d="M12 21.5a4.8 4.8 0 0 0 4.8-4.8V12H12v9.5Z" opacity="0.92" />
          <path fill="#4285F4" d="M2.5 12a4.8 4.8 0 0 0 4.8 4.8H12V12H2.5Z" opacity="0.92" />
        </svg>
      );

    case 'maps':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path fill="#34A853" d="M12 2a7 7 0 0 0-7 7c0 4.8 5.5 11.2 6.4 12.2a.8.8 0 0 0 1.2 0C13.5 20.2 19 13.8 19 9a7 7 0 0 0-7-7Z" />
          <path fill="#4285F4" d="M12 2a7 7 0 0 0-6.5 4.4L12 11.6 17.2 4.3A7 7 0 0 0 12 2Z" />
          <path fill="#EA4335" d="M5.5 6.4A7 7 0 0 0 5 9c0 2.3 1.3 5 2.9 7.3L12 11.6 5.5 6.4Z" />
          <path fill="#FBBC05" d="M17.2 4.3 12 11.6l4.1 4.7C17.7 14 19 11.3 19 9a7 7 0 0 0-1.8-4.7Z" />
          <circle cx="12" cy="9" r="2.7" fill="#FFFFFF" />
        </svg>
      );

    case 'meet':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path fill="#00832D" d="M14 12v6.5h2a2 2 0 0 0 2-2v-1.2l4 3.2V5.5l-4 3.2V7.5a2 2 0 0 0-2-2h-2V12Z" />
          <path fill="#0066DA" d="M2 15.5v1a2 2 0 0 0 2 2h3.5V15H2v.5Z" />
          <path fill="#EA4335" d="M7.5 5.5H4a2 2 0 0 0-2 2V9h5.5V5.5Z" />
          <path fill="#FFBA00" d="M14 5.5H7.5V9H14V5.5Z" />
          <path fill="#00AC47" d="M7.5 15v3.5H14V15H7.5Z" />
          <path fill="#2684FC" d="M2 9h5.5v6H2V9Z" />
          <rect x="7.5" y="9" width="6.5" height="6" fill="#FFFFFF" />
        </svg>
      );

    case 'gemini':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="ts-ga-gem" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#4E86F7" />
              <stop offset="52%" stopColor="#9B72CB" />
              <stop offset="100%" stopColor="#D96570" />
            </linearGradient>
          </defs>
          <path
            fill="url(#ts-ga-gem)"
            d="M12 2c.6 5.2 4.8 9.4 10 10-5.2.6-9.4 4.8-10 10-.6-5.2-4.8-9.4-10-10 5.2-.6 9.4-4.8 10-10Z"
          />
        </svg>
      );

    case 'translate':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="2.5" y="3" width="12.5" height="12.5" rx="2.2" fill="#4285F4" />
          <rect x="9" y="8.5" width="12.5" height="12.5" rx="2.2" fill="#E8EAED" stroke="#DADCE0" strokeWidth="0.6" />
          <path fill="#FFFFFF" d="M8.7 6.3 6.2 12.6h1.4l.5-1.4h2.5l.5 1.4h1.4L10 6.3H8.7Zm-.1 3.7.75-2.1.75 2.1H8.6Z" />
          <path fill="#3C4043" d="M15.2 11.4v1.1h3.2v1h-1a5.4 5.4 0 0 1-1.3 2.4c.5.5 1.1.9 1.9 1.1l-.5 1a5.5 5.5 0 0 1-2.1-1.3 6 6 0 0 1-2.2 1.3l-.5-1a4.7 4.7 0 0 0 1.9-1.1 5 5 0 0 1-1-1.6h1.1c.2.4.4.7.7 1 .4-.4.7-.9.9-1.8H12v-1h2.2v-1.1h1Z" />
        </svg>
      );

    case 'keep':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="3" y="2.5" width="18" height="19" rx="3" fill="#FBBC04" />
          <path fill="#F29900" d="M15.5 21.5 21 16h-5.5v5.5Z" />
          <path
            fill="#FFFFFF"
            d="M12 6.6a3.9 3.9 0 0 0-2.2 7.1V15a.8.8 0 0 0 .8.8h2.8a.8.8 0 0 0 .8-.8v-1.3A3.9 3.9 0 0 0 12 6.6Zm-1.4 10.2h2.8v1.1a1.4 1.4 0 0 1-2.8 0v-1.1Z"
          />
        </svg>
      );

    case 'contacts':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="9.8" fill="#1A73E8" />
          <circle cx="12" cy="9.2" r="3.2" fill="#FFFFFF" />
          <path fill="#FFFFFF" d="M6.4 18a6.2 6.2 0 0 1 11.2 0 9.6 9.6 0 0 1-11.2 0Z" />
        </svg>
      );

    case 'news':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="3" y="3.5" width="18" height="17" rx="2.5" fill="#4285F4" />
          <rect x="3" y="3.5" width="18" height="5" rx="2" fill="#1967D2" />
          <rect x="5.5" y="10.2" width="5.8" height="4.2" rx="0.8" fill="#EA4335" />
          <rect x="12.8" y="10.4" width="5.7" height="1.4" rx="0.7" fill="#FFFFFF" />
          <rect x="12.8" y="13" width="5.7" height="1.4" rx="0.7" fill="#FBBC04" />
          <rect x="5.5" y="16.2" width="13" height="1.6" rx="0.8" fill="#34A853" />
        </svg>
      );

    case 'tasks':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="9.5" fill="#4285F4" />
          <path
            d="M7.6 12.2 10.6 15.2 17.4 8.2"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="17.8" cy="7.8" r="1.5" fill="#FBBC04" />
        </svg>
      );

    case 'chat':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path fill="#00AC47" d="M5 4h11a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H9l-4 3.5V6a2 2 0 0 1 2-2Z" />
          <path fill="#00832D" d="M18 9h1a2 2 0 0 1 2 2v8.5L17.5 16H10a2 2 0 0 1-2-2v-1h8a2 2 0 0 0 2-2V9Z" />
          <circle cx="9.2" cy="9.5" r="1.1" fill="#FFFFFF" />
          <circle cx="12.5" cy="9.5" r="1.1" fill="#FFFFFF" />
        </svg>
      );

    case 'earth':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="9.5" fill="#1A73E8" />
          <path fill="#8AB4F8" d="M3.5 9.5c4.5-2.6 10.5-1.4 16.5 2.4a9.6 9.6 0 0 1-1.3 3.2C13.5 11.4 8 10.4 3.1 12.6a9.6 9.6 0 0 1 .4-3.1Z" />
          <path fill="#D2E3FC" d="M5.2 6.2c4.4-1.5 9.6-.4 14.5 2.6a9.6 9.6 0 0 1 1.4 2.4C15.5 7.7 9.8 6.4 4.2 8.2a9.5 9.5 0 0 1 1-2Z" />
          <path fill="#34A853" d="M4.2 15.2c4.2-1.4 8.6-.4 12.8 2.4a9.5 9.5 0 0 1-12.8-2.4Z" />
        </svg>
      );

    case 'books':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="4" y="3" width="15.5" height="18" rx="2.2" fill="#4285F4" />
          <rect x="4" y="3" width="3.5" height="18" rx="1.2" fill="#1967D2" />
          <path fill="#EA4335" d="M13.5 3h3.2v7.2l-1.6-1.3-1.6 1.3V3Z" />
          <rect x="9.5" y="13.5" width="7.2" height="1.5" rx="0.75" fill="#FFFFFF" opacity="0.9" />
          <rect x="9.5" y="16.5" width="5" height="1.5" rx="0.75" fill="#FFFFFF" opacity="0.75" />
        </svg>
      );

    case 'finance':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="2.5" y="3.5" width="19" height="17" rx="3" fill="#E8F0FE" />
          <path
            d="M5 15.8 9.2 11.6 12.4 14.2 18.8 7.8"
            fill="none"
            stroke="#34A853"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M14.8 7.8h4v4" fill="none" stroke="#34A853" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="9.2" cy="11.6" r="1.4" fill="#4285F4" />
          <circle cx="12.4" cy="14.2" r="1.4" fill="#FBBC04" />
        </svg>
      );

    case 'classroom':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="2.5" y="3.5" width="19" height="17" rx="2.5" fill="#FBBC04" />
          <rect x="4.3" y="5.3" width="15.4" height="13.4" rx="1.2" fill="#0F9D58" />
          <circle cx="12" cy="10.2" r="2.2" fill="#FFFFFF" />
          <path fill="#FFFFFF" d="M8.4 16.2a3.6 3.6 0 0 1 7.2 0H8.4Z" />
          <rect x="13.5" y="17.2" width="4.2" height="1.2" rx="0.5" fill="#E8F5E9" />
        </svg>
      );

    case 'sites':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path fill="#5C6BC0" d="M6 2h8.5L20 7.5V20a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z" />
          <path fill="#3949AB" d="M14.5 2V7.5H20L14.5 2Z" />
          <rect x="7.2" y="10" width="9.6" height="2.4" rx="0.6" fill="#FFFFFF" />
          <rect x="7.2" y="13.8" width="5.4" height="4.4" rx="0.6" fill="#FFFFFF" />
          <rect x="13.8" y="13.8" width="3" height="4.4" rx="0.6" fill="#C5CAE9" />
        </svg>
      );

    case 'vids':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path fill="#7E57C2" d="M6 2h8.5L20 7.5V20a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z" />
          <path fill="#512DA8" d="M14.5 2V7.5H20L14.5 2Z" />
          <rect x="7.2" y="10.2" width="9.6" height="7.4" rx="1.4" fill="#FFFFFF" />
          <path fill="#7E57C2" d="M10.7 12v3.8l3.4-1.9-3.4-1.9Z" />
        </svg>
      );

    case 'youtube':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            fill="#FF0000"
            d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.6A3 3 0 0 0 .5 6.2 31.4 31.4 0 0 0 0 12a31.4 31.4 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 0 0 2.1-2.1c.4-1.9.5-3.8.5-5.8s-.1-3.9-.5-5.8Z"
          />
          <path fill="#FFFFFF" d="M9.75 15.5V8.5L16 12l-6.25 3.5Z" />
        </svg>
      );

    case 'youtube-music':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="10" fill="#FF0000" />
          <circle cx="12" cy="12" r="6.3" fill="none" stroke="#FFFFFF" strokeWidth="1.2" />
          <path fill="#FFFFFF" d="M10.1 15.1V8.9L15.6 12l-5.5 3.1Z" />
        </svg>
      );

    default:
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="9" fill="#4285F4" />
          <circle cx="12" cy="12" r="4" fill="#FFFFFF" />
        </svg>
      );
  }
});

GoogleAppIcon.displayName = 'GoogleAppIcon';
