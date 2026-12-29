import React, { useEffect, useState } from 'react';
import {
  Plus,
  Trash2,
  Check,
  Copy,
  RefreshCw,
  Heart,
  Upload,
  Lock,
  ExternalLink,
  X,
  ClipboardPaste,
} from 'lucide-react';
import type { WidgetInstance } from '@/types';
import { CURATED_QUOTES } from '@/stores/defaults';
import { useActiveSpace, useTabscapeStore } from '@/stores/useTabscapeStore';
import { evaluateMathExpression, todayIsoDate } from '@/utils/helpers';
import { optimizeImageFile, saveMediaBlob } from '@/storage/indexedDb';
import { useMediaUrl } from '@/hooks/useMediaAndVisibility';
import { hasPermission, requestPermission } from '@/permissions/permissions';

/* 1. Calculator Widget (zero eval) */
export const CalculatorWidget: React.FC = () => {
  const [expr, setExpr] = useState('');
  const [result, setResult] = useState<string>('0');
  const activeSpace = useActiveSpace();

  const keys = ['7', '8', '9', '÷', '4', '5', '6', '×', '1', '2', '3', '−', '0', '.', 'C', '+'];

  const handlePress = (k: string) => {
    if (k === 'C') {
      setExpr('');
      setResult('0');
      return;
    }
    const next = expr + k;
    setExpr(next);
    const val = evaluateMathExpression(next);
    if (val !== null) setResult(String(Number(val.toFixed(6))));
  };

  const handleEquals = () => {
    const val = evaluateMathExpression(expr);
    if (val !== null) {
      const formatted = String(Number(val.toFixed(6)));
      setResult(formatted);
      setExpr(formatted);
    } else {
      setResult('Error');
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <div
        className="p-3 rounded-2xl text-right border"
        style={{ borderColor: 'var(--ts-border)', backgroundColor: 'rgba(128,128,128,0.06)' }}
      >
        <input
          type="text"
          value={expr}
          onChange={(e) => {
            setExpr(e.target.value);
            const val = evaluateMathExpression(e.target.value);
            if (val !== null) setResult(String(Number(val.toFixed(6))));
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleEquals();
          }}
          placeholder="0"
          aria-label="Calculator expression"
          className="w-full bg-transparent outline-none text-right text-xs font-mono opacity-65"
        />
        <div className="text-2xl font-extrabold font-ts-mono tabular-nums truncate">{result}</div>
      </div>

      <div className="grid grid-cols-4 gap-1.5">
        {keys.map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => handlePress(k)}
            className="py-2 rounded-xl text-xs font-bold bg-black/[0.04] dark:bg-white/[0.07] hover:bg-black/10 dark:hover:bg-white/15 transition cursor-pointer"
          >
            {k}
          </button>
        ))}
        <button
          type="button"
          onClick={handleEquals}
          className="col-span-4 py-2 rounded-xl text-xs font-bold text-white transition hover:brightness-105 cursor-pointer"
          style={{ backgroundColor: activeSpace.appearance.primaryColor }}
        >
          =
        </button>
      </div>
    </div>
  );
};

/* 2. World Clock Widget */
const DEFAULT_ZONES = [
  { label: 'New York', tz: 'America/New_York' },
  { label: 'London', tz: 'Europe/London' },
  { label: 'Tokyo', tz: 'Asia/Tokyo' },
  { label: 'Sydney', tz: 'Australia/Sydney' },
];

export const WorldClockWidget: React.FC = () => {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="grid grid-cols-2 gap-2">
      {DEFAULT_ZONES.map((z) => {
        const time = now.toLocaleTimeString(undefined, {
          timeZone: z.tz,
          hour: '2-digit',
          minute: '2-digit',
        });
        const day = now.toLocaleDateString(undefined, { timeZone: z.tz, weekday: 'short' });
        return (
          <div
            key={z.tz}
            className="p-2.5 rounded-2xl bg-black/[0.03] dark:bg-white/[0.05] flex flex-col"
          >
            <span className="text-[11px] font-semibold opacity-65">{z.label}</span>
            <span className="text-base font-extrabold font-ts-mono tabular-nums mt-0.5">{time}</span>
            <span className="text-[10px] opacity-55">{day}</span>
          </div>
        );
      })}
    </div>
  );
};

/* 3. Countdown Widget */
export const CountdownWidget: React.FC = () => {
  const countdowns = useTabscapeStore((s) => s.countdowns);
  const addCountdown = useTabscapeStore((s) => s.addCountdown);
  const deleteCountdown = useTabscapeStore((s) => s.deleteCountdown);
  const activeSpace = useActiveSpace();
  const [title, setTitle] = useState('');
  const [targetDate, setTargetDate] = useState('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !targetDate) return;
    addCountdown({ title: title.trim(), targetDate, color: activeSpace.appearance.accentColor });
    setTitle('');
    setTargetDate('');
  };

  return (
    <div className="flex flex-col gap-2.5">
      <div className="space-y-1.5">
        {countdowns.map((c) => {
          const diffMs = new Date(`${c.targetDate}T00:00:00`).getTime() - Date.now();
          const days = Math.ceil(diffMs / 86400_000);
          return (
            <div
              key={c.id}
              className="group flex items-center justify-between gap-2 px-3 py-2.5 rounded-2xl bg-black/[0.03] dark:bg-white/[0.05]"
            >
              <div>
                <div className="text-xs font-bold">{c.title}</div>
                <div className="text-[10px] opacity-60">{c.targetDate}</div>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className="px-2.5 py-1 rounded-full text-xs font-extrabold tabular-nums text-white"
                  style={{ backgroundColor: c.color }}
                >
                  {days >= 0 ? `${days}d left` : `${Math.abs(days)}d ago`}
                </span>
                <button
                  type="button"
                  onClick={() => deleteCountdown(c.id)}
                  className="opacity-0 group-hover:opacity-80 hover:text-rose-500 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <form onSubmit={handleAdd} className="flex items-center gap-1.5">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Milestone…"
          className="flex-1 px-2.5 py-1.5 rounded-xl border bg-transparent text-xs"
          style={{ borderColor: 'var(--ts-border)' }}
        />
        <input
          type="date"
          value={targetDate}
          onChange={(e) => setTargetDate(e.target.value)}
          className="w-32 px-2 py-1.5 rounded-xl border bg-transparent text-xs"
          style={{ borderColor: 'var(--ts-border)' }}
        />
        <button
          type="submit"
          aria-label="Add countdown"
          className="p-1.5 rounded-xl text-white cursor-pointer"
          style={{ backgroundColor: activeSpace.appearance.primaryColor }}
        >
          <Plus className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
};

/* 4. Habit Tracker Widget */
export const HabitsWidget: React.FC = () => {
  const habits = useTabscapeStore((s) => s.habits);
  const addHabit = useTabscapeStore((s) => s.addHabit);
  const toggleHabitDate = useTabscapeStore((s) => s.toggleHabitDate);
  const deleteHabit = useTabscapeStore((s) => s.deleteHabit);
  const activeSpace = useActiveSpace();
  const [name, setName] = useState('');

  const last7 = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(Date.now() - (6 - i) * 86400_000);
    return {
      iso: d.toISOString().slice(0, 10),
      label: d.toLocaleDateString(undefined, { weekday: 'narrow' }),
    };
  });

  return (
    <div className="flex flex-col gap-2.5">
      <div className="space-y-2">
        {habits.map((h) => (
          <div key={h.id} className="group flex items-center justify-between gap-2">
            <span className="text-xs font-semibold truncate flex-1">{h.name}</span>
            <div className="flex items-center gap-1">
              {last7.map((d) => {
                const done = h.completedDates.includes(d.iso);
                return (
                  <button
                    key={d.iso}
                    type="button"
                    onClick={() => toggleHabitDate(h.id, d.iso)}
                    title={`${h.name} — ${d.iso}`}
                    className="w-5 h-5 rounded-md text-[10px] font-bold flex items-center justify-center transition cursor-pointer"
                    style={{
                      backgroundColor: done ? h.color : 'rgba(128,128,128,0.12)',
                      color: done ? '#FFFFFF' : 'var(--ts-text-muted)',
                    }}
                  >
                    {done ? '✓' : d.label}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => deleteHabit(h.id)}
                className="opacity-0 group-hover:opacity-75 hover:text-rose-500 ml-0.5 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim()) return;
          addHabit(name.trim(), activeSpace.appearance.primaryColor);
          setName('');
        }}
        className="flex gap-1.5"
      >
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="New daily habit…"
          className="flex-1 px-2.5 py-1.5 rounded-xl border bg-transparent text-xs"
          style={{ borderColor: 'var(--ts-border)' }}
        />
        <button
          type="submit"
          aria-label="Add habit"
          className="p-1.5 rounded-xl text-white cursor-pointer"
          style={{ backgroundColor: activeSpace.appearance.primaryColor }}
        >
          <Plus className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
};

/* 5. Daily Quote Widget */
export const QuoteWidget: React.FC = () => {
  const customQuotes = useTabscapeStore((s) => s.customQuotes);
  const favoriteQuoteIds = useTabscapeStore((s) => s.favoriteQuoteIds);
  const toggleFavoriteQuote = useTabscapeStore((s) => s.toggleFavoriteQuote);
  const pushToast = useTabscapeStore((s) => s.pushToast);

  const all = [...customQuotes, ...CURATED_QUOTES];
  const dayIndex = new Date().getDate() % all.length;
  const [idx, setIdx] = useState(dayIndex);
  const quote = all[idx % all.length]!;
  const isFav = favoriteQuoteIds.includes(quote.id);

  return (
    <div className="flex flex-col justify-between gap-3 h-full">
      <blockquote className="text-sm font-ts-fraunces italic leading-relaxed">
        “{quote.text}”
      </blockquote>
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold opacity-70">— {quote.author}</span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => toggleFavoriteQuote(quote.id)}
            aria-label="Favorite quote"
            className="p-1.5 rounded-full hover:bg-black/5 cursor-pointer"
          >
            <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-rose-500 text-rose-500' : 'opacity-60'}`} />
          </button>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(`"${quote.text}" — ${quote.author}`);
              pushToast('Quote copied.', 'success');
            }}
            aria-label="Copy quote"
            className="p-1.5 rounded-full hover:bg-black/5 opacity-70 cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setIdx((i) => (i + 1) % all.length)}
            aria-label="Next quote"
            className="p-1.5 rounded-full hover:bg-black/5 opacity-70 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};

/* 6. Daily Goals Widget */
export const DailyGoalsWidget: React.FC = () => {
  const goals = useTabscapeStore((s) => s.dailyGoals);
  const addDailyGoal = useTabscapeStore((s) => s.addDailyGoal);
  const toggleDailyGoal = useTabscapeStore((s) => s.toggleDailyGoal);
  const deleteDailyGoal = useTabscapeStore((s) => s.deleteDailyGoal);
  const activeSpace = useActiveSpace();
  const [text, setText] = useState('');

  return (
    <div className="flex flex-col gap-2">
      <div className="space-y-1.5">
        {goals.map((g) => (
          <div key={g.id} className="group flex items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => toggleDailyGoal(g.id)}
              className="w-5 h-5 rounded-lg border flex items-center justify-center shrink-0 cursor-pointer"
              style={{
                backgroundColor: g.done ? activeSpace.appearance.primaryColor : 'transparent',
                borderColor: g.done ? activeSpace.appearance.primaryColor : 'var(--ts-border)',
                color: '#FFFFFF',
              }}
            >
              {g.done && <Check className="w-3 h-3 stroke-[3]" />}
            </button>
            <span className={`flex-1 font-medium ${g.done ? 'line-through opacity-50' : ''}`}>
              {g.text}
            </span>
            <button
              type="button"
              onClick={() => deleteDailyGoal(g.id)}
              className="opacity-0 group-hover:opacity-75 hover:text-rose-500 cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        ))}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!text.trim()) return;
          addDailyGoal(text);
          setText('');
        }}
        className="flex gap-1.5 mt-1"
      >
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Add daily intention…"
          className="flex-1 px-2.5 py-1.5 rounded-xl border bg-transparent text-xs"
          style={{ borderColor: 'var(--ts-border)' }}
        />
        <button
          type="submit"
          className="p-1.5 rounded-xl text-white cursor-pointer"
          style={{ backgroundColor: activeSpace.appearance.primaryColor }}
        >
          <Plus className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
};

/* 7. Clipboard Scratchpad Widget (explicit user interaction only) */
export const ScratchpadWidget: React.FC = () => {
  const scratchpad = useTabscapeStore((s) => s.scratchpad);
  const setScratchpad = useTabscapeStore((s) => s.setScratchpad);
  const pushToast = useTabscapeStore((s) => s.pushToast);

  return (
    <div className="flex flex-col gap-2">
      <textarea
        value={scratchpad}
        onChange={(e) => setScratchpad(e.target.value)}
        placeholder="Paste snippets, links, or quick thoughts here…"
        className="w-full min-h-[104px] p-2.5 rounded-xl border bg-transparent text-xs resize-none outline-none"
        style={{ borderColor: 'var(--ts-border)' }}
      />
      <div className="flex items-center justify-end gap-1.5 text-[11px] font-semibold">
        <button
          type="button"
          onClick={async () => {
            try {
              const txt = await navigator.clipboard.readText();
              setScratchpad(scratchpad ? `${scratchpad}\n${txt}` : txt);
            } catch {
              pushToast('Clipboard paste requires permission or Ctrl+V.', 'info');
            }
          }}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border hover:bg-black/5 cursor-pointer"
          style={{ borderColor: 'var(--ts-border)' }}
        >
          <ClipboardPaste className="w-3 h-3" /> Paste
        </button>
        <button
          type="button"
          onClick={() => {
            navigator.clipboard?.writeText(scratchpad);
            pushToast('Scratchpad copied.', 'success');
          }}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border hover:bg-black/5 cursor-pointer"
          style={{ borderColor: 'var(--ts-border)' }}
        >
          <Copy className="w-3 h-3" /> Copy
        </button>
      </div>
    </div>
  );
};

/* 8. Daily Progress Widget */
export const DailyProgressWidget: React.FC = () => {
  const now = new Date();
  const dayPct = Math.round(((now.getHours() * 60 + now.getMinutes()) / 1440) * 100);
  const weekPct = Math.round(((now.getDay() + now.getHours() / 24) / 7) * 100);
  const startOfYear = new Date(now.getFullYear(), 0, 1).getTime();
  const endOfYear = new Date(now.getFullYear() + 1, 0, 1).getTime();
  const yearPct = Math.round(((now.getTime() - startOfYear) / (endOfYear - startOfYear)) * 100);

  const bars = [
    { label: 'Today', pct: dayPct, color: '#FF6B6B' },
    { label: 'This Week', pct: weekPct, color: '#38BDF8' },
    { label: `Year ${now.getFullYear()}`, pct: yearPct, color: '#A78BFA' },
  ];

  return (
    <div className="space-y-3">
      {bars.map((b) => (
        <div key={b.label} className="space-y-1">
          <div className="flex justify-between text-xs font-semibold">
            <span>{b.label}</span>
            <span className="tabular-nums opacity-75">{b.pct}%</span>
          </div>
          <div className="h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full"
              style={{ width: `${b.pct}%`, backgroundColor: b.color }}
            />
          </div>
        </div>
      ))}
    </div>
  );
};

/* 9. Custom Text Widget */
export const CustomTextWidget: React.FC<{ widget: WidgetInstance }> = ({ widget }) => {
  const updateWidget = useTabscapeStore((s) => s.updateWidget);
  const text = (widget.settings?.text as string) ?? 'Design your day with intention.';

  return (
    <textarea
      value={text}
      onChange={(e) =>
        updateWidget(widget.id, { settings: { ...(widget.settings ?? {}), text: e.target.value } })
      }
      className="w-full min-h-[96px] bg-transparent outline-none resize-none text-base font-ts-outfit font-semibold leading-snug"
      aria-label="Custom text widget"
    />
  );
};

/* 10. Custom Image Widget (IndexedDB backed) */
export const CustomImageWidget: React.FC<{ widget: WidgetInstance }> = ({ widget }) => {
  const updateWidget = useTabscapeStore((s) => s.updateWidget);
  const pushToast = useTabscapeStore((s) => s.pushToast);
  const mediaId = (widget.settings?.mediaId as string | undefined) ?? null;
  const imgUrl = useMediaUrl(mediaId);

  const handleUpload = async (file: File | undefined) => {
    if (!file) return;
    try {
      const optimized = await optimizeImageFile(file);
      const rec = await saveMediaBlob({ kind: 'image', name: file.name, blob: optimized, maxSizeMb: 25 });
      updateWidget(widget.id, { settings: { ...(widget.settings ?? {}), mediaId: rec.id } });
      pushToast('Image pinned to widget.', 'success');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Upload failed.', 'error');
    }
  };

  return (
    <div className="flex flex-col gap-2">
      {imgUrl ? (
        <div className="relative rounded-2xl overflow-hidden aspect-video bg-black/5">
          <img src={imgUrl} alt="Custom pinned" className="w-full h-full object-cover" />
          <label className="absolute bottom-2 right-2 px-2.5 py-1 rounded-full bg-black/60 text-white text-[11px] font-semibold cursor-pointer">
            Replace
            <input type="file" accept="image/*" className="hidden" onChange={(e) => handleUpload(e.target.files?.[0])} />
          </label>
        </div>
      ) : (
        <label
          className="flex flex-col items-center justify-center gap-2 py-8 rounded-2xl border-2 border-dashed text-xs font-semibold opacity-75 hover:opacity-100 cursor-pointer"
          style={{ borderColor: 'var(--ts-border)' }}
        >
          <Upload className="w-5 h-5" />
          <span>Upload a local image</span>
          <input type="file" accept="image/*" className="hidden" onChange={(e) => handleUpload(e.target.files?.[0])} />
        </label>
      )}
    </div>
  );
};

/* 11. Recently Visited Widget (optional Chrome history permission) */
export const RecentSitesWidget: React.FC = () => {
  const [granted, setGranted] = useState(false);
  const [items, setItems] = useState<Array<{ id: string; title: string; url: string }>>([]);

  const loadHistory = async () => {
    const ok = await hasPermission('history');
    setGranted(ok);
    if (ok && typeof chrome !== 'undefined' && chrome.history) {
      const results = await chrome.history.search({ text: '', maxResults: 8 });
      setItems(
        results
          .filter((r) => Boolean(r.url))
          .map((r) => ({ id: r.id, title: r.title || r.url!, url: r.url! }))
      );
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  if (!granted) {
    return (
      <div className="flex flex-col items-center text-center gap-2.5 py-4 text-xs">
        <Lock className="w-5 h-5 opacity-55" />
        <p className="opacity-75">
          History is private by default. Grant optional History access to view recent sites.
        </p>
        <button
          type="button"
          onClick={async () => {
            const ok = await requestPermission('history');
            if (ok) loadHistory();
          }}
          className="px-3.5 py-1.5 rounded-full bg-sky-500 text-white font-semibold cursor-pointer"
        >
          Enable Recent Sites
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-1.5">
      {items.map((it) => (
        <a
          key={it.id}
          href={it.url}
          className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl hover:bg-black/5 dark:hover:bg-white/10 text-xs no-underline text-inherit"
        >
          <span className="truncate font-medium">{it.title}</span>
          <ExternalLink className="w-3 h-3 opacity-50 shrink-0" />
        </a>
      ))}
    </div>
  );
};

/* 12. Browser Tab Overview Widget (optional Chrome tabs permission) */
export const TabOverviewWidget: React.FC = () => {
  const [granted, setGranted] = useState(false);
  const [tabs, setTabs] = useState<Array<{ id: number; title: string; url: string }>>([]);

  const loadTabs = async () => {
    const ok = await hasPermission('tabs');
    setGranted(ok);
    if (ok && typeof chrome !== 'undefined' && chrome.tabs) {
      const list = await chrome.tabs.query({});
      setTabs(
        list
          .filter((t): t is chrome.tabs.Tab & { id: number } => typeof t.id === 'number')
          .slice(0, 10)
          .map((t) => ({ id: t.id, title: t.title || 'Untitled Tab', url: t.url || '' }))
      );
    }
  };

  useEffect(() => {
    loadTabs();
  }, []);

  if (!granted) {
    return (
      <div className="flex flex-col items-center text-center gap-2.5 py-4 text-xs">
        <Lock className="w-5 h-5 opacity-55" />
        <p className="opacity-75">
          Grant optional Tabs access to view, switch, or close open browser tabs.
        </p>
        <button
          type="button"
          onClick={async () => {
            const ok = await requestPermission('tabs');
            if (ok) loadTabs();
          }}
          className="px-3.5 py-1.5 rounded-full bg-violet-500 text-white font-semibold cursor-pointer"
        >
          Enable Tab Overview
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-1 max-h-48 overflow-y-auto">
      {tabs.map((t) => (
        <div
          key={t.id}
          className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl hover:bg-black/5 dark:hover:bg-white/10 text-xs"
        >
          <button
            type="button"
            onClick={() => chrome.tabs?.update(t.id, { active: true })}
            className="truncate text-left flex-1 font-medium cursor-pointer"
          >
            {t.title}
          </button>
          <button
            type="button"
            onClick={async () => {
              await chrome.tabs?.remove(t.id);
              loadTabs();
            }}
            aria-label={`Close tab ${t.title}`}
            className="p-0.5 opacity-50 hover:opacity-100 hover:text-rose-500 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
};

// Re-export today helper reference so lint stays clean
export const _unusedTodayRef = todayIsoDate;
