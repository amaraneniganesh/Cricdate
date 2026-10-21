import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin, Clock, ChevronRight, Activity } from 'lucide-react';
import Badge from '../components/Badge';
import Flag from '../components/Flag';
import SegmentControl from '../components/SegmentControl';

function formatMatchTime(ms) {
  if (!ms) return '';
  const d = new Date(Number(ms));
  if (isNaN(d.getTime())) return '';
  const now = new Date();
  const isTomorrow = d.getDate() === now.getDate() + 1 && d.getMonth() === now.getMonth();
  const isToday = d.getDate() === now.getDate() && d.getMonth() === now.getMonth();
  const timeStr = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });

  if (isToday) return `Today, ${timeStr}`;
  if (isTomorrow) return `Tomorrow, ${timeStr}`;
  return `${d.toLocaleDateString([], { month: 'short', day: 'numeric' })}, ${timeStr}`;
}

export default function Matches() {
  const [fixtures, setFixtures] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const loadFixtures = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await fetch('`https://cricdate-bnd.onrender.com/api/fixtures/live');
      const d = await res.json();
      setFixtures(d.fixtures || []);
    } catch (err) {
      console.error('Failed to load fixtures:', err);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    loadFixtures(false);
    const interval = setInterval(() => loadFixtures(true), 15000);
    return () => clearInterval(interval);
  }, []);

  const filtered = filter === 'all' ? fixtures : fixtures.filter((f) => f.status === filter);

  return (
    <div className="space-y-6">
      {/* Top Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-neutral-200 dark:border-neutral-800">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-neutral-900 dark:text-neutral-50">
            Cricket Fixtures
          </h1>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
            Real-time scores, schedules, and complete ball-by-ball coverage
          </p>
        </div>

        <div className="flex items-center gap-3">
          <SegmentControl
            value={filter}
            onChange={setFilter}
            options={[
              { label: 'All', value: 'all' },
              { label: 'Live', value: 'live' },
              { label: 'Upcoming', value: 'upcoming' },
              { label: 'Recent', value: 'completed' },
            ]}
          />
          <span className="text-xs font-mono font-medium px-2.5 py-1 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400">
            {filtered.length}
          </span>
        </div>
      </div>

      {/* Grid of Fixtures */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="h-44 rounded-2xl bg-neutral-200/60 dark:bg-neutral-900/60 animate-pulse border border-neutral-200 dark:border-neutral-800"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="p-16 text-center rounded-2xl border border-dashed border-neutral-200 dark:border-neutral-800">
          <Activity className="w-8 h-8 mx-auto text-neutral-400 mb-2 stroke-[1.5]" />
          <p className="text-sm font-medium text-neutral-600 dark:text-neutral-400">
            No matches found under this filter.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((m) => {
            const isLive = m.status === 'live';

            return (
              <div
                key={m.key}
                onClick={() => navigate(`/matches/${encodeURIComponent(m.key)}`)}
                className={`group relative flex flex-col justify-between p-5 rounded-2xl border transition-all duration-200 cursor-pointer hover:shadow-md ${
                  isLive
                    ? 'bg-white dark:bg-neutral-900 border-neutral-300 dark:border-neutral-700 hover:border-amber-500/50 dark:hover:border-amber-500/50'
                    : 'bg-white dark:bg-neutral-900 border-neutral-200/80 dark:border-neutral-800/80 hover:border-neutral-400 dark:hover:border-neutral-600'
                }`}
              >
                {/* Header: Series, Match No, Format & Status */}
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-[11px] font-mono uppercase tracking-wider text-neutral-500 dark:text-neutral-400 font-semibold truncate">
                      {m.format || 'Cricket'} {m.matchNo ? `· ${m.matchNo}` : ''}
                    </span>
                    <Badge status={m.status} text={m.statusText} />
                  </div>

                  {m.seriesName && (
                    <div className="text-xs font-medium text-neutral-400 truncate mb-4">
                      {m.seriesName}
                    </div>
                  )}

                  {/* Teams & Scores */}
                  <div className="space-y-3 py-1">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <Flag src={m.team1Flag} name={m.team1} size="w-6 h-6" textSize="text-[10px]" />
                        <span className="font-semibold text-sm text-neutral-800 dark:text-neutral-200 group-hover:text-neutral-950 dark:group-hover:text-white transition-colors">
                          {m.team1}
                        </span>
                      </div>
                      <span className="font-mono font-bold text-sm tracking-tight">
                        {m.score1 || '–'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <Flag src={m.team2Flag} name={m.team2} size="w-6 h-6" textSize="text-[10px]" />
                        <span className="font-semibold text-sm text-neutral-800 dark:text-neutral-200 group-hover:text-neutral-950 dark:group-hover:text-white transition-colors">
                          {m.team2}
                        </span>
                      </div>
                      <span className="font-mono font-bold text-sm tracking-tight">
                        {m.score2 || '–'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Footer: Start Time, Equation or Venue */}
                <div className="mt-4 pt-3 border-t border-neutral-100 dark:border-neutral-800/70 flex items-center justify-between text-xs text-neutral-500">
                  {m.status === 'upcoming' && m.startTime ? (
                    <span className="flex items-center gap-1.5 font-medium text-neutral-700 dark:text-neutral-300">
                      <Clock className="w-3.5 h-3.5 text-neutral-400" />
                      {formatMatchTime(m.startTime)}
                    </span>
                  ) : m.venue ? (
                    <span className="flex items-center gap-1.5 truncate max-w-[210px] text-neutral-500">
                      <MapPin className="w-3.5 h-3.5 flex-none text-neutral-400" />
                      <span className="truncate">{m.venue}</span>
                    </span>
                  ) : (
                    <span className="truncate text-neutral-400">{m.statusText || 'Match Overview'}</span>
                  )}

                  <div className="flex items-center gap-1 font-medium text-[11px] text-neutral-400 group-hover:text-neutral-900 dark:group-hover:text-neutral-100 transition-colors">
                    <span>View</span>
                    <ChevronRight className="w-3.5 h-3.5 transform group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}