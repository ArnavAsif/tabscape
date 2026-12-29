import React from 'react';

export interface BrandIconMeta {
  key: string;
  name: string;
  domains: string[];
  /** Optional subtle surface tint when rendered inside an icon tile */
  tileBgLight: string;
  tileBgDark: string;
  /** True when the brand mark is monochrome dark/light and should adapt to tile surface */
  isMonochrome?: boolean;
  render: (props: { className?: string; monochromeColor?: string }) => React.ReactNode;
}

/**
 * Handcrafted, optically balanced vector brand icons for 24+ widely used applications.
 * Preserves authentic brand colors and proportions — zero letter badges or emoji substitutes.
 */
export const BRAND_ICONS: BrandIconMeta[] = [
  {
    key: 'youtube',
    name: 'YouTube',
    domains: ['youtube.com', 'youtu.be'],
    tileBgLight: '#FFF1F1',
    tileBgDark: '#2C181A',
    render: ({ className }) => (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <path
          fill="#FF0000"
          d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.6A3 3 0 0 0 .5 6.2 31.4 31.4 0 0 0 0 12a31.4 31.4 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 0 0 2.1-2.1c.4-1.9.5-3.8.5-5.8s-.1-3.9-.5-5.8Z"
        />
        <path fill="#FFFFFF" d="M9.75 15.5V8.5L16 12l-6.25 3.5Z" />
      </svg>
    ),
  },
  {
    key: 'gmail',
    name: 'Gmail',
    domains: ['mail.google.com', 'gmail.com'],
    tileBgLight: '#FFFFFF',
    tileBgDark: '#252630',
    render: ({ className }) => (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <path fill="#4285F4" d="M2 7.2V18a2 2 0 0 0 2 2h2.5v-8.5L2 7.2Z" />
        <path fill="#34A853" d="M22 7.2V18a2 2 0 0 1-2 2h-2.5v-8.5L22 7.2Z" />
        <path fill="#FBBC05" d="M17.5 11.5V6l3-2.3A1.5 1.5 0 0 1 22 5v2.2l-4.5 4.3Z" />
        <path fill="#EA4335" d="M6.5 11.5V6L12 10.2 17.5 6v5.5L12 15.7l-5.5-4.2Z" />
        <path fill="#C5221F" d="M2 7.2V5a1.5 1.5 0 0 1 2.4-1.2L6.5 6v5.5L2 7.2Z" />
      </svg>
    ),
  },
  {
    key: 'gdrive',
    name: 'Google Drive',
    domains: ['drive.google.com'],
    tileBgLight: '#FFFFFF',
    tileBgDark: '#232732',
    render: ({ className }) => (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <path fill="#0066DA" d="M4.2 19.6 7.9 13.2h12.6l-3.7 6.4H4.2Z" />
        <path fill="#00AC47" d="M1.5 14.9 8.2 3.4l3.7 6.4-6.7 11.5L1.5 14.9Z" />
        <path fill="#FFBA00" d="M15.8 3.4H8.2l6.7 11.5h7.6L15.8 3.4Z" />
        <path fill="#00832D" d="M7.9 13.2 4.2 19.6l-2.7-4.7 3.7-6.4 2.7 4.7Z" opacity="0.25" />
      </svg>
    ),
  },
  {
    key: 'gcalendar',
    name: 'Google Calendar',
    domains: ['calendar.google.com'],
    tileBgLight: '#FFFFFF',
    tileBgDark: '#232732',
    render: ({ className }) => (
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
    ),
  },
  {
    key: 'gmaps',
    name: 'Google Maps',
    domains: ['maps.google.com'],
    tileBgLight: '#FFFFFF',
    tileBgDark: '#222831',
    render: ({ className }) => (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <path fill="#34A853" d="M12 2a7 7 0 0 0-7 7c0 4.8 5.5 11.2 6.4 12.2a.8.8 0 0 0 1.2 0C13.5 20.2 19 13.8 19 9a7 7 0 0 0-7-7Z" />
        <path fill="#4285F4" d="M12 2a7 7 0 0 0-6.5 4.4L12 11.6 17.2 4.3A7 7 0 0 0 12 2Z" />
        <path fill="#EA4335" d="M5.5 6.4A7 7 0 0 0 5 9c0 2.3 1.3 5 2.9 7.3L12 11.6 5.5 6.4Z" />
        <path fill="#FBBC05" d="M17.2 4.3 12 11.6l4.1 4.7C17.7 14 19 11.3 19 9a7 7 0 0 0-1.8-4.7Z" />
        <circle cx="12" cy="9" r="2.7" fill="#FFFFFF" />
      </svg>
    ),
  },
  {
    key: 'github',
    name: 'GitHub',
    domains: ['github.com'],
    tileBgLight: '#F3F4F6',
    tileBgDark: '#242936',
    isMonochrome: true,
    render: ({ className, monochromeColor = '#181717' }) => (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <path
          fill={monochromeColor}
          fillRule="evenodd"
          clipRule="evenodd"
          d="M12 2C6.47 2 2 6.59 2 12.25c0 4.53 2.87 8.37 6.84 9.73.5.09.68-.22.68-.49 0-.24-.01-.88-.01-1.73-2.78.62-3.37-1.37-3.37-1.37-.45-1.18-1.11-1.5-1.11-1.5-.91-.64.07-.63.07-.63 1 .07 1.53 1.06 1.53 1.06.89 1.56 2.34 1.11 2.91.85.09-.66.35-1.11.63-1.37-2.22-.26-4.56-1.14-4.56-5.07 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.3.1-2.71 0 0 .84-.28 2.75 1.05A9.3 9.3 0 0 1 12 6.84c.85 0 1.71.12 2.51.35 1.91-1.33 2.75-1.05 2.75-1.05.55 1.41.2 2.45.1 2.71.64.72 1.03 1.63 1.03 2.75 0 3.94-2.34 4.81-4.57 5.06.36.32.68.94.68 1.9 0 1.37-.01 2.48-.01 2.82 0 .27.18.59.69.49A10.22 10.22 0 0 0 22 12.25C22 6.59 17.52 2 12 2Z"
        />
      </svg>
    ),
  },
  {
    key: 'figma',
    name: 'Figma',
    domains: ['figma.com'],
    tileBgLight: '#F7F3FF',
    tileBgDark: '#231F30',
    render: ({ className }) => (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <path fill="#F24E1E" d="M8.5 2h3.5v6.5H8.5a3.25 3.25 0 0 1 0-6.5Z" />
        <path fill="#FF7262" d="M12 2h3.5a3.25 3.25 0 0 1 0 6.5H12V2Z" />
        <path fill="#A259FF" d="M8.5 8.5H12V15H8.5a3.25 3.25 0 1 1 0-6.5Z" />
        <circle cx="15.25" cy="11.75" r="3.25" fill="#1ABCFE" />
        <path fill="#0ACF83" d="M8.5 15H12v3.25A3.25 3.25 0 1 1 8.5 15Z" />
      </svg>
    ),
  },
  {
    key: 'notion',
    name: 'Notion',
    domains: ['notion.so', 'notion.site'],
    tileBgLight: '#F7F6F3',
    tileBgDark: '#24252C',
    isMonochrome: true,
    render: ({ className, monochromeColor = '#191919' }) => (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <path
          fill={monochromeColor}
          d="M4.5 4.2 15.8 3.2c1-.1 1.3.1 2 .6l2.6 1.8c.4.3.6.5.6 1v12.8c0 .8-.3 1.3-1.2 1.4l-12.5.8c-.8.1-1.3-.1-1.7-.6L3.2 18c-.4-.5-.5-.9-.5-1.5V5.6c0-.8.4-1.3 1.8-1.4Zm2.4 3.4v10.2h2V10.7l5.2 7.1h2.2V7.6h-2v6.6l-4.9-6.6H6.9Z"
        />
      </svg>
    ),
  },
  {
    key: 'chatgpt',
    name: 'ChatGPT',
    domains: ['chatgpt.com', 'chat.openai.com', 'openai.com'],
    tileBgLight: '#ECFBF6',
    tileBgDark: '#142925',
    render: ({ className }) => (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <path
          fill="#10A37F"
          d="M21.2 10.1a5.2 5.2 0 0 0-.4-4.3 5.3 5.3 0 0 0-5.7-2.5A5.2 5.2 0 0 0 11.2 1.5a5.3 5.3 0 0 0-5 3.7 5.2 5.2 0 0 0-3.5 2.5 5.3 5.3 0 0 0 .6 6.2 5.2 5.2 0 0 0 .4 4.3 5.3 5.3 0 0 0 5.7 2.5 5.2 5.2 0 0 0 3.9 1.8 5.3 5.3 0 0 0 5-3.7 5.2 5.2 0 0 0 3.5-2.5 5.3 5.3 0 0 0-.6-6.2ZM13.3 20.6a3.9 3.9 0 0 1-2.5-.9l.1-.1 4.2-2.4a.7.7 0 0 0 .3-.6v-5.9l1.8 1v4.9a3.9 3.9 0 0 1-3.9 4Zm-8.4-3.6a3.9 3.9 0 0 1-.5-2.6l.1.1 4.2 2.4a.7.7 0 0 0 .7 0l5.1-3v2.1l-4.2 2.4a3.9 3.9 0 0 1-5.4-1.4Zm-1.1-9a3.9 3.9 0 0 1 2-1.7v5a.7.7 0 0 0 .3.6l5.1 2.9-1.8 1-4.2-2.4a3.9 3.9 0 0 1-1.4-5.4Zm14.5 3.4-5.1-3 1.8-1 4.2 2.4a3.9 3.9 0 0 1-.6 7.1v-5a.7.7 0 0 0-.3-.5Zm1.7-2.6-.1-.1-4.2-2.4a.7.7 0 0 0-.7 0l-5.1 3V7.2l4.2-2.4a3.9 3.9 0 0 1 6 4Zm-11 3.6-1.8-1V6.5a3.9 3.9 0 0 1 6.4-3l-.1.1-4.2 2.4a.7.7 0 0 0-.3.6v5.8Zm1-2.1 2.3-1.3 2.3 1.3v2.6l-2.3 1.3-2.3-1.3v-2.6Z"
        />
      </svg>
    ),
  },
  {
    key: 'claude',
    name: 'Claude',
    domains: ['claude.ai', 'anthropic.com'],
    tileBgLight: '#FFF3EC',
    tileBgDark: '#2C201B',
    render: ({ className }) => (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <g stroke="#D97757" strokeWidth="2.1" strokeLinecap="round">
          <line x1="12" y1="3" x2="12" y2="21" />
          <line x1="3.5" y1="9.2" x2="20.5" y2="14.8" />
          <line x1="3.5" y1="14.8" x2="20.5" y2="9.2" />
          <line x1="6.4" y1="4.8" x2="17.6" y2="19.2" />
          <line x1="17.6" y1="4.8" x2="6.4" y2="19.2" />
        </g>
      </svg>
    ),
  },
  {
    key: 'gemini',
    name: 'Gemini',
    domains: ['gemini.google.com'],
    tileBgLight: '#EFF4FF',
    tileBgDark: '#1A233A',
    render: ({ className }) => (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <defs>
          <linearGradient id="ts-gem-g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#4E86F7" />
            <stop offset="52%" stopColor="#9B72CB" />
            <stop offset="100%" stopColor="#D96570" />
          </linearGradient>
        </defs>
        <path
          fill="url(#ts-gem-g)"
          d="M12 2c.6 5.2 4.8 9.4 10 10-5.2.6-9.4 4.8-10 10-.6-5.2-4.8-9.4-10-10 5.2-.6 9.4-4.8 10-10Z"
        />
      </svg>
    ),
  },
  {
    key: 'facebook',
    name: 'Facebook',
    domains: ['facebook.com', 'fb.com'],
    tileBgLight: '#EEF5FF',
    tileBgDark: '#182438',
    render: ({ className }) => (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <circle cx="12" cy="12" r="10" fill="#1877F2" />
        <path
          fill="#FFFFFF"
          d="M15.4 12.8 15.9 10h-2.7V8.2c0-.8.4-1.5 1.6-1.5H16V4.2s-1.1-.2-2.2-.2c-2.3 0-3.8 1.4-3.8 3.9V10H7.5v2.8H10v7.1a10 10 0 0 0 3.2 0v-7.1h2.2Z"
        />
      </svg>
    ),
  },
  {
    key: 'instagram',
    name: 'Instagram',
    domains: ['instagram.com'],
    tileBgLight: '#FFF0F6',
    tileBgDark: '#2C1B26',
    render: ({ className }) => (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <defs>
          <radialGradient id="ts-ig-g" cx="30%" cy="107%" r="150%">
            <stop offset="0%" stopColor="#FDF497" />
            <stop offset="10%" stopColor="#FDF497" />
            <stop offset="45%" stopColor="#FD5949" />
            <stop offset="65%" stopColor="#D6249F" />
            <stop offset="95%" stopColor="#285AEB" />
          </radialGradient>
        </defs>
        <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" fill="url(#ts-ig-g)" />
        <rect x="6.5" y="6.5" width="11" height="11" rx="3.2" fill="none" stroke="#FFFFFF" strokeWidth="1.8" />
        <circle cx="12" cy="12" r="2.7" fill="none" stroke="#FFFFFF" strokeWidth="1.8" />
        <circle cx="15.8" cy="8.2" r="1" fill="#FFFFFF" />
      </svg>
    ),
  },
  {
    key: 'linkedin',
    name: 'LinkedIn',
    domains: ['linkedin.com'],
    tileBgLight: '#EEF6FF',
    tileBgDark: '#172536',
    render: ({ className }) => (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <rect x="2.5" y="2.5" width="19" height="19" rx="4" fill="#0A66C2" />
        <circle cx="7.4" cy="7.5" r="1.4" fill="#FFFFFF" />
        <rect x="6.2" y="10" width="2.4" height="7.8" rx="0.4" fill="#FFFFFF" />
        <path
          fill="#FFFFFF"
          d="M11 10h2.3v1.1c.5-.8 1.5-1.3 2.6-1.3 2.2 0 3.1 1.4 3.1 3.7v4.3h-2.4V14c0-1.1-.4-1.9-1.5-1.9-1.1 0-1.7.7-1.7 1.9v3.8H11V10Z"
        />
      </svg>
    ),
  },
  {
    key: 'spotify',
    name: 'Spotify',
    domains: ['spotify.com', 'open.spotify.com'],
    tileBgLight: '#ECFDF3',
    tileBgDark: '#14291E',
    render: ({ className }) => (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <circle cx="12" cy="12" r="10" fill="#1DB954" />
        <path
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="1.75"
          strokeLinecap="round"
          d="M7.2 9.4c3.2-.9 6.8-.6 9.8 1M7.9 12.6c2.6-.7 5.5-.5 8 .8M8.6 15.6c2-.5 4.2-.3 6.2.6"
        />
      </svg>
    ),
  },
  {
    key: 'discord',
    name: 'Discord',
    domains: ['discord.com', 'discord.gg'],
    tileBgLight: '#F0F1FF',
    tileBgDark: '#1F2138',
    render: ({ className }) => (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <path
          fill="#5865F2"
          d="M19.8 5.4A16.5 16.5 0 0 0 15.7 4l-.2.4c-.1.3-.3.7-.4 1a15.3 15.3 0 0 0-4.6 0c-.1-.4-.3-.7-.4-1L9.9 4a16.5 16.5 0 0 0-4.1 1.4C3.2 9.4 2.5 13.3 2.8 17.1a16.7 16.7 0 0 0 5 2.6l1.1-1.7a10.6 10.6 0 0 1-1.7-.8l.4-.3a11.7 11.7 0 0 0 10.4 0l.4.3c-.5.3-1.1.6-1.7.8l1.1 1.7a16.7 16.7 0 0 0 5-2.6c.4-4.4-.7-8.3-3-11.7ZM9.5 14.8c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2Zm6.6 0c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2Z"
        />
      </svg>
    ),
  },
  {
    key: 'slack',
    name: 'Slack',
    domains: ['slack.com', 'app.slack.com'],
    tileBgLight: '#FFFFFF',
    tileBgDark: '#26202C',
    render: ({ className }) => (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <path fill="#E01E5A" d="M6.2 14.8a2 2 0 1 1-2-2h2v2Zm1 0a2 2 0 1 1 4 0v5a2 2 0 1 1-4 0v-5Z" />
        <path fill="#36C5F0" d="M9.2 6.2a2 2 0 1 1 2-2v2h-2Zm0 1a2 2 0 1 1 0 4h-5a2 2 0 1 1 0-4h5Z" />
        <path fill="#2EB67D" d="M17.8 9.2a2 2 0 1 1 2 2h-2v-2Zm-1 0a2 2 0 1 1-4 0v-5a2 2 0 1 1 4 0v5Z" />
        <path fill="#ECB22E" d="M14.8 17.8a2 2 0 1 1-2 2v-2h2Zm0-1a2 2 0 1 1 0-4h5a2 2 0 1 1 0 4h-5Z" />
      </svg>
    ),
  },
  {
    key: 'vercel',
    name: 'Vercel',
    domains: ['vercel.com'],
    tileBgLight: '#F3F4F6',
    tileBgDark: '#232630',
    isMonochrome: true,
    render: ({ className, monochromeColor = '#111111' }) => (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <path fill={monochromeColor} d="M12 4 21.5 20h-19L12 4Z" />
      </svg>
    ),
  },
  {
    key: 'supabase',
    name: 'Supabase',
    domains: ['supabase.com'],
    tileBgLight: '#ECFDF5',
    tileBgDark: '#132820',
    render: ({ className }) => (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <path fill="#3ECF8E" d="M13.5 21.2c-.5.7-1.6.3-1.6-.6v-7.1h8.4c1 0 1.6 1.2 1 2l-7.8 5.7Z" />
        <path fill="#24B47E" d="M10.5 2.8c.5-.7 1.6-.3 1.6.6v7.1H3.7c-1 0-1.6-1.2-1-2l7.8-5.7Z" />
      </svg>
    ),
  },
  {
    key: 'shopify',
    name: 'Shopify',
    domains: ['shopify.com'],
    tileBgLight: '#F1FAEB',
    tileBgDark: '#1B2917',
    render: ({ className }) => (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <path fill="#95BF47" d="M18.6 6.2 17.5 6c-.2-1.8-1.4-3.3-3.1-3.3-.6 0-1.2.2-1.7.6-.5-.4-1.1-.6-1.7-.6-1.8 0-3.1 1.6-3.3 3.5l-2.3.5L4 19.8l11.8 2 4.2-1.1-1.4-14.5Z" />
        <path fill="#5E8E3E" d="M15.8 21.8 20 20.7 18.6 6.2l-2.8-.2v15.8Z" />
        <path fill="#FFFFFF" d="M13 10.6c-.4-.2-1-.4-1.5-.4-.8 0-1.2.4-1.2.9 0 .5.4.8 1.2 1.2 1.2.5 1.9 1.2 1.9 2.4 0 1.6-1.3 2.6-3.1 2.6-1 0-2-.3-2.6-.8l.5-1.4c.5.4 1.3.7 2 .7.8 0 1.3-.4 1.3-1 0-.5-.4-.9-1.3-1.2-1.2-.5-1.8-1.2-1.8-2.3 0-1.4 1.2-2.5 3-2.5.9 0 1.7.2 2.2.5l-.6 1.3Z" />
      </svg>
    ),
  },
  {
    key: 'trello',
    name: 'Trello',
    domains: ['trello.com'],
    tileBgLight: '#EDF6FF',
    tileBgDark: '#162536',
    render: ({ className }) => (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <rect x="2.5" y="2.5" width="19" height="19" rx="4" fill="#0079BF" />
        <rect x="5.8" y="5.8" width="5.2" height="11.4" rx="1.2" fill="#FFFFFF" />
        <rect x="13" y="5.8" width="5.2" height="7.4" rx="1.2" fill="#FFFFFF" />
      </svg>
    ),
  },
  {
    key: 'reddit',
    name: 'Reddit',
    domains: ['reddit.com'],
    tileBgLight: '#FFF2ED',
    tileBgDark: '#2E1B15',
    render: ({ className }) => (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <circle cx="12" cy="12" r="10" fill="#FF4500" />
        <ellipse cx="12" cy="13.5" rx="5.6" ry="3.9" fill="#FFFFFF" />
        <circle cx="7.2" cy="11.5" r="1.4" fill="#FFFFFF" />
        <circle cx="16.8" cy="11.5" r="1.4" fill="#FFFFFF" />
        <circle cx="10" cy="13" r="0.95" fill="#FF4500" />
        <circle cx="14" cy="13" r="0.95" fill="#FF4500" />
        <path d="M10 15.3c.6.5 1.3.7 2 .7s1.4-.2 2-.7" fill="none" stroke="#FF4500" strokeWidth="1" strokeLinecap="round" />
        <path d="M12 9.6 13.3 6l2.6.6" fill="none" stroke="#FFFFFF" strokeWidth="1.2" strokeLinecap="round" />
        <circle cx="16.6" cy="6.8" r="1.1" fill="#FFFFFF" />
      </svg>
    ),
  },
  {
    key: 'x',
    name: 'X',
    domains: ['x.com', 'twitter.com'],
    tileBgLight: '#F3F4F6',
    tileBgDark: '#22252E',
    isMonochrome: true,
    render: ({ className, monochromeColor = '#0F1419' }) => (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <path
          fill={monochromeColor}
          d="M17.9 3.5h2.9l-6.3 7.2L22 20.5h-5.8l-4.5-5.9-5.2 5.9H3.6l6.8-7.7L3.2 3.5h6l4.1 5.4 4.6-5.4Zm-1 15.3h1.6L8.4 5.1H6.7l10.2 13.7Z"
        />
      </svg>
    ),
  },
  {
    key: 'microsoft',
    name: 'Microsoft 365',
    domains: ['microsoft.com', 'office.com', 'outlook.live.com', 'outlook.office.com', 'teams.microsoft.com', 'onedrive.live.com'],
    tileBgLight: '#F5F7FA',
    tileBgDark: '#222630',
    render: ({ className }) => (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <rect x="3" y="3" width="8.4" height="8.4" rx="1.2" fill="#F25022" />
        <rect x="12.6" y="3" width="8.4" height="8.4" rx="1.2" fill="#7FBA00" />
        <rect x="3" y="12.6" width="8.4" height="8.4" rx="1.2" fill="#00A4EF" />
        <rect x="12.6" y="12.6" width="8.4" height="8.4" rx="1.2" fill="#FFB900" />
      </svg>
    ),
  },
];

export function matchBrandIcon(presetKey?: string, url?: string): BrandIconMeta | null {
  if (presetKey) {
    const exact = BRAND_ICONS.find((b) => b.key === presetKey);
    if (exact) return exact;
  }
  if (url) {
    try {
      const host = new URL(url).hostname.replace(/^www\./, '').toLowerCase();
      for (const b of BRAND_ICONS) {
        if (b.domains.some((d) => host === d || host.endsWith(`.${d}`))) {
          return b;
        }
      }
    } catch {
      // ignore invalid url
    }
  }
  return null;
}
