import React, { useMemo, useState } from 'react';
import { Plus, Pin, Trash2, Copy, Download, Eye, Pencil, Search } from 'lucide-react';
import { useActiveSpace, useTabscapeStore } from '@/stores/useTabscapeStore';

const NOTE_COLORS = ['#FFF8D6', '#FFE8E5', '#E6F4FF', '#EFE8FF', '#E5FAEF', '#FFFFFF'];

/** Safe React Markdown renderer (headings, bold, italic, code, lists — zero dangerouslySetInnerHTML) */
const SafeMarkdownPreview: React.FC<{ content: string }> = ({ content }) => {
  const lines = content.split('\n');
  const renderInline = (text: string) => {
    const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g);
    return tokens.map((tok, i) => {
      if (tok.startsWith('**') && tok.endsWith('**')) {
        return <strong key={i}>{tok.slice(2, -2)}</strong>;
      }
      if (tok.startsWith('`') && tok.endsWith('`')) {
        return (
          <code key={i} className="px-1 py-0.5 rounded bg-black/10 font-mono text-[11px]">
            {tok.slice(1, -1)}
          </code>
        );
      }
      if (tok.startsWith('*') && tok.endsWith('*')) {
        return <em key={i}>{tok.slice(1, -1)}</em>;
      }
      return <React.Fragment key={i}>{tok}</React.Fragment>;
    });
  };

  return (
    <div className="space-y-1.5 text-xs leading-relaxed">
      {lines.map((line, idx) => {
        if (line.startsWith('### ')) {
          return (
            <h4 key={idx} className="font-bold text-xs">
              {renderInline(line.slice(4))}
            </h4>
          );
        }
        if (line.startsWith('## ')) {
          return (
            <h3 key={idx} className="font-bold text-sm">
              {renderInline(line.slice(3))}
            </h3>
          );
        }
        if (line.startsWith('# ')) {
          return (
            <h2 key={idx} className="font-extrabold text-base">
              {renderInline(line.slice(2))}
            </h2>
          );
        }
        if (line.startsWith('- ') || line.startsWith('* ')) {
          return (
            <div key={idx} className="flex gap-1.5 pl-1">
              <span>•</span>
              <span>{renderInline(line.slice(2))}</span>
            </div>
          );
        }
        if (!line.trim()) return <div key={idx} className="h-1" />;
        return <p key={idx}>{renderInline(line)}</p>;
      })}
    </div>
  );
};

interface Props {
  expanded?: boolean;
}

export const NotesWidget: React.FC<Props> = ({ expanded = false }) => {
  const activeSpace = useActiveSpace();
  const addNote = useTabscapeStore((s) => s.addNote);
  const updateNote = useTabscapeStore((s) => s.updateNote);
  const deleteNote = useTabscapeStore((s) => s.deleteNote);
  const pushToast = useTabscapeStore((s) => s.pushToast);

  const [selectedId, setSelectedId] = useState<string | null>(
    activeSpace.notes[0]?.id ?? null
  );
  const [search, setSearch] = useState('');
  const [preview, setPreview] = useState(false);

  const sortedNotes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeSpace.notes
      .filter(
        (n) =>
          !q ||
          n.title.toLowerCase().includes(q) ||
          n.content.toLowerCase().includes(q)
      )
      .slice()
      .sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || b.updatedAt - a.updatedAt);
  }, [activeSpace.notes, search]);

  const activeNote =
    sortedNotes.find((n) => n.id === selectedId) ?? sortedNotes[0] ?? null;

  const handleCreate = () => {
    const id = addNote({ title: 'Quick note', content: '' });
    setSelectedId(id);
    setPreview(false);
  };

  const handleCopy = async () => {
    if (!activeNote) return;
    try {
      await navigator.clipboard.writeText(`${activeNote.title}\n\n${activeNote.content}`);
      pushToast('Note copied to clipboard.', 'success');
    } catch {
      pushToast('Clipboard unavailable.', 'error');
    }
  };

  const handleExport = () => {
    if (!activeNote) return;
    const blob = new Blob([`# ${activeNote.title}\n\n${activeNote.content}`], {
      type: 'text/markdown;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(activeNote.title || 'note').replace(/[^a-z0-9-_]+/gi, '_')}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const isDark =
    activeSpace.appearance.colorScheme === 'dark' ||
    (typeof document !== 'undefined' && document.documentElement.dataset.scheme === 'dark');

  return (
    <div className="flex flex-col gap-2.5 h-full">
      {/* Note selector & search */}
      <div className="flex items-center gap-1.5">
        {expanded && (
          <div
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border flex-1 max-w-xs"
            style={{ borderColor: 'var(--ts-border)' }}
          >
            <Search className="w-3.5 h-3.5 opacity-50" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search notes…"
              className="w-full bg-transparent outline-none text-xs"
            />
          </div>
        )}
        <div className="flex items-center gap-1 overflow-x-auto flex-1">
          {sortedNotes.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => setSelectedId(n.id)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium whitespace-nowrap border transition cursor-pointer"
              style={{
                backgroundColor:
                  activeNote?.id === n.id ? 'var(--ts-accent)' : 'transparent',
                color: activeNote?.id === n.id ? 'var(--ts-accent-fg)' : 'var(--ts-fg-primary)',
                borderColor: activeNote?.id === n.id ? 'transparent' : 'var(--ts-border)',
              }}
            >
              {n.pinned && <Pin className="w-2.5 h-2.5 shrink-0" />}
              <span>{n.title || 'Untitled'}</span>
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={handleCreate}
          aria-label="Create new note"
          title="New note"
          className="p-1.5 rounded-full text-white shrink-0 cursor-pointer"
          style={{ backgroundColor: activeSpace.appearance.accentColor }}
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Active Note Editor — calm editorial surface with contextual hover toolbar */}
      {activeNote ? (
        <div
          className="group/note flex-1 flex flex-col gap-2.5 p-4 rounded-2xl border transition"
          style={{
            backgroundColor: isDark ? 'var(--ts-surface-secondary)' : activeNote.color,
            borderColor: 'var(--ts-border)',
            color: isDark ? 'var(--ts-fg-primary)' : '#1E1B2E',
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <input
              type="text"
              value={activeNote.title}
              onChange={(e) => updateNote(activeNote.id, { title: e.target.value })}
              placeholder="Note title…"
              aria-label="Note title"
              className="flex-1 ts-bare-input font-semibold text-[15px] font-ts-fraunces"
            />
            <div className="flex items-center gap-0.5 shrink-0 opacity-55 group-hover/note:opacity-100 focus-within:opacity-100 transition-opacity">
              <button
                type="button"
                onClick={() => updateNote(activeNote.id, { pinned: !activeNote.pinned })}
                title={activeNote.pinned ? 'Unpin' : 'Pin note'}
                className={`p-1 rounded-lg hover:bg-black/10 cursor-pointer ${
                  activeNote.pinned ? 'text-amber-600' : 'opacity-60'
                }`}
              >
                <Pin className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setPreview((v) => !v)}
                title={preview ? 'Edit note' : 'Markdown preview'}
                className="p-1 rounded-lg hover:bg-black/10 opacity-75 cursor-pointer"
              >
                {preview ? <Pencil className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={handleCopy}
                title="Copy note"
                className="p-1 rounded-lg hover:bg-black/10 opacity-75 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleExport}
                title="Export Markdown"
                className="p-1 rounded-lg hover:bg-black/10 opacity-75 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => deleteNote(activeNote.id)}
                title="Delete note"
                className="p-1 rounded-lg hover:bg-rose-500 hover:text-white opacity-75 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {preview ? (
            <div className={`overflow-y-auto ${expanded ? 'min-h-[280px]' : 'min-h-[120px] max-h-48'}`}>
              <SafeMarkdownPreview content={activeNote.content} />
            </div>
          ) : (
            <textarea
              value={activeNote.content}
              onChange={(e) => updateNote(activeNote.id, { content: e.target.value })}
              placeholder="Write thoughts, ideas, or **Markdown**… Auto-saves locally."
              aria-label="Note content"
              className={`ts-bare-input w-full resize-none text-[13.5px] font-ts-fraunces leading-relaxed ${
                expanded ? 'min-h-[280px]' : 'min-h-[132px]'
              }`}
            />
          )}

          {/* Color swatches & sticky toggle */}
          <div className="flex items-center justify-between pt-1 border-t border-black/10">
            <div className="flex items-center gap-1.5">
              {NOTE_COLORS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => updateNote(activeNote.id, { color: hex })}
                  aria-label={`Set note color ${hex}`}
                  className="w-4 h-4 rounded-full border border-black/20 cursor-pointer"
                  style={{
                    backgroundColor: hex,
                    transform: activeNote.color === hex ? 'scale(1.2)' : undefined,
                  }}
                />
              ))}
            </div>
            <span className="text-[10px] opacity-60">Auto-saved</span>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={handleCreate}
          className="py-8 rounded-2xl border border-dashed text-xs font-semibold opacity-75 hover:opacity-100 cursor-pointer"
          style={{ borderColor: 'var(--ts-border)' }}
        >
          + Create your first note
        </button>
      )}
    </div>
  );
};

export default NotesWidget;
