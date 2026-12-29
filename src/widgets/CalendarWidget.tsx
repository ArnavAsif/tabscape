import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, Trash2, Bell } from 'lucide-react';
import { useActiveSpace, useTabscapeStore } from '@/stores/useTabscapeStore';
import { todayIsoDate } from '@/utils/helpers';

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

export const CalendarWidget: React.FC = () => {
  const events = useTabscapeStore((s) => s.calendarEvents);
  const addCalendarEvent = useTabscapeStore((s) => s.addCalendarEvent);
  const deleteCalendarEvent = useTabscapeStore((s) => s.deleteCalendarEvent);
  const activeSpace = useActiveSpace();

  const today = todayIsoDate();
  const [cursor, setCursor] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [selectedDate, setSelectedDate] = useState(today);
  const [newTitle, setNewTitle] = useState('');
  const [newTime, setNewTime] = useState('09:00');
  const [adding, setAdding] = useState(false);

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const monthLabel = cursor.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });

  const cells = useMemo(() => {
    const firstDow = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const arr: Array<{ iso: string | null; day: number | null }> = [];
    for (let i = 0; i < firstDow; i++) arr.push({ iso: null, day: null });
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      arr.push({ iso, day: d });
    }
    return arr;
  }, [year, month]);

  const eventDates = useMemo(() => new Set(events.map((e) => e.date)), [events]);
  const dayEvents = useMemo(
    () =>
      events
        .filter((e) => e.date === selectedDate)
        .sort((a, b) => (a.time ?? '').localeCompare(b.time ?? '')),
    [events, selectedDate]
  );

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    addCalendarEvent({
      title: newTitle.trim(),
      date: selectedDate,
      time: newTime,
      color: activeSpace.appearance.primaryColor,
      reminder: true,
    });
    setNewTitle('');
    setAdding(false);
  };

  return (
    <div className="flex flex-col gap-2.5">
      {/* Month Header */}
      <div className="flex items-center justify-between">
        <span className="text-[13.5px] font-semibold font-ts-space-grotesk">{monthLabel}</span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setCursor(new Date(year, month - 1, 1))}
            aria-label="Previous month"
            className="p-1.5 rounded-full ts-interactive cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              const d = new Date();
              setCursor(new Date(d.getFullYear(), d.getMonth(), 1));
              setSelectedDate(today);
            }}
            className="px-2.5 py-1 rounded-full text-[11px] font-semibold ts-interactive cursor-pointer"
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => setCursor(new Date(year, month + 1, 1))}
            aria-label="Next month"
            className="p-1.5 rounded-full ts-interactive cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Days Grid */}
      <div
        className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold"
        style={{ color: 'var(--ts-fg-muted)' }}
      >
        {WEEKDAYS.map((w) => (
          <div key={w}>{w}</div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1 text-center">
        {cells.map((c, idx) => {
          if (!c.iso || !c.day) return <div key={idx} className="h-8" />;
          const isToday = c.iso === today;
          const isSel = c.iso === selectedDate;
          const hasEv = eventDates.has(c.iso);
          return (
            <button
              key={c.iso}
              type="button"
              onClick={() => setSelectedDate(c.iso!)}
              className="relative h-8 rounded-xl text-xs font-medium flex flex-col items-center justify-center transition cursor-pointer ts-interactive"
              style={
                isSel
                  ? { backgroundColor: 'var(--ts-primary)', color: 'var(--ts-primary-fg)', fontWeight: 700 }
                  : isToday
                  ? { backgroundColor: 'var(--ts-accent-soft)', color: 'var(--ts-accent)', fontWeight: 700 }
                  : { color: 'var(--ts-fg-primary)' }
              }
            >
              <span>{c.day}</span>
              {hasEv && (
                <span
                  className="w-1 h-1 rounded-full absolute bottom-1"
                  style={{
                    backgroundColor: isSel ? 'var(--ts-primary-fg)' : 'var(--ts-accent)',
                  }}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Events for Selected Date */}
      <div className="pt-2 border-t space-y-1.5" style={{ borderColor: 'var(--ts-border)' }}>
        <div className="flex items-center justify-between text-[11px]">
          <span className="font-bold opacity-75">{selectedDate}</span>
          <button
            type="button"
            onClick={() => setAdding((v) => !v)}
            className="inline-flex items-center gap-0.5 font-bold hover:underline cursor-pointer"
            style={{ color: activeSpace.appearance.primaryColor }}
          >
            <Plus className="w-3 h-3" /> Event
          </button>
        </div>

        {adding && (
          <form onSubmit={handleAdd} className="flex items-center gap-1.5">
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Event title…"
              className="flex-1 px-2.5 py-1 text-xs ts-input"
            />
            <input
              type="time"
              value={newTime}
              onChange={(e) => setNewTime(e.target.value)}
              className="w-20 px-1.5 py-1 rounded-lg border bg-transparent text-[11px]"
              style={{ borderColor: 'var(--ts-border)' }}
            />
            <button
              type="submit"
              className="px-2.5 py-1 rounded-lg text-[11px] font-bold text-white cursor-pointer"
              style={{ backgroundColor: activeSpace.appearance.primaryColor }}
            >
              Add
            </button>
          </form>
        )}

        <div className="space-y-1 max-h-24 overflow-y-auto">
          {dayEvents.length === 0 ? (
            <div className="text-[11px] opacity-55">No events scheduled.</div>
          ) : (
            dayEvents.map((ev) => (
              <div
                key={ev.id}
                className="group flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-black/[0.03] dark:bg-white/[0.05] text-xs"
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: ev.color }}
                  />
                  {ev.time && <span className="font-mono text-[10px] opacity-65">{ev.time}</span>}
                  <span className="truncate font-medium">{ev.title}</span>
                  {ev.reminder && <Bell className="w-3 h-3 opacity-45 shrink-0" />}
                </div>
                <button
                  type="button"
                  onClick={() => deleteCalendarEvent(ev.id)}
                  aria-label={`Delete event ${ev.title}`}
                  className="opacity-0 group-hover:opacity-80 hover:text-rose-500 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default CalendarWidget;
