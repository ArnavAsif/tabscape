export interface GoogleAppDefinition {
  id: string;
  name: string;
  shortName: string;
  url: string;
  category: 'core' | 'workspace' | 'media' | 'utility';
  /** Services that may require an eligible Google Workspace plan */
  workspaceNote?: string;
  keywords: string[];
}

export const DEFAULT_GOOGLE_FAVORITE_IDS: string[] = [
  'gmail',
  'drive',
  'docs',
  'sheets',
  'calendar',
  'gemini',
  'maps',
  'photos',
];

/**
 * Verified official Google web application destinations.
 * Every link opens the official Google service directly using the user's existing browser session.
 */
export const GOOGLE_APPS_CATALOG: GoogleAppDefinition[] = [
  {
    id: 'account',
    name: 'Google Account',
    shortName: 'Account',
    url: 'https://myaccount.google.com',
    category: 'core',
    keywords: ['profile', 'security', 'privacy', 'myaccount'],
  },
  {
    id: 'search',
    name: 'Google Search',
    shortName: 'Search',
    url: 'https://www.google.com',
    category: 'core',
    keywords: ['web', 'google', 'find'],
  },
  {
    id: 'gmail',
    name: 'Gmail',
    shortName: 'Gmail',
    url: 'https://mail.google.com',
    category: 'core',
    keywords: ['email', 'inbox', 'mail'],
  },
  {
    id: 'drive',
    name: 'Google Drive',
    shortName: 'Drive',
    url: 'https://drive.google.com',
    category: 'workspace',
    keywords: ['cloud', 'files', 'storage'],
  },
  {
    id: 'docs',
    name: 'Google Docs',
    shortName: 'Docs',
    url: 'https://docs.google.com/document',
    category: 'workspace',
    keywords: ['documents', 'writing', 'word'],
  },
  {
    id: 'sheets',
    name: 'Google Sheets',
    shortName: 'Sheets',
    url: 'https://docs.google.com/spreadsheets',
    category: 'workspace',
    keywords: ['spreadsheets', 'excel', 'tables'],
  },
  {
    id: 'slides',
    name: 'Google Slides',
    shortName: 'Slides',
    url: 'https://docs.google.com/presentation',
    category: 'workspace',
    keywords: ['presentations', 'decks', 'powerpoint'],
  },
  {
    id: 'forms',
    name: 'Google Forms',
    shortName: 'Forms',
    url: 'https://docs.google.com/forms',
    category: 'workspace',
    keywords: ['surveys', 'quizzes', 'polls'],
  },
  {
    id: 'calendar',
    name: 'Google Calendar',
    shortName: 'Calendar',
    url: 'https://calendar.google.com',
    category: 'workspace',
    keywords: ['schedule', 'events', 'meetings'],
  },
  {
    id: 'photos',
    name: 'Google Photos',
    shortName: 'Photos',
    url: 'https://photos.google.com',
    category: 'media',
    keywords: ['gallery', 'pictures', 'images', 'albums'],
  },
  {
    id: 'maps',
    name: 'Google Maps',
    shortName: 'Maps',
    url: 'https://maps.google.com',
    category: 'utility',
    keywords: ['navigation', 'directions', 'places', 'location'],
  },
  {
    id: 'meet',
    name: 'Google Meet',
    shortName: 'Meet',
    url: 'https://meet.google.com',
    category: 'workspace',
    keywords: ['video', 'call', 'conference'],
  },
  {
    id: 'gemini',
    name: 'Google Gemini',
    shortName: 'Gemini',
    url: 'https://gemini.google.com',
    category: 'core',
    keywords: ['ai', 'assistant', 'chat'],
  },
  {
    id: 'translate',
    name: 'Google Translate',
    shortName: 'Translate',
    url: 'https://translate.google.com',
    category: 'utility',
    keywords: ['languages', 'dictionary'],
  },
  {
    id: 'keep',
    name: 'Google Keep',
    shortName: 'Keep',
    url: 'https://keep.google.com',
    category: 'workspace',
    keywords: ['notes', 'lists', 'reminders'],
  },
  {
    id: 'contacts',
    name: 'Google Contacts',
    shortName: 'Contacts',
    url: 'https://contacts.google.com',
    category: 'utility',
    keywords: ['people', 'address book', 'phone'],
  },
  {
    id: 'news',
    name: 'Google News',
    shortName: 'News',
    url: 'https://news.google.com',
    category: 'media',
    keywords: ['headlines', 'articles', 'world'],
  },
  {
    id: 'tasks',
    name: 'Google Tasks',
    shortName: 'Tasks',
    url: 'https://tasks.google.com',
    category: 'workspace',
    keywords: ['todo', 'checklist'],
  },
  {
    id: 'chat',
    name: 'Google Chat',
    shortName: 'Chat',
    url: 'https://chat.google.com',
    category: 'workspace',
    workspaceNote: 'Requires Google Chat enabled on account',
    keywords: ['messaging', 'spaces', 'team'],
  },
  {
    id: 'earth',
    name: 'Google Earth',
    shortName: 'Earth',
    url: 'https://earth.google.com/web',
    category: 'utility',
    keywords: ['globe', 'satellite', '3d maps'],
  },
  {
    id: 'books',
    name: 'Google Books',
    shortName: 'Books',
    url: 'https://books.google.com',
    category: 'media',
    keywords: ['reading', 'library', 'ebooks'],
  },
  {
    id: 'finance',
    name: 'Google Finance',
    shortName: 'Finance',
    url: 'https://www.google.com/finance',
    category: 'utility',
    keywords: ['stocks', 'markets', 'investing'],
  },
  {
    id: 'classroom',
    name: 'Google Classroom',
    shortName: 'Classroom',
    url: 'https://classroom.google.com',
    category: 'workspace',
    keywords: ['education', 'courses', 'school'],
  },
  {
    id: 'sites',
    name: 'Google Sites',
    shortName: 'Sites',
    url: 'https://sites.google.com',
    category: 'workspace',
    keywords: ['website', 'builder', 'pages'],
  },
  {
    id: 'vids',
    name: 'Google Vids',
    shortName: 'Vids',
    url: 'https://docs.google.com/videos',
    category: 'workspace',
    workspaceNote: 'Requires an eligible Google Workspace plan',
    keywords: ['video', 'editor', 'workspace'],
  },
  {
    id: 'youtube',
    name: 'YouTube',
    shortName: 'YouTube',
    url: 'https://www.youtube.com',
    category: 'media',
    keywords: ['video', 'watch', 'streaming'],
  },
  {
    id: 'youtube-music',
    name: 'YouTube Music',
    shortName: 'YT Music',
    url: 'https://music.youtube.com',
    category: 'media',
    keywords: ['music', 'audio', 'songs', 'playlists'],
  },
];

export const GOOGLE_APPS_BY_ID: Record<string, GoogleAppDefinition> = Object.fromEntries(
  GOOGLE_APPS_CATALOG.map((app) => [app.id, app])
);
