import React, { useMemo, useState } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, X } from 'lucide-react';

/**
 * Parse a match startTime (ms, seconds, or ISO string) into a Date or null.
 */
export function parseMatchDate(startTime) {
  if (startTime === null || startTime === undefined || startTime === '') return null;
  if (typeof startTime === 'number' || /^\d+$/.test(String(startTime).trim())) {
    const num = Number(startTime);
    if (!Number.isFinite(num) || num <= 0) return null;
    // Handle 10-digit Unix seconds vs 13-digit milliseconds
    const ms = num < 1e12 ? num * 1000 : num;
    const d = new Date(ms);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const d = new Date(startTime);
  return Number.isNaN(d.getTime()) ? null : d;
}

/**
 * Format a Date as 'YYYY-MM-DD' in local time.
 */
export function toDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/**
 * Interactive Match Calendar:
 * - Shows a compact bar with "All Dates", selected date pill, and an expandable month calendar.
 * - Dates with visible matches are clickable and show a match count dot/badge.
 * - Dates without visible matches are blocked (disabled & unclickable).
 */
export default function MatchCalendar({
  selectedDate,
  onSelectDate,
  availableDateCounts, // Map<string, number> ('YYYY-MM-DD' -> count)
  totalMatches = 0,
}) {
  const today = useMemo(() => new Date(), []);
  const todayKey = useMemo(() => toDateKey(today), [today]);

  const [isOpen, setIsOpen] = useState(false);
  const [viewMonth, setViewMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));

  // Quick-access sorted list of dates that actually have matches
  const availableDatesList = useMemo(() => {
    return Array.from(availableDateCounts.entries())
      .filter(([, count]) => count > 0)
      .sort(([a], [b]) => a.localeCompare(b));
  }, [availableDateCounts]);

  const calendarCells = useMemo(() => {
    const year = viewMonth.getFullYear();
    const month = viewMonth.getMonth();
    const firstDayOfWeek = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const cells = [];
    for (let i = 0; i < firstDayOfWeek; i++) {
      cells.push(null);
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const dateObj = new Date(year, month, day);
      const key = toDateKey(dateObj);
      const count = availableDateCounts.get(key) || 0;
      cells.push({
        day,
        dateKey: key,
        count,
        isAvailable: count > 0,
        isToday: key === todayKey,
        isSelected: selectedDate === key,
      });
    }
    return cells;
  }, [viewMonth, availableDateCounts, selectedDate, todayKey]);

  const monthLabel = viewMonth.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const selectedDateDisplay = useMemo(() => {
    if (selectedDate === 'all') return 'All Dates';
    const [y, m, d] = selectedDate.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    if (selectedDate === todayKey) return `Today (${dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })})`;
    return dt.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  }, [selectedDate, todayKey]);

  const handlePrevMonth = () => {
    setViewMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setViewMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  const formatChipLabel = (dateKey) => {
    if (dateKey === todayKey) return 'Today';
    const [y, m, d] = dateKey.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    return dt.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  };

  return (
    <div className="relative">
      {/* Top Bar: Calendar Trigger + Available Date Quick Pills */}
      <div className="flex flex-wrap items-center gap-2 p-2.5 rounded-xl border border-neutral-200 bg-white shadow-xs">
        <button
          type="button"
          onClick={() => setIsOpen((v) => !v)}
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
            isOpen || selectedDate !== 'all'
              ? 'bg-black text-white border-black'
              : 'bg-neutral-50 text-black border-neutral-200 hover:bg-neutral-100'
          }`}
        >
          <CalendarIcon className="w-3.5 h-3.5" />
          <span>{selectedDateDisplay}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            onSelectDate('all');
            setIsOpen(false);
          }}
          className={`px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer border ${
            selectedDate === 'all'
              ? 'bg-neutral-900 text-white border-neutral-900'
              : 'bg-white text-neutral-700 border-neutral-200 hover:bg-neutral-100 hover:text-black'
          }`}
        >
          All Dates ({totalMatches})
        </button>

        <div className="h-5 w-px bg-neutral-200 hidden sm:block" />

        {/* Quick Pills ONLY for dates that have matches */}
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none py-0.5 flex-1 min-w-0">
          {availableDatesList.map(([dateKey, count]) => {
            const active = selectedDate === dateKey;
            return (
              <button
                key={dateKey}
                type="button"
                onClick={() => {
                  onSelectDate(dateKey);
                  setIsOpen(false);
                }}
                className={`flex-none inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                  active
                    ? 'bg-black text-white border-black dark:bg-white dark:text-black dark:border-white'
                    : dateKey === todayKey
                    ? 'bg-sky-50 text-sky-900 border-sky-200 hover:bg-sky-100 dark:bg-sky-950/60 dark:text-sky-200 dark:border-sky-800'
                    : 'bg-neutral-50 text-neutral-800 border-neutral-200 hover:bg-neutral-100 dark:bg-zinc-900 dark:text-zinc-200 dark:border-zinc-700'
                }`}
              >
                <span>{formatChipLabel(dateKey)}</span>
                <span
                  className={`text-[10px] font-mono px-1.5 py-0.2 rounded-full ${
                    active
                      ? 'bg-white/20 text-white dark:bg-black/20 dark:text-black'
                      : 'bg-neutral-200 text-neutral-800 dark:bg-zinc-700 dark:text-zinc-100'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {selectedDate !== 'all' && (
          <button
            type="button"
            onClick={() => onSelectDate('all')}
            className="p-1.5 rounded-lg text-neutral-500 hover:text-black hover:bg-neutral-100 transition-colors cursor-pointer"
            title="Clear date filter"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Expandable Monthly Calendar Grid */}
      {isOpen && (
        <div className="mt-2 p-4 rounded-2xl border border-neutral-200 bg-white shadow-lg max-w-sm">
          {/* Month Header */}
          <div className="flex items-center justify-between mb-3">
            <button
              type="button"
              onClick={handlePrevMonth}
              className="p-1.5 rounded-lg border border-neutral-200 text-neutral-700 hover:bg-neutral-100 hover:text-black cursor-pointer"
              aria-label="Previous month"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-sm font-bold text-black tracking-tight">{monthLabel}</span>
            <button
              type="button"
              onClick={handleNextMonth}
              className="p-1.5 rounded-lg border border-neutral-200 text-neutral-700 hover:bg-neutral-100 hover:text-black cursor-pointer"
              aria-label="Next month"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Weekday Headers */}
          <div className="grid grid-cols-7 gap-1 mb-1.5 text-center">
            {WEEKDAYS.map((wd) => (
              <div key={wd} className="text-[10px] font-mono font-bold uppercase text-neutral-500 py-1">
                {wd}
              </div>
            ))}
          </div>

          {/* Day Cells */}
          <div className="grid grid-cols-7 gap-1">
            {calendarCells.map((cell, idx) => {
              if (!cell) {
                return <div key={`empty-${idx}`} className="h-10" />;
              }

              const { day, dateKey, count, isAvailable, isToday, isSelected } = cell;

              return (
                <button
                  key={dateKey}
                  type="button"
                  disabled={!isAvailable}
                  onClick={() => {
                    if (!isAvailable) return;
                    onSelectDate(dateKey);
                    setIsOpen(false);
                  }}
                  title={
                    isAvailable
                      ? `${count} ${count === 1 ? 'match' : 'matches'} available`
                      : 'No matches on this date'
                  }
                  className={`h-10 rounded-lg flex flex-col items-center justify-center text-xs font-semibold transition-all relative ${
                    !isAvailable
                      ? 'bg-neutral-50 text-neutral-300 cursor-not-allowed line-through decoration-neutral-300'
                      : isSelected
                      ? 'bg-black text-white shadow-sm cursor-pointer'
                      : isToday
                      ? 'bg-sky-50 text-sky-900 border border-sky-300 hover:bg-sky-100 cursor-pointer'
                      : 'bg-white text-black border border-neutral-200 hover:border-black hover:bg-neutral-50 cursor-pointer'
                  }`}
                >
                  <span>{day}</span>
                  {isAvailable && (
                    <span
                      className={`w-1.5 h-1.5 rounded-full mt-0.5 ${
                        isSelected ? 'bg-sky-400' : 'bg-red-600'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Legend */}
          <div className="mt-3 pt-2.5 border-t border-neutral-100 flex items-center justify-between text-[11px] text-neutral-600">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-red-600" />
                Matches available
              </span>
              <span className="inline-flex items-center gap-1 text-neutral-400 line-through">
                Blocked
              </span>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="font-semibold text-black hover:underline cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
