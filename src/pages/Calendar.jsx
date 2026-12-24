import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Clock, X } from 'lucide-react';
import SegmentControl from '../components/SegmentControl';
import { toDateKey } from '../components/MatchCalendar';
import { apiUrl } from '../config/api';
import { applySeo } from '../utils/seo';

const MONTHS_MAP = {
  jan: 0, january: 0,
  feb: 1, february: 1,
  mar: 2, march: 2,
  apr: 3, april: 3,
  may: 4,
  jun: 5, june: 5,
  jul: 6, july: 6,
  aug: 7, august: 7,
  sep: 8, sept: 8, september: 8,
  oct: 9, october: 9,
  nov: 10, november: 10,
  dec: 11, december: 11,
};

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/**
 * Parse a month header like "December 2026" or "Dec 2026" into { year, month }.
 */
function parseMonthHeader(header) {
  const parts = String(header || '').trim().split(/\s+/);
  if (parts.length < 2) return null;
  const m = MONTHS_MAP[parts[0].toLowerCase()];
  const y = parseInt(parts[parts.length - 1], 10);
  if (m === undefined || Number.isNaN(y)) return null;
  return { year: y, month: m };
}

/**
 * Parse a timePeriod string (e.g. "Dec 10 - Dec 22" or "10 Dec - 22 Dec 2026")
 * relative to a fallback year/month from the section header.
 */
function parseTimePeriodRange(timePeriod, fallbackYear, fallbackMonth) {
  const tp = String(timePeriod || '').trim();
  if (!tp || !fallbackYear) return null;

  const dayTokens = [];
  // Match patterns like "Dec 10" or "10 Dec"
  const re1 = /\b([A-Za-z]{3,9})\s+(\d{1,2})\b/g;
  const re2 = /\b(\d{1,2})\s+([A-Za-z]{3,9})\b/g;

  let m;
  while ((m = re1.exec(tp)) !== null) {
    const mon = MONTHS_MAP[m[1].toLowerCase()];
    const day = parseInt(m[2], 10);
    if (mon !== undefined && day >= 1 && day <= 31) {
      dayTokens.push({ month: mon, day });
    }
  }
  if (dayTokens.length === 0) {
    while ((m = re2.exec(tp)) !== null) {
      const day = parseInt(m[1], 10);
      const mon = MONTHS_MAP[m[2].toLowerCase()];
      if (mon !== undefined && day >= 1 && day <= 31) {
        dayTokens.push({ month: mon, day });
      }
    }
  }

  if (dayTokens.length === 0) return null;

  const startTok = dayTokens[0];
  const endTok = dayTokens[dayTokens.length - 1];

  const startYear =
    fallbackMonth === 11 && startTok.month === 0
      ? fallbackYear + 1
      : fallbackYear;
  let endYear =
    endTok.month < startTok.month ? startYear + 1 : startYear;

  const start = new Date(startYear, startTok.month, startTok.day, 0, 0, 0);
  const end = new Date(endYear, endTok.month, endTok.day, 23, 59, 59);
  return { start, end };
}

export default function Calendar() {
  const [calendar, setCalendar] = useState({});
  const [type, setType] = useState('all');
  const [loading, setLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState('all');
  const [selectedDate, setSelectedDate] = useState('all'); // 'all' | 'YYYY-MM-DD'
  const [calOpen, setCalOpen] = useState(false);
  const [viewMonth, setViewMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const navigate = useNavigate();

  useEffect(() => {
    applySeo({
      title: 'Cricdate | Calendar',
      description: 'Explore the complete international and domestic cricket schedule and upcoming fixtures calendar on CricDate.',
      path: '/calendar',
    });
  }, []);

  useEffect(() => {
    setLoading(true);
    fetch(apiUrl(`/api/series/fixtures?type=${type}`))
      .then((res) => res.json())
      .then((d) => {
        setCalendar(d.calendar || {});
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [type]);

  const monthKeys = useMemo(() => Object.keys(calendar), [calendar]);

  // Precompute parsed ranges for every fixture and available date counts for the calendar picker
  const { availableDateCounts, fixtureRanges } = useMemo(() => {
    const counts = new Map();
    const ranges = new Map();

    Object.entries(calendar).forEach(([monthHeader, fixtures]) => {
      const parsedHeader = parseMonthHeader(monthHeader);
      if (!Array.isArray(fixtures)) return;

      fixtures.forEach((f) => {
        const range = parsedHeader
          ? parseTimePeriodRange(f.timePeriod, parsedHeader.year, parsedHeader.month)
          : null;
        if (range) {
          ranges.set(f.id || `${monthHeader}-${f.sf}`, range);
          // Mark each day in the range (cap at 60 days to prevent runaway loops)
          const cur = new Date(range.start.getFullYear(), range.start.getMonth(), range.start.getDate());
          let steps = 0;
          while (cur <= range.end && steps < 60) {
            const key = toDateKey(cur);
            counts.set(key, (counts.get(key) || 0) + 1);
            cur.setDate(cur.getDate() + 1);
            steps++;
          }
        }
      });
    });

    return { availableDateCounts: counts, fixtureRanges: ranges };
  }, [calendar]);

  const todayKey = useMemo(() => toDateKey(new Date()), []);

  const calendarCells = useMemo(() => {
    const year = viewMonth.getFullYear();
    const month = viewMonth.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const cells = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let day = 1; day <= daysInMonth; day++) {
      const d = new Date(year, month, day);
      const key = toDateKey(d);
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

  // Filter calendar entries by selectedMonth and/or selectedDate
  const filteredCalendar = useMemo(() => {
    const entries = Object.entries(calendar);
    const result = [];

    let selectedDateObj = null;
    if (selectedDate !== 'all') {
      const [y, m, d] = selectedDate.split('-').map(Number);
      selectedDateObj = new Date(y, m - 1, d, 12, 0, 0);
    }

    entries.forEach(([month, fixtures]) => {
      if (selectedMonth !== 'all' && month !== selectedMonth) return;
      if (!Array.isArray(fixtures)) return;

      const filteredList = selectedDateObj
        ? fixtures.filter((f) => {
            const range = fixtureRanges.get(f.id || `${month}-${f.sf}`);
            if (!range) return false;
            return selectedDateObj >= range.start && selectedDateObj <= range.end;
          })
        : fixtures;

      if (filteredList.length > 0) {
        result.push([month, filteredList]);
      }
    });

    return result;
  }, [calendar, selectedMonth, selectedDate, fixtureRanges]);

  const selectedDateLabel = useMemo(() => {
    if (selectedDate === 'all') return 'Select Date';
    const [y, m, d] = selectedDate.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }, [selectedDate]);

  return (
    <div className="space-y-6 md-rise">
      {/* Title & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-200">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl tracking-wide text-black flex items-center gap-2.5">
            <CalendarIcon className="w-6 h-6 text-sky-600" />
            <span>CRICKET FIXTURES CALENDAR</span>
          </h1>
        </div>
        <div>
          <SegmentControl
            value={type}
            onChange={(val) => {
              setType(val);
              setSelectedMonth('all');
              setSelectedDate('all');
            }}
            options={[
              { label: 'All Fixtures', value: 'all' },
              { label: 'International', value: 'international' },
              { label: 'Domestic', value: 'domestic' },
            ]}
          />
        </div>
      </div>

      {/* Calendar Date & Month Filter Bar */}
      {!loading && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2 p-2.5 rounded-xl border border-neutral-200 bg-white">
            <button
              type="button"
              onClick={() => setCalOpen((v) => !v)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                calOpen || selectedDate !== 'all'
                  ? 'bg-black text-white border-black'
                  : 'bg-neutral-50 text-black border-neutral-200 hover:bg-neutral-100'
              }`}
            >
              <CalendarIcon className="w-3.5 h-3.5" />
              <span>{selectedDateLabel}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSelectedMonth('all');
                setSelectedDate('all');
                setCalOpen(false);
              }}
              className={`px-3 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                selectedMonth === 'all' && selectedDate === 'all'
                  ? 'bg-black text-white border-black'
                  : 'bg-white text-neutral-700 border-neutral-200 hover:bg-neutral-100'
              }`}
            >
              All Months
            </button>

            <div className="h-5 w-px bg-neutral-200 hidden sm:block" />

            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none py-0.5 flex-1 min-w-0">
              {monthKeys.map((mKey) => {
                const active = selectedMonth === mKey;
                return (
                  <button
                    key={mKey}
                    type="button"
                    onClick={() => {
                      setSelectedMonth(active ? 'all' : mKey);
                      setSelectedDate('all');
                      const parsed = parseMonthHeader(mKey);
                      if (parsed) {
                        setViewMonth(new Date(parsed.year, parsed.month, 1));
                      }
                    }}
                    className={`flex-none px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                      active
                        ? 'bg-black text-white border-black'
                        : 'bg-neutral-50 text-neutral-800 border-neutral-200 hover:bg-neutral-100'
                    }`}
                  >
                    {mKey}
                  </button>
                );
              })}
            </div>

            {(selectedDate !== 'all' || selectedMonth !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setSelectedDate('all');
                  setSelectedMonth('all');
                }}
                className="p-1.5 rounded-lg text-neutral-500 hover:text-black hover:bg-neutral-100 cursor-pointer"
                title="Clear calendar filter"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {calOpen && (
            <div className="p-4 rounded-2xl border border-neutral-200 bg-white shadow-lg max-w-sm">
              <div className="flex items-center justify-between mb-3">
                <button
                  type="button"
                  onClick={() => setViewMonth((p) => new Date(p.getFullYear(), p.getMonth() - 1, 1))}
                  className="p-1.5 rounded-lg border border-neutral-200 text-neutral-700 hover:bg-neutral-100 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-sm font-bold text-black">
                  {viewMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                </span>
                <button
                  type="button"
                  onClick={() => setViewMonth((p) => new Date(p.getFullYear(), p.getMonth() + 1, 1))}
                  className="p-1.5 rounded-lg border border-neutral-200 text-neutral-700 hover:bg-neutral-100 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-7 gap-1 mb-1.5 text-center">
                {WEEKDAYS.map((wd) => (
                  <div key={wd} className="text-[10px] font-mono font-bold uppercase text-neutral-500 py-1">
                    {wd}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1">
                {calendarCells.map((cell, idx) => {
                  if (!cell) return <div key={`empty-${idx}`} className="h-10" />;
                  const { day, dateKey, count, isAvailable, isToday, isSelected } = cell;
                  return (
                    <button
                      key={dateKey}
                      type="button"
                      disabled={!isAvailable}
                      onClick={() => {
                        if (!isAvailable) return;
                        setSelectedDate(dateKey);
                        setSelectedMonth('all');
                        setCalOpen(false);
                      }}
                      title={isAvailable ? `${count} series active` : 'No fixtures on this date'}
                      className={`h-10 rounded-lg flex flex-col items-center justify-center text-xs font-semibold transition-all ${
                        !isAvailable
                          ? 'bg-neutral-50 text-neutral-300 cursor-not-allowed line-through'
                          : isSelected
                          ? 'bg-black text-white cursor-pointer'
                          : isToday
                          ? 'bg-sky-50 text-sky-900 border border-sky-300 cursor-pointer'
                          : 'bg-white text-black border border-neutral-200 hover:border-black cursor-pointer'
                      }`}
                    >
                      <span>{day}</span>
                      {isAvailable && (
                        <span className={`w-1.5 h-1.5 rounded-full mt-0.5 ${isSelected ? 'bg-sky-400' : 'bg-red-600'}`} />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {loading ? (
        <div className="space-y-6">
          <div className="h-6 w-32 md-skel rounded" />
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-28 md-skel" />
            ))}
          </div>
        </div>
      ) : filteredCalendar.length === 0 ? (
        <div className="p-12 text-center rounded-2xl border border-dashed border-neutral-200 bg-neutral-50 space-y-3">
          <CalendarIcon className="w-8 h-8 mx-auto text-neutral-400" />
          <p className="text-sm font-bold text-black">No series found for this selection</p>
          <button
            type="button"
            onClick={() => {
              setSelectedDate('all');
              setSelectedMonth('all');
            }}
            className="md-btn md-btn-red text-xs"
          >
            Show All Fixtures
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {filteredCalendar.map(([month, fixtures]) => (
            <section key={month} className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="md-dot md-dot-cyan" />
                <h3 className="font-display text-xl tracking-wider uppercase text-black flex items-center gap-2">
                  <span>{month}</span>
                  <span className="text-xs font-mono text-neutral-500 font-normal">
                    ({fixtures?.length || 0} Events)
                  </span>
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
                {fixtures.map((f) => (
                  <div
                    key={f.id}
                    onClick={() => navigate(`/series/${f.sf}`)}
                    className="md-card p-4 cursor-pointer flex flex-col justify-between group hover:border-black transition-all"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="md-tag md-tag-gold font-mono text-[9px]">
                          {f.hostTeam ? `HOST: ${f.hostTeam}` : 'FIXTURE'}
                        </span>
                        <span className="text-[10px] font-mono text-neutral-500 flex items-center gap-1">
                          <Clock className="w-3 h-3 text-amber-600" />
                          <span>{f.timePeriod}</span>
                        </span>
                      </div>
                      <p className="font-bold text-sm text-black group-hover:text-sky-700 transition-colors line-clamp-2">
                        {f.seriesName}
                      </p>
                    </div>

                    <div className="pt-3 mt-3 border-t border-neutral-100 flex items-center justify-between text-[11px] font-bold tracking-wider uppercase text-neutral-500 group-hover:text-sky-700">
                      <span>View Fixture</span>
                      <ChevronRight className="w-3.5 h-3.5 transform group-hover:translate-x-1 transition-transform text-sky-600" />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
