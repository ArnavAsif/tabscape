import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  Mic,
  MicOff,
  Clock,
  Trash2,
  ArrowRight,
  ChevronDown,
  Command,
  Globe,
} from 'lucide-react';
import type { SearchEngineId } from '@/types';
import { useTabscapeStore } from '@/stores/useTabscapeStore';
import { looksLikeUrl, normalizeUrl } from '@/utils/url';
import { Tooltip } from '@/components/Tooltip';
import { SearchEngineIcon } from '@/icons/SearchEngineIcons';

export const SEARCH_ENGINES: Record<
  Exclude<SearchEngineId, 'custom'>,
  { name: string; short: string; color: string; urlTemplate: string }
> = {
  google: {
    name: 'Google',
    short: 'G',
    color: '#4285F4',
    urlTemplate: 'https://www.google.com/search?q=%s',
  },
  bing: {
    name: 'Bing',
    short: 'B',
    color: '#008373',
    urlTemplate: 'https://www.bing.com/search?q=%s',
  },
  duckduckgo: {
    name: 'DuckDuckGo',
    short: 'D',
    color: '#DE5833',
    urlTemplate: 'https://duckduckgo.com/?q=%s',
  },
  brave: {
    name: 'Brave Search',
    short: 'Br',
    color: '#FB542B',
    urlTemplate: 'https://search.brave.com/search?q=%s',
  },
  yahoo: {
    name: 'Yahoo',
    short: 'Y!',
    color: '#6001D2',
    urlTemplate: 'https://search.yahoo.com/search?p=%s',
  },
};

const SHORTCUT_BANGS: Record<string, string> = {
  '!g': 'https://www.google.com/search?q=%s',
  '!yt': 'https://www.youtube.com/results?search_query=%s',
  '!gh': 'https://github.com/search?q=%s',
  '!ddg': 'https://duckduckgo.com/?q=%s',
  '!b': 'https://search.brave.com/search?q=%s',
  '!w': 'https://en.wikipedia.org/wiki/Special:Search?search=%s',
};

export function buildSearchTargetUrl(
  rawQuery: string,
  engine: SearchEngineId,
  customTemplate: string
): string | null {
  const q = rawQuery.trim();
  if (!q) return null;

  const spaceIdx = q.indexOf(' ');
  if (spaceIdx > 1 && q.startsWith('!')) {
    const bang = q.slice(0, spaceIdx).toLowerCase();
    const rest = q.slice(spaceIdx + 1).trim();
    const bangTemplate = SHORTCUT_BANGS[bang];
    if (bangTemplate && rest) {
      return bangTemplate.replace('%s', encodeURIComponent(rest));
    }
  }

  if (looksLikeUrl(q)) {
    const normalized = normalizeUrl(q);
    if (normalized) return normalized;
  }

  const template =
    engine === 'custom'
      ? customTemplate.includes('%s')
        ? customTemplate
        : 'https://www.google.com/search?q=%s'
      : SEARCH_ENGINES[engine].urlTemplate;

  const built = template.replace('%s', encodeURIComponent(q));
  return normalizeUrl(built);
}

/**
 * Refined browser search bar:
 * - NEVER auto-focuses on mount, refresh, theme switch, or Space switch
 * - Internal <input> is visually seamless (.ts-bare-input) with zero inner rectangular outline
 * - Outer rounded shell (.ts-search-shell) displays one subtle adaptive focus border via :focus-within
 * - Pressing '/' when outside an input intentionally focuses search; Escape blurs & dismisses suggestions
 */
export const SmartSearchBar: React.FC = memo(() => {
  const search = useTabscapeStore((s) => s.search);
  const openLinksInNewTab = useTabscapeStore((s) => s.openLinksInNewTab);
  const updateSearch = useTabscapeStore((s) => s.updateSearch);
  const addRecentSearch = useTabscapeStore((s) => s.addRecentSearch);
  const clearRecentSearches = useTabscapeStore((s) => s.clearRecentSearches);
  const setCommandPaletteOpen = useTabscapeStore((s) => s.setCommandPaletteOpen);
  const pushToast = useTabscapeStore((s) => s.pushToast);

  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const [engineOpen, setEngineOpen] = useState(false);
  const [listening, setListening] = useState(false);
  const [highlightIdx, setHighlightIdx] = useState(-1);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Explicit '/' shortcut focuses search bar intentionally (never auto-focused on load)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = (document.activeElement?.tagName ?? '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if ((document.activeElement as HTMLElement | null)?.isContentEditable) return;
      e.preventDefault();
      inputRef.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Dismiss engine popover on outside click
  useEffect(() => {
    if (!engineOpen) return;
    const onClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setEngineOpen(false);
      }
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [engineOpen]);

  const filteredRecent = useMemo(() => {
    if (!search.saveRecentSearches) return [];
    const q = query.trim().toLowerCase();
    return search.recentSearches
      .filter((item) => (!q ? true : item.toLowerCase().includes(q)))
      .slice(0, 6);
  }, [search.recentSearches, search.saveRecentSearches, query]);

  if (!search.visible) return null;

  const currentEngineMeta =
    search.engine === 'custom'
      ? { name: search.customEngineName || 'Custom', short: 'C', color: 'var(--ts-accent)' }
      : SEARCH_ENGINES[search.engine];

  const isMac =
    typeof navigator !== 'undefined' &&
    /Mac|iPod|iPhone|iPad/i.test(navigator.platform || navigator.userAgent);

  const isUrl = looksLikeUrl(query);

  const executeSearch = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const url = buildSearchTargetUrl(trimmed, search.engine, search.customEngineUrl);
    if (!url) {
      pushToast('Invalid or unsafe URL blocked.', 'error');
      return;
    }
    if (!looksLikeUrl(trimmed)) {
      addRecentSearch(trimmed);
    }
    const newTab = search.openInNewTab || openLinksInNewTab;
    if (newTab) {
      window.open(url, '_blank', 'noopener,noreferrer');
    } else {
      window.location.assign(url);
    }
  };

  const handleVoiceSearch = () => {
    const SpeechRec =
      (window as unknown as Record<string, unknown>).SpeechRecognition ||
      (window as unknown as Record<string, unknown>).webkitSpeechRecognition;
    if (!SpeechRec) {
      pushToast('Voice search is not supported in this browser.', 'info');
      return;
    }
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const recognition = new (SpeechRec as any)();
      recognition.lang = navigator.language || 'en-US';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      setListening(true);
      recognition.onresult = (event: { results?: ArrayLike<ArrayLike<{ transcript?: string }>> }) => {
        const transcript = event.results?.[0]?.[0]?.transcript ?? '';
        setListening(false);
        if (transcript) {
          setQuery(transcript);
          inputRef.current?.focus();
        }
      };
      recognition.onerror = () => {
        setListening(false);
        pushToast('Voice capture was cancelled or denied.', 'info');
      };
      recognition.onend = () => setListening(false);
      recognition.start();
    } catch {
      setListening(false);
      pushToast('Unable to start voice search.', 'error');
    }
  };

  const widthStyle: React.CSSProperties =
    search.width === 'compact'
      ? { maxWidth: 'clamp(420px, 42vw, 560px)' }
      : search.width === 'wide'
      ? { maxWidth: 'clamp(580px, 58vw, 860px)' }
      : { maxWidth: 'var(--ts-search-w)' };

  return (
    <div
      ref={containerRef}
      className="relative w-full mx-auto"
      style={widthStyle}
      data-testid="smart-search-bar"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (highlightIdx >= 0 && filteredRecent[highlightIdx]) {
            executeSearch(filteredRecent[highlightIdx]!);
          } else {
            executeSearch(query);
          }
        }}
        className={`ts-search-shell relative flex items-center gap-2.5 px-3 sm:px-3.5 min-h-[var(--ts-search-h)] backdrop-blur-md ${
          search.style === 'pill' ? 'rounded-full' : 'rounded-[20px]'
        }`}
        style={{ boxShadow: 'var(--ts-surface-highlight), var(--ts-shadow-elevated)' }}
      >
        {/* Engine Selector */}
        <div className="relative">
          <Tooltip content={`Search with ${currentEngineMeta.name}`}>
            <button
              type="button"
              onClick={() => setEngineOpen((v) => !v)}
              aria-label={`Search engine: ${currentEngineMeta.name}`}
              aria-expanded={engineOpen}
              className="flex items-center gap-1.5 pl-2.5 pr-2 py-2 rounded-xl text-xs font-semibold ts-interactive cursor-pointer"
            >
              <SearchEngineIcon engine={search.engine} className="w-5 h-5 shrink-0" />
              <ChevronDown className="w-3.5 h-3.5 opacity-55" />
            </button>
          </Tooltip>

          {engineOpen && (
            <div
              className="absolute left-0 mt-2 w-48 rounded-2xl border p-1.5 z-40"
              style={{
                backgroundColor: 'var(--ts-surface-elevated)',
                borderColor: 'var(--ts-border)',
                boxShadow: 'var(--ts-shadow-elevated)',
              }}
            >
              {(Object.keys(SEARCH_ENGINES) as Array<Exclude<SearchEngineId, 'custom'>>).map(
                (id) => {
                  const meta = SEARCH_ENGINES[id];
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        updateSearch({ engine: id });
                        setEngineOpen(false);
                      }}
                      className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-medium ts-menu-item cursor-pointer"
                    >
                      <SearchEngineIcon engine={id} className="w-4 h-4 shrink-0" />
                      <span>{meta.name}</span>
                    </button>
                  );
                }
              )}
              <button
                type="button"
                onClick={() => {
                  updateSearch({ engine: 'custom' });
                  setEngineOpen(false);
                }}
                className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-medium ts-menu-item cursor-pointer"
              >
                <SearchEngineIcon engine="custom" className="w-4 h-4 shrink-0" />
                <span>{search.customEngineName || 'Custom'}</span>
              </button>
            </div>
          )}
        </div>

        {/* Seamless Inner Input (zero inner outline) */}
        <div className="flex-1 flex items-center gap-2.5 min-w-0">
          {isUrl ? (
            <Globe className="w-[18px] h-[18px] shrink-0" style={{ color: 'var(--ts-accent)' }} />
          ) : (
            <Search className="w-[18px] h-[18px] shrink-0" style={{ color: 'var(--ts-fg-muted)' }} />
          )}
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setHighlightIdx(-1);
            }}
            onFocus={() => setFocused(true)}
            onBlur={() => window.setTimeout(() => setFocused(false), 150)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown' && filteredRecent.length > 0) {
                e.preventDefault();
                setHighlightIdx((i) => (i + 1) % filteredRecent.length);
              } else if (e.key === 'ArrowUp' && filteredRecent.length > 0) {
                e.preventDefault();
                setHighlightIdx((i) => (i <= 0 ? filteredRecent.length - 1 : i - 1));
              } else if (e.key === 'Escape') {
                setFocused(false);
                setHighlightIdx(-1);
                inputRef.current?.blur();
              }
            }}
            placeholder={search.placeholder}
            aria-label="Universal search"
            className="ts-bare-input w-full text-[15px] font-normal"
          />
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1.5 shrink-0">
          {search.enableVoiceSearch && (
            <Tooltip content={listening ? 'Listening…' : 'Voice search'}>
              <button
                type="button"
                onClick={handleVoiceSearch}
                aria-label={listening ? 'Listening for voice search' : 'Voice search'}
                className={`p-2 rounded-full transition-colors cursor-pointer ${
                  listening ? 'bg-rose-500 text-white animate-pulse' : 'ts-interactive'
                }`}
              >
                {listening ? <MicOff className="w-[18px] h-[18px]" /> : <Mic className="w-[18px] h-[18px]" />}
              </button>
            </Tooltip>
          )}

          <Tooltip content={`Command Palette (${isMac ? '⌘K' : 'Ctrl+K'})`}>
            <button
              type="button"
              onClick={() => setCommandPaletteOpen(true)}
              aria-label="Command Palette shortcut"
              className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium border ts-interactive cursor-pointer"
              style={{
                borderColor: 'var(--ts-border)',
                color: 'var(--ts-fg-muted)',
              }}
            >
              {isMac ? <Command className="w-3.5 h-3.5" /> : <span>Ctrl</span>}
              <span>K</span>
            </button>
          </Tooltip>

          <button
            type="submit"
            aria-label={isUrl ? 'Open URL' : 'Search'}
            className="w-10 h-10 rounded-[14px] flex items-center justify-center transition-transform duration-100 hover:brightness-105 active:scale-95 cursor-pointer"
            style={{
              backgroundColor: 'var(--ts-primary)',
              color: 'var(--ts-primary-fg)',
            }}
          >
            <ArrowRight className="w-[18px] h-[18px]" />
          </button>
        </div>
      </form>

      {/* Local Recent Searches & Bang Hints (ONLY shown when intentionally focused) */}
      {focused && (filteredRecent.length > 0 || query.startsWith('!')) && (
        <div
          className="absolute left-0 right-0 mt-2 rounded-2xl border p-2 z-30"
          style={{
            backgroundColor: 'var(--ts-surface-elevated)',
            borderColor: 'var(--ts-border)',
            boxShadow: 'var(--ts-shadow-elevated)',
          }}
        >
          {query.startsWith('!') && (
            <div
              className="px-3 py-1.5 text-xs flex flex-wrap gap-2"
              style={{ color: 'var(--ts-fg-secondary)' }}
            >
              <span className="font-semibold">Shortcuts:</span>
              <code>!g</code> Google · <code>!yt</code> YouTube · <code>!gh</code> GitHub ·{' '}
              <code>!ddg</code> DuckDuckGo · <code>!w</code> Wiki
            </div>
          )}
          {filteredRecent.length > 0 && (
            <>
              <div
                className="flex items-center justify-between px-3 py-1 text-[11px] font-semibold"
                style={{ color: 'var(--ts-fg-muted)' }}
              >
                <span>Recent local searches</span>
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    clearRecentSearches();
                  }}
                  className="inline-flex items-center gap-1 hover:text-rose-500 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" /> Clear
                </button>
              </div>
              {filteredRecent.map((item, idx) => (
                <button
                  key={item}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    setQuery(item);
                    executeSearch(item);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-left ts-menu-item cursor-pointer"
                  style={{
                    backgroundColor:
                      idx === highlightIdx ? 'var(--ts-accent-soft)' : undefined,
                  }}
                >
                  <Clock className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--ts-fg-muted)' }} />
                  <span className="truncate">{item}</span>
                </button>
              ))}
            </>
          )}
        </div>
      )}
    </div>
  );
});

SmartSearchBar.displayName = 'SmartSearchBar';
