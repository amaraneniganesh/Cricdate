import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  MapPin,
  Clock,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  ChevronUp,
  Star,
  Search,
  RefreshCw,
  Zap,
  Radio,
  Trophy,
  Grid,
  List,
  Activity,
  X,
  Flame,
  ArrowUpRight,
  Calendar as CalendarIcon,
} from 'lucide-react';
import Flag from '../components/Flag';

// Helper: Batting indicator SVG icon
function BatIcon({ className = 'w-3.5 h-3.5 text-amber-500 flex-none' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      stroke="none"
      title="Currently batting"
    >
      <path d="M19.8 2.2a2.4 2.4 0 0 0-3.4 0L7.5 11.1a2 2 0 0 0-.5 1.1l-2.8 9a.5.5 0 0 0 .6.6l9-2.8a2 2 0 0 0 1.1-.5l8.9-8.9a2.4 2.4 0 0 0 0-3.4l-4-4zm-8.8 15.6l-3.3 1 1-3.3 7.8-7.8 2.3 2.3-7.8 7.8z" />
    </svg>
  );
}

// Helper: Check if match involves India (Men, Women, India A, U19)
function isIndiaMatch(match) {
  if (!match) return false;
  const keys = [match.team1Key, match.team2Key].map((k) => String(k || '').trim().toUpperCase());
  if (keys.includes('O') || keys.includes('16') || keys.includes('M1')) return true;
  const str = [match.team1, match.team2, match.team1Short, match.team2Short].join(' ').toLowerCase();
  return (
    str.includes('india') ||
    str.includes('ind') ||
    str.startsWith('ind-') ||
    str.includes('ind-w') ||
    str.includes('ind-a')
  );
}

// Helper: Format raw match time to human-readable string
function formatMatchTime(ms) {
  if (!ms) return '';
  const d = new Date(Number(ms));
  if (isNaN(d.getTime())) return '';
  const now = new Date();
  const isTomorrow = d.getDate() === now.getDate() + 1 && d.getMonth() === now.getMonth();
  const isToday = d.getDate() === now.getDate() && d.getMonth() === now.getMonth();
  const isYesterday = d.getDate() === now.getDate() - 1 && d.getMonth() === now.getMonth();
  const timeStr = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });

  if (isToday) return `Today, ${timeStr}`;
  if (isTomorrow) return `Tomorrow, ${timeStr}`;
  if (isYesterday) return `Yesterday, ${timeStr}`;
  return `${d.toLocaleDateString([], { month: 'short', day: 'numeric' })}, ${timeStr}`;
}

// Helper: Parse score & overs for clean display e.g. "169/10(43.3)" -> { score: "169", overs: "43.3" }
function splitScoreAndOvers(str) {
  if (!str || typeof str !== 'string' || str === '–' || str === '-') {
    return { score: 'Yet to bat', overs: '', hasBatted: false };
  }
  const clean = str.trim().replace(/^!/, '');
  const m = clean.match(/^(\d+(?:[\/-]\d+)?)\s*(?:\(?([\d.]+)\)?)?/);
  if (m) {
    let displayScore = m[1].replace('/', '-');
    if (displayScore.endsWith('-10')) {
      displayScore = displayScore.replace('-10', '');
    }
    const overs = m[2] ? m[2] : '';
    return { score: displayScore, overs, hasBatted: true };
  }
  return { score: clean, overs: '', hasBatted: true };
}

// Helper: Parse numeric score parts for chase equations
function parseCricketScoreParts(str) {
  if (!str || typeof str !== 'string') return null;
  const clean = str.replace(/^!/, '').trim();
  const m = clean.match(/^(\d+)(?:[\/-](\d+))?/);
  if (!m) return null;
  const runs = parseInt(m[1], 10);
  const wickets = m[2] ? parseInt(m[2], 10) : 0;
  let balls = 0;
  const ovMatch = clean.match(/[\(\s]([\d.]+)/);
  if (ovMatch) {
    const parts = ovMatch[1].split('.');
    const comp = parseInt(parts[0] || '0', 10);
    const rem = parseInt(parts[1] || '0', 10);
    balls = comp * 6 + rem;
  }
  return { runs, wickets, balls };
}

// Helper: Compute live chase equation or status description
function computeMatchEquation(match) {
  if (match.status !== 'live') return match.statusText || '';
  const res = String(match.statusText || '').toLowerCase();
  if (
    res.includes('delay') ||
    res.includes('stopped') ||
    res.includes('rain') ||
    res.includes('break') ||
    res.includes('stumps') ||
    res.includes('lunch') ||
    res.includes('tea') ||
    res.includes('air') ||
    res.includes('over') ||
    res.includes('run') ||
    res.includes('ball') ||
    res.includes('wicket') ||
    res.includes('wkt') ||
    res.includes('four') ||
    res.includes('six')
  ) {
    return match.statusText;
  }

  const p1 = parseCricketScoreParts(match.score1);
  const p2 = parseCricketScoreParts(match.score2);

  if (p1 && p2 && p2.balls > 0) {
    const fo = String(match.format || '').toUpperCase();
    const maxOvers = fo.includes('T20') ? 20 : fo.includes('ODI') ? 50 : 0;
    const maxBalls = maxOvers * 6;
    if (maxBalls > 0) {
      const target = p1.runs + 1;
      const needed = target - p2.runs;
      const ballsLeft = Math.max(0, maxBalls - p2.balls);
      if (needed > 0 && ballsLeft > 0) {
        return `${needed} runs needed in ${ballsLeft} balls`;
      }
      if (needed <= 0) {
        return `${match.team2Short || match.team2} won the match`;
      }
    }
  }
  return match.statusText || 'In Progress';
}

// Helper: Format date key 'YYYY-MM-DD'
function toDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// Helper: Generate 7 consecutive days centered on Today
function generateDateStrip() {
  const days = [];
  const today = new Date();
  for (let i = -2; i <= 4; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    const dateKey = toDateKey(d);
    let label = d.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase();
    if (i === 0) label = 'TODAY';
    else if (i === -1) label = 'YEST';
    else if (i === 1) label = 'TOMO';

    days.push({
      dateKey,
      label,
      dayNum: d.getDate(),
      monthStr: d.toLocaleDateString('en-US', { month: 'short' }).toUpperCase(),
      isToday: i === 0,
      fullDate: d,
    });
  }
  return days;
}

export default function Matches() {
  const navigate = useNavigate();

  const [fixtures, setFixtures] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);

  // Filters & Controls
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'live' | 'upcoming' | 'completed' | 'starred'
  const [selectedDate, setSelectedDate] = useState('all'); // 'all' | 'YYYY-MM-DD'
  const [formatFilter, setFormatFilter] = useState('all'); // 'all' | 'T20' | 'ODI' | 'TEST' | 'LEAGUE'
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState(() => localStorage.getItem('cricdate_view_mode') || 'grid'); // 'grid' | 'compact'
  const [groupBySeries, setGroupBySeries] = useState(true);
  const [collapsedSeries, setCollapsedSeries] = useState(new Set());

  // Favorites (Stored in localStorage)
  const [favorites, setFavorites] = useState(() => {
    try {
      const stored = localStorage.getItem('cricdate_starred_matches');
      return stored ? new Set(JSON.parse(stored)) : new Set();
    } catch {
      return new Set();
    }
  });

  const toggleFavorite = (matchKey, e) => {
    e.stopPropagation();
    setFavorites((prev) => {
      const next = new Set(prev);
      if (next.has(matchKey)) next.delete(matchKey);
      else next.add(matchKey);
      try {
        localStorage.setItem('cricdate_starred_matches', JSON.stringify([...next]));
      } catch {}
      return next;
    });
  };

  const toggleSeriesCollapse = (seriesName) => {
    setCollapsedSeries((prev) => {
      const next = new Set(prev);
      if (next.has(seriesName)) next.delete(seriesName);
      else next.add(seriesName);
      return next;
    });
  };

  const handleViewChange = (mode) => {
    setViewMode(mode);
    try {
      localStorage.setItem('cricdate_view_mode', mode);
    } catch {}
  };

  // Load Fixtures with local first, fallback to production backend
  const loadFixtures = async (silent = false) => {
    if (!silent) setLoading(true);
    else setIsRefreshing(true);

    try {
      let data = null;
      try {
        const prodRes = await fetch('https://cricdate-bnd.onrender.com/api/fixtures/live', {
          signal: AbortSignal.timeout(6000),
        });
        if (prodRes.ok) {
          const json = await prodRes.json();
          if (json && Array.isArray(json.fixtures)) data = json;
        }
      } catch {}

      if (!data) {
        try {
          const fallbackRes = await fetch('/api/fixtures/live');
          if (fallbackRes.ok) {
            const json = await fallbackRes.json();
            if (json && Array.isArray(json.fixtures)) data = json;
          }
        } catch {}
      }

      setFixtures(data?.fixtures || []);
      setLastUpdated(new Date());
    } catch (err) {
      console.error('Failed to load fixtures:', err);
    } finally {
      if (!silent) setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadFixtures(false);
    const interval = setInterval(() => loadFixtures(true), 12000);
    return () => clearInterval(interval);
  }, []);

  const dateStrip = useMemo(() => generateDateStrip(), []);

  // Filtered Matches
  const filteredMatches = useMemo(() => {
    return fixtures.filter((m) => {
      // 1. Status Filter
      if (statusFilter === 'live' && m.status !== 'live') return false;
      if (statusFilter === 'upcoming' && m.status !== 'upcoming') return false;
      if (statusFilter === 'completed' && m.status !== 'completed') return false;
      if (statusFilter === 'starred' && !favorites.has(m.key)) return false;

      // 2. Date Filter (skip if viewing all or filtering for Live)
      if (selectedDate !== 'all' && statusFilter !== 'live') {
        const matchDateKey = m.startTime
          ? toDateKey(new Date(Number(m.startTime)))
          : null;
        if (matchDateKey && matchDateKey !== selectedDate) {
          const todayKey = toDateKey(new Date());
          if (selectedDate === todayKey && m.status === 'live') {
            // Keep live matches visible when Today is selected
          } else {
            return false;
          }
        }
      }

      // 3. Format Filter
      if (formatFilter !== 'all') {
        const fo = String(m.format || '').toUpperCase();
        if (formatFilter === 'T20' && !fo.includes('T20')) return false;
        if (formatFilter === 'ODI' && !fo.includes('ODI')) return false;
        if (formatFilter === 'TEST' && !fo.includes('TEST')) return false;
        if (formatFilter === 'LEAGUE' && (fo.includes('TEST') || fo.includes('ODI'))) return false;
      }

      // 4. Search Filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const t1 = String(m.team1 || '').toLowerCase();
        const t2 = String(m.team2 || '').toLowerCase();
        const s = String(m.seriesName || '').toLowerCase();
        const v = String(m.venue || '').toLowerCase();
        if (!t1.includes(q) && !t2.includes(q) && !s.includes(q) && !v.includes(q)) {
          return false;
        }
      }

      return true;
    });
  }, [fixtures, statusFilter, selectedDate, formatFilter, searchQuery, favorites]);

  // Status counts for badge counters
  const counts = useMemo(() => {
    let live = 0, upcoming = 0, completed = 0, starred = 0;
    fixtures.forEach((f) => {
      if (f.status === 'live') live++;
      else if (f.status === 'upcoming') upcoming++;
      else if (f.status === 'completed') completed++;
      if (favorites.has(f.key)) starred++;
    });
    return { all: fixtures.length, live, upcoming, completed, starred };
  }, [fixtures, favorites]);

  // Spotlight / Featured Hero Match:
  // "irrespective of match I want India matches to be in hero section, if no India match then other matches"
  const spotlightMatch = useMemo(() => {
    const indiaMatches = fixtures.filter(isIndiaMatch);
    if (indiaMatches.length > 0) {
      // Prioritize Senior India Men/Women over 'A' / 'U19' teams
      const isSeniorIndia = (m) => {
        const keys = [m.team1Key, m.team2Key].map((k) => String(k || '').toUpperCase());
        if (keys.includes('O') || keys.includes('16')) return true;
        const str = [m.team1, m.team2, m.team1Short, m.team2Short].join(' ').toLowerCase();
        return (str.includes('india') || str.includes('ind')) && !str.includes(' a') && !str.includes('-a') && !str.includes(' u19');
      };

      const seniorMatches = indiaMatches.filter(isSeniorIndia);
      const pool = seniorMatches.length > 0 ? seniorMatches : indiaMatches;

      // Priority: Live India > Upcoming India > Completed India
      const liveIndia = pool.find((m) => m.status === 'live');
      const upcomingIndia = pool.find((m) => m.status === 'upcoming');
      const completedIndia = pool.find((m) => m.status === 'completed');
      return liveIndia || upcomingIndia || completedIndia || pool[0];
    }
    // If no India match exists in fixtures:
    const liveMatches = fixtures.filter((f) => f.status === 'live');
    if (liveMatches.length > 0) {
      return liveMatches[0];
    }
    return fixtures[0] || null;
  }, [fixtures]);

  // Live Matches list for the Crex-style Top Matches horizontal carousel
  const liveMatches = useMemo(() => {
    return fixtures.filter((f) => f.status === 'live');
  }, [fixtures]);

  // Matches grouped by Tournament / Series
  const groupedBySeries = useMemo(() => {
    const map = new Map();
    filteredMatches.forEach((m) => {
      const sName = m.seriesName?.trim() || 'Other Fixtures & Series';
      if (!map.has(sName)) {
        map.set(sName, {
          seriesName: sName,
          format: m.format,
          matches: [],
        });
      }
      map.get(sName).matches.push(m);
    });
    return Array.from(map.values());
  }, [filteredMatches]);

  return (
    <div className="space-y-6 pb-12 max-w-7xl mx-auto md-rise">
      {/* ================= 1. HEADER & CONTROLS ================= */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pt-1">
        <div>
          <span className="md-label">MATCH CENTER // REAL-TIME FIXTURES</span>
          <div className="flex items-center gap-3 mt-1">
            <h1 className="font-display text-4xl sm:text-5xl tracking-wide text-[#f5f6ff] flex items-center gap-3">
              <span>MATCHES</span>
            </h1>

            {/* Glowing Live Count Badge */}
            {counts.live > 0 && (
              <div className="md-tag md-tag-red">
                <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                <span>{counts.live} LIVE</span>
              </div>
            )}
          </div>
          <p className="text-xs font-mono text-[#7d8099] mt-1">
            Real-time cricket scores, live ball feeds, commentary & tournament schedules
          </p>
        </div>

        {/* Action Controls: Refresh, View Switcher & Series Grouping */}
        <div className="flex items-center flex-wrap gap-2.5 self-start lg:self-center">
          {/* Refresh Button */}
          <button
            onClick={() => loadFixtures(true)}
            disabled={isRefreshing}
            className="md-btn md-btn-ghost text-xs"
            title="Refresh live fixtures"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-[#1fe0ff]' : ''}`} />
            <span>{isRefreshing ? 'Syncing...' : 'Sync'}</span>
          </button>

          {/* Group By Tournament Toggle */}
          <button
            onClick={() => setGroupBySeries((prev) => !prev)}
            className={`md-btn text-xs ${
              groupBySeries
                ? 'md-btn-red text-white'
                : 'md-btn-ghost'
            }`}
            title="Group fixtures by Tournament / Series"
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>Tournaments</span>
          </button>

          {/* View Mode Switcher: Cards vs Compact List */}
          <div className="flex items-center p-1 rounded-lg border border-white/[0.08] bg-white/[0.03]">
            <button
              onClick={() => handleViewChange('grid')}
              className={`p-1.5 rounded transition-all cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-gradient-to-r from-[#ff2b4a] to-[#a3001c] text-white shadow-xs'
                  : 'text-[#7d8099] hover:text-[#f5f6ff]'
              }`}
              title="Cards Grid View"
            >
              <Grid className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => handleViewChange('compact')}
              className={`p-1.5 rounded transition-all cursor-pointer ${
                viewMode === 'compact'
                  ? 'bg-gradient-to-r from-[#ff2b4a] to-[#a3001c] text-white shadow-xs'
                  : 'text-[#7d8099] hover:text-[#f5f6ff]'
              }`}
              title="Compact Match List"
            >
              <List className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* ================= 2. DATE STRIP CAROUSEL ================= */}
      <div className="relative border border-white/[0.08] rounded-xl bg-white/[0.02] backdrop-blur-md p-2">
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none py-0.5">
          <button
            onClick={() => setSelectedDate('all')}
            className={`flex-none px-4 py-2 rounded-lg text-xs font-hud font-bold uppercase tracking-wider transition-all cursor-pointer ${
              selectedDate === 'all'
                ? 'bg-gradient-to-r from-[#ff2b4a] to-[#a3001c] text-white shadow-[0_4px_12px_rgba(255,43,74,0.5)]'
                : 'text-[#7d8099] hover:text-[#f5f6ff] hover:bg-white/[0.04]'
            }`}
          >
            All Dates
          </button>

          <div className="h-6 w-px bg-white/[0.08] mx-1 flex-none" />

          {dateStrip.map((item) => {
            const isSelected = selectedDate === item.dateKey;
            return (
              <button
                key={item.dateKey}
                onClick={() => {
                  setSelectedDate(item.dateKey);
                  if (statusFilter === 'live') {
                    setStatusFilter('all');
                  }
                }}
                className={`flex-1 min-w-[76px] md:min-w-[90px] py-1.5 px-2 rounded-lg flex flex-col items-center justify-center transition-all cursor-pointer border ${
                  isSelected
                    ? 'bg-gradient-to-r from-[#ff2b4a] to-[#a3001c] text-white border-transparent shadow-[0_4px_12px_rgba(255,43,74,0.5)]'
                    : item.isToday
                    ? 'bg-[#1fe0ff]/10 border-[#1fe0ff]/30 text-[#1fe0ff] hover:bg-[#1fe0ff]/15'
                    : 'bg-transparent border-transparent text-[#7d8099] hover:text-[#f5f6ff] hover:bg-white/[0.04]'
                }`}
              >
                <span
                  className={`text-[9px] tracking-wider uppercase font-mono font-semibold ${
                    isSelected
                      ? 'text-white/80'
                      : item.isToday
                      ? 'text-[#1fe0ff]'
                      : 'text-[#7d8099]'
                  }`}
                >
                  {item.label}
                </span>
                <span className="text-sm font-extrabold font-mono mt-0.5">
                  {item.dayNum} {item.monthStr}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ================= 3. SPOTLIGHT HERO: ALWAYS INDIA MATCH IF PRESENT ================= */}
      {spotlightMatch && (
        <div
          onClick={() => navigate(`/matches/${encodeURIComponent(spotlightMatch.key)}`)}
          className="md-panel p-6 md:p-8 cursor-pointer group hover:border-[#1fe0ff]/60 transition-all duration-300"
        >
          {/* Top Row: Format, Series, Venue & Status Badge */}
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs mb-6 relative z-10 border-b border-white/[0.08] pb-3">
            <div className="flex items-center gap-2">
              {isIndiaMatch(spotlightMatch) ? (
                <span className="md-tag md-tag-red flex items-center gap-1 font-mono">
                  <Flame className="w-3 h-3 text-white" />
                  <span>INDIA SPOTLIGHT</span>
                </span>
              ) : (
                <span className="md-tag md-tag-gold font-mono">
                  FEATURED MATCH
                </span>
              )}

              <span className="md-tag md-tag-cyan font-mono">
                {spotlightMatch.format || 'CRICKET'}
              </span>
              <span className="text-[#7d8099]">·</span>
              <span className="font-hud font-bold text-[#f5f6ff] tracking-wide truncate max-w-[260px] md:max-w-md">
                {spotlightMatch.seriesName}
              </span>
            </div>

            <div className="flex items-center gap-3">
              {spotlightMatch.venue && (
                <div className="hidden sm:flex items-center gap-1 text-[#7d8099] text-xs font-mono">
                  <MapPin className="w-3.5 h-3.5 text-[#1fe0ff]" />
                  <span className="truncate max-w-[220px]">{spotlightMatch.venue}</span>
                </div>
              )}

              {/* Status Badge */}
              {spotlightMatch.status === 'live' ? (
                <div className="md-tag md-tag-red">
                  <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                  <span>{spotlightMatch.statusText || 'LIVE NOW'}</span>
                </div>
              ) : spotlightMatch.status === 'completed' ? (
                <div className="md-tag md-tag-cyan">
                  <Trophy className="w-3 h-3 text-[#001a20]" />
                  <span>{spotlightMatch.statusText || 'Finished'}</span>
                </div>
              ) : (
                <div className="md-tag md-tag-mute font-mono">
                  <Clock className="w-3 h-3 text-[#ffc23d]" />
                  <span>{formatMatchTime(spotlightMatch.startTime) || 'Upcoming'}</span>
                </div>
              )}
            </div>
          </div>

          {/* Center Showcase: Teams & Scores */}
          <div className="grid grid-cols-1 md:grid-cols-11 items-center gap-6 relative z-10 py-2">
            {/* Team 1 */}
            <div className="md:col-span-5 flex items-center gap-4">
              <Flag src={spotlightMatch.team1Flag} name={spotlightMatch.team1} size="w-14 h-14 md:w-16 md:h-16" />
              <div>
                <h3 className="font-display text-2xl sm:text-4xl text-[#f5f6ff] tracking-wide group-hover:text-[#1fe0ff] transition-colors">
                  {spotlightMatch.team1}
                </h3>
                <div className="text-2xl sm:text-3xl font-mono font-bold text-[#1fe0ff] tracking-tight mt-0.5">
                  {splitScoreAndOvers(spotlightMatch.score1).score !== 'Yet to bat' ? (
                    <span>
                      {splitScoreAndOvers(spotlightMatch.score1).score}
                      {splitScoreAndOvers(spotlightMatch.score1).overs && (
                        <span className="text-sm text-[#7d8099] ml-1.5 font-normal">
                          ({splitScoreAndOvers(spotlightMatch.score1).overs} ov)
                        </span>
                      )}
                    </span>
                  ) : (
                    <span className="text-sm font-mono text-[#7d8099]">
                      {spotlightMatch.status === 'upcoming' ? 'Upcoming' : 'Yet to bat'}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* VS Middle Pillar */}
            <div className="md:col-span-1 text-center font-display text-2xl text-[#7d8099] hidden md:block">
              VS
            </div>

            {/* Team 2 */}
            <div className="md:col-span-5 flex items-center justify-between md:justify-end gap-4 text-right">
              <div className="order-2 md:order-1">
                <h3 className="font-display text-2xl sm:text-4xl text-[#f5f6ff] tracking-wide group-hover:text-[#1fe0ff] transition-colors">
                  {spotlightMatch.team2}
                </h3>
                <div className="text-2xl sm:text-3xl font-mono font-bold text-[#1fe0ff] tracking-tight mt-0.5">
                  {splitScoreAndOvers(spotlightMatch.score2).score !== 'Yet to bat' ? (
                    <span>
                      {splitScoreAndOvers(spotlightMatch.score2).score}
                      {splitScoreAndOvers(spotlightMatch.score2).overs && (
                        <span className="text-sm text-[#7d8099] ml-1.5 font-normal">
                          ({splitScoreAndOvers(spotlightMatch.score2).overs} ov)
                        </span>
                      )}
                    </span>
                  ) : (
                    <span className="text-sm font-mono text-[#7d8099]">
                      {spotlightMatch.status === 'upcoming' ? 'Upcoming' : 'Yet to bat'}
                    </span>
                  )}
                </div>
              </div>
              <div className="order-1 md:order-2">
                <Flag src={spotlightMatch.team2Flag} name={spotlightMatch.team2} size="w-14 h-14 md:w-16 md:h-16" />
              </div>
            </div>
          </div>

          {/* Bottom Banner: Status Note & Enter Match Center */}
          <div className="mt-6 pt-4 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-3 text-xs relative z-10">
            <div className="flex items-center gap-2 text-[#c4c6d8] font-hud">
              <Activity className="w-3.5 h-3.5 text-[#1fe0ff]" />
              <span className="font-semibold">
                {spotlightMatch.status === 'live'
                  ? computeMatchEquation(spotlightMatch)
                  : spotlightMatch.statusText || 'Click to view full scorecard and match overview'}
              </span>
            </div>

            <div className="flex items-center gap-1.5 font-hud font-bold uppercase tracking-wider text-[#1fe0ff] group-hover:text-white transition-colors">
              <span>Enter Match Center</span>
              <ArrowUpRight className="w-4 h-4 transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
            </div>
          </div>
        </div>
      )}

      {/* ================= 4. CREX-STYLE TOP LIVE MATCHES ROW ================= */}
      {liveMatches.length > 0 && (
        <div className="space-y-3 pt-1">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="md-dot md-dot-red" />
              <span className="font-hud font-bold text-sm tracking-wider uppercase text-[#f5f6ff]">
                Live Cricket Broadcasts
              </span>
              <div className="md-tag md-tag-red">
                <span>Live ({liveMatches.length})</span>
              </div>
            </div>
          </div>

          {/* Sleek horizontal cards */}
          <div className="flex items-stretch gap-3.5 overflow-x-auto pb-2 scrollbar-none snap-x">
            {liveMatches.map((m) => (
              <div key={m.key} className="snap-start flex-none w-[320px] sm:w-[360px]">
                <MatchCard
                  match={m}
                  isStarred={favorites.has(m.key)}
                  onToggleStar={(e) => toggleFavorite(m.key, e)}
                  onClick={() => navigate(`/matches/${encodeURIComponent(m.key)}`)}
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ================= 5. FILTER PILLS & SEARCH ================= */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-1">
        {/* Status Filters: All, Live, Upcoming, Finished, Starred */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          {[
            { id: 'all', label: 'All Matches', count: counts.all, icon: null },
            { id: 'live', label: 'Live', count: counts.live, icon: Radio, isLive: true },
            { id: 'upcoming', label: 'Upcoming', count: counts.upcoming, icon: Clock },
            { id: 'completed', label: 'Finished', count: counts.completed, icon: Trophy },
            { id: 'starred', label: 'Starred', count: counts.starred, icon: Star, isStar: true },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  setStatusFilter(tab.id);
                  if (tab.id === 'live') {
                    setSelectedDate('all');
                  }
                }}
                className={`flex-none px-3.5 py-2 text-xs font-hud font-bold tracking-wider uppercase transition-all cursor-pointer flex items-center gap-1.5 rounded-lg border ${
                  active
                    ? 'bg-gradient-to-r from-[#ff2b4a] to-[#a3001c] text-white border-transparent shadow-[0_4px_15px_-4px_rgba(255,43,74,0.7)]'
                    : 'bg-white/[0.03] border-white/[0.08] text-[#7d8099] hover:text-[#f5f6ff] hover:bg-white/[0.06]'
                }`}
              >
                {Icon && (
                  <Icon
                    className={`w-3.5 h-3.5 ${
                      tab.isLive
                        ? 'text-[#ff2b4a] animate-pulse'
                        : tab.isStar
                        ? 'text-[#ffc23d] fill-[#ffc23d]'
                        : 'text-[#7d8099]'
                    }`}
                  />
                )}
                <span>{tab.label}</span>
                <span
                  className={`text-[10px] font-mono font-bold px-1.5 py-0.2 rounded ${
                    active
                      ? 'bg-black/40 text-white'
                      : 'bg-white/[0.06] text-[#7d8099]'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Search Bar & Format Chips */}
        <div className="flex items-center gap-2.5">
          {/* Format Selectors */}
          <div className="hidden sm:flex items-center gap-1 p-1 rounded-lg border border-white/[0.08] bg-white/[0.03] text-xs font-hud font-bold uppercase">
            {[
              { id: 'all', label: 'All' },
              { id: 'T20', label: 'T20' },
              { id: 'ODI', label: 'ODI' },
              { id: 'TEST', label: 'Test' },
            ].map((fmt) => (
              <button
                key={fmt.id}
                onClick={() => setFormatFilter(fmt.id)}
                className={`px-2.5 py-1 rounded transition-all cursor-pointer ${
                  formatFilter === fmt.id
                    ? 'bg-gradient-to-r from-[#ff2b4a] to-[#a3001c] text-white shadow-xs'
                    : 'text-[#7d8099] hover:text-[#f5f6ff]'
                }`}
              >
                {fmt.label}
              </button>
            ))}
          </div>

          {/* Quick Search Input */}
          <div className="relative flex-1 sm:w-60">
            <Search className="w-3.5 h-3.5 text-[#7d8099] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search teams, series..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-7 py-2 text-xs rounded-lg border border-white/[0.08] bg-white/[0.03] text-[#f5f6ff] placeholder-[#7d8099] focus:outline-none focus:border-[#1fe0ff] transition-colors font-hud"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#7d8099] hover:text-[#f5f6ff]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ================= 6. SKELETON / LOADING ANIMATION ================= */}
      {loading ? (
        <div className="space-y-6">
          <div className="p-8 rounded-3xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 flex flex-col items-center justify-center text-center space-y-4 shadow-sm animate-shimmer">
            <div className="relative flex items-center justify-center">
              <span className="w-16 h-16 rounded-full bg-sky-500/10 border-2 border-sky-500/30 animate-ping absolute" />
              <div className="w-14 h-14 rounded-full bg-gradient-to-tr from-sky-600 to-indigo-600 flex items-center justify-center shadow-lg relative z-10 text-white">
                <Activity className="w-7 h-7 animate-pulse" />
              </div>
            </div>
            <div className="space-y-1">
              <h3 className="font-bold text-base text-neutral-900 dark:text-neutral-100 tracking-tight">
                Syncing Live Cricket Feeds...
              </h3>
              <p className="text-xs text-neutral-400 max-w-sm">
                Fetching real-time fixtures, live scores, and commentary ball feeds.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div
                key={i}
                className="p-5 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 space-y-4 shadow-xs animate-shimmer"
              >
                <div className="flex justify-between items-center">
                  <div className="h-3.5 w-24 bg-neutral-200 dark:bg-neutral-800 rounded-md" />
                  <div className="h-5 w-16 bg-neutral-200 dark:bg-neutral-800 rounded-full" />
                </div>
                <div className="space-y-3 py-1">
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full bg-neutral-200 dark:bg-neutral-800" />
                      <div className="h-4 w-28 bg-neutral-200 dark:bg-neutral-800 rounded" />
                    </div>
                    <div className="h-4 w-12 bg-neutral-200 dark:bg-neutral-800 rounded" />
                  </div>
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full bg-neutral-200 dark:bg-neutral-800" />
                      <div className="h-4 w-24 bg-neutral-200 dark:bg-neutral-800 rounded" />
                    </div>
                    <div className="h-4 w-12 bg-neutral-200 dark:bg-neutral-800 rounded" />
                  </div>
                </div>
                <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800/80 flex justify-between">
                  <div className="h-3 w-32 bg-neutral-200 dark:bg-neutral-800 rounded" />
                  <div className="h-3 w-12 bg-neutral-200 dark:bg-neutral-800 rounded" />
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : filteredMatches.length === 0 ? (
        /* Empty State */
        <div className="p-16 text-center rounded-3xl border border-dashed border-neutral-300 dark:border-neutral-800 bg-white/50 dark:bg-neutral-900/50 space-y-3">
          <Activity className="w-10 h-10 mx-auto text-neutral-400 stroke-[1.5]" />
          <h3 className="text-base font-bold text-neutral-900 dark:text-neutral-100">
            No matches found
          </h3>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 max-w-sm mx-auto">
            No cricket fixtures matched your current date or filters. Try choosing "All Dates" or reset filters.
          </p>
          <button
            onClick={() => {
              setStatusFilter('all');
              setSelectedDate('all');
              setFormatFilter('all');
              setSearchQuery('');
            }}
            className="px-4 py-2 bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 rounded-xl text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer inline-flex items-center gap-1.5"
          >
            <span>Reset All Filters</span>
          </button>
        </div>
      ) : groupBySeries ? (
        /* ================= 7. TOURNAMENT GROUPED FEED ================= */
        <div className="space-y-6">
          {groupedBySeries.map((group) => {
            const isCollapsed = collapsedSeries.has(group.seriesName);

            return (
              <div
                key={group.seriesName}
                className="border border-neutral-200/90 dark:border-neutral-800/90 rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden shadow-xs"
              >
                {/* Tournament League Header */}
                <div
                  onClick={() => toggleSeriesCollapse(group.seriesName)}
                  className="px-4 py-3 bg-neutral-50 dark:bg-neutral-950/70 border-b border-neutral-200/70 dark:border-neutral-800/70 flex items-center justify-between cursor-pointer hover:bg-neutral-100/60 dark:hover:bg-neutral-900 transition-colors"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-sky-500/10 text-sky-600 dark:text-sky-400 flex items-center justify-center font-bold text-xs flex-none">
                      <Trophy className="w-4 h-4" />
                    </div>
                    <div>
                      <h2 className="text-sm font-bold text-neutral-900 dark:text-neutral-100">
                        {group.seriesName}
                      </h2>
                      <span className="text-[10px] font-mono text-neutral-400">
                        {group.format || 'Cricket'} · {group.matches.length} {group.matches.length === 1 ? 'match' : 'matches'}
                      </span>
                    </div>
                  </div>

                  <div className="text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 transition-colors">
                    {isCollapsed ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
                  </div>
                </div>

                {/* Tournament Matches */}
                {!isCollapsed && (
                  <div className="p-4">
                    {viewMode === 'grid' ? (
                      /* Grid Mode: 2 or 3 responsive columns without squishing */
                      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                        {group.matches.map((m) => (
                          <MatchCard
                            key={m.key}
                            match={m}
                            isStarred={favorites.has(m.key)}
                            onToggleStar={(e) => toggleFavorite(m.key, e)}
                            onClick={() => navigate(`/matches/${encodeURIComponent(m.key)}`)}
                          />
                        ))}
                      </div>
                    ) : (
                      /* Compact List Mode */
                      <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
                        {group.matches.map((m) => (
                          <MatchCompactRow
                            key={m.key}
                            match={m}
                            isStarred={favorites.has(m.key)}
                            onToggleStar={(e) => toggleFavorite(m.key, e)}
                            onClick={() => navigate(`/matches/${encodeURIComponent(m.key)}`)}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        /* ================= 8. CHRONOLOGICAL GRID / LIST FEED ================= */
        <div>
          {viewMode === 'grid' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredMatches.map((m) => (
                <MatchCard
                  key={m.key}
                  match={m}
                  isStarred={favorites.has(m.key)}
                  onToggleStar={(e) => toggleFavorite(m.key, e)}
                  onClick={() => navigate(`/matches/${encodeURIComponent(m.key)}`)}
                />
              ))}
            </div>
          ) : (
            <div className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 divide-y divide-neutral-100 dark:divide-neutral-800 overflow-hidden shadow-xs">
              {filteredMatches.map((m) => (
                <MatchCompactRow
                  key={m.key}
                  match={m}
                  isStarred={favorites.has(m.key)}
                  onToggleStar={(e) => toggleFavorite(m.key, e)}
                  onClick={() => navigate(`/matches/${encodeURIComponent(m.key)}`)}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ================= MATCH CARD COMPONENT =================
function MatchCard({ match, isStarred, onToggleStar, onClick }) {
  const isLive = match.status === 'live';
  const isCompleted = match.status === 'completed';

  const t1 = splitScoreAndOvers(match.score1);
  const t2 = splitScoreAndOvers(match.score2);

  // Active batting detection for bat icon
  const isChasing = t2.hasBatted && t2.overs !== '';
  const isBatting1 = isLive && !isChasing && t1.hasBatted;
  const isBatting2 = isLive && isChasing;

  const equation = computeMatchEquation(match);

  // Header line: e.g. "Final ODI, Sharjah Cricket Stadium, Sharjah"
  const subParts = [];
  if (match.matchNo) subParts.push(match.matchNo);
  if (match.format) subParts.push(match.format);
  const matchDesc = subParts.join(' ');
  const headerText = [matchDesc, match.venue].filter(Boolean).join(', ');

  return (
    <div
      onClick={onClick}
      className={`md-card group relative flex flex-col justify-between p-4 cursor-pointer transition-all ${
        isLive ? 'md-card-accent-red hover:border-[#ff2b4a]/60' : 'hover:border-[#1fe0ff]/50'
      }`}
    >
      <div>
        {/* Top Line: Subheader & Live Badge / FT / Time */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="text-[10px] font-mono text-[#7d8099] uppercase tracking-wider truncate flex-1 min-w-0">
            {headerText || match.seriesName || 'Match'}
          </div>

          <div className="flex items-center gap-2 flex-none">
            {/* Status indicator */}
            {isLive ? (
              <div className="md-tag md-tag-red">
                <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                <span>Live</span>
              </div>
            ) : isCompleted ? (
              <span className="md-tag md-tag-cyan">
                RESULT
              </span>
            ) : (
              <span className="text-[11px] font-mono text-[#ffc23d]">
                {formatMatchTime(match.startTime) || 'Upcoming'}
              </span>
            )}

            {/* Favorite Star Button */}
            <button
              onClick={onToggleStar}
              className={`p-1 rounded transition-colors cursor-pointer ${
                isStarred
                  ? 'text-[#ffc23d] hover:text-amber-400'
                  : 'text-[#7d8099] hover:text-white'
              }`}
              title={isStarred ? 'Remove from favorites' : 'Add to favorites'}
            >
              <Star className={`w-3.5 h-3.5 ${isStarred ? 'fill-[#ffc23d] text-[#ffc23d]' : ''}`} />
            </button>
          </div>
        </div>

        {/* Middle Teams & Scores */}
        <div className="space-y-2.5 py-1">
          {/* Team 1 */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Flag src={match.team1Flag} name={match.team1} size="w-6 h-6" textSize="text-[10px]" />
              <span className="font-hud font-bold text-sm text-[#f5f6ff] group-hover:text-[#1fe0ff] transition-colors truncate">
                {match.team1Short || match.team1}
              </span>
            </div>
            <div className="flex items-center gap-1.5 flex-none font-mono">
              <span className="font-bold text-sm tracking-tight text-[#f5f6ff]">
                {t1.score}
              </span>
              {t1.overs && (
                <span className="text-xs text-[#7d8099] font-medium">
                  {t1.overs}
                </span>
              )}
              {isBatting1 && <BatIcon />}
            </div>
          </div>

          {/* Team 2 */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Flag src={match.team2Flag} name={match.team2} size="w-6 h-6" textSize="text-[10px]" />
              <span className="font-hud font-bold text-sm text-[#f5f6ff] group-hover:text-[#1fe0ff] transition-colors truncate">
                {match.team2Short || match.team2}
              </span>
            </div>
            <div className="flex items-center gap-1.5 flex-none font-mono">
              <span
                className={`font-bold text-sm tracking-tight ${
                  t2.hasBatted
                    ? 'text-[#f5f6ff]'
                    : 'text-[#7d8099] font-mono text-xs font-normal'
                }`}
              >
                {t2.score}
              </span>
              {t2.overs && (
                <span className="text-xs text-[#7d8099] font-medium">
                  {t2.overs}
                </span>
              )}
              {isBatting2 && <BatIcon />}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Status / Equation line */}
      <div className="mt-3.5 pt-2.5 border-t border-white/[0.06] flex items-center justify-between text-xs font-hud">
        <span
          className={`truncate font-semibold ${
            isLive
              ? 'text-[#ffc23d]'
              : isCompleted
              ? 'text-[#7d8099]'
              : 'text-[#7d8099]'
          }`}
        >
          {equation || match.statusText || 'Match Center'}
        </span>

        <div className="flex items-center gap-1 font-bold text-[11px] text-[#1fe0ff] group-hover:translate-x-0.5 transition-transform flex-none ml-2 uppercase tracking-wider">
          <span>Scorecard</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </div>
      </div>
    </div>
  );
}

// ================= COMPACT MATCH ROW (HUD STYLE) =================
function MatchCompactRow({ match, isStarred, onToggleStar, onClick }) {
  const isLive = match.status === 'live';
  const isCompleted = match.status === 'completed';

  const t1 = splitScoreAndOvers(match.score1);
  const t2 = splitScoreAndOvers(match.score2);

  const isChasing = t2.hasBatted && t2.overs !== '';
  const isBatting1 = isLive && !isChasing && t1.hasBatted;
  const isBatting2 = isLive && isChasing;

  return (
    <div
      onClick={onClick}
      className="group px-4 py-3 hover:bg-white/[0.04] transition-colors flex items-center justify-between gap-4 cursor-pointer"
    >
      {/* Left: Time or Status Badge */}
      <div className="w-20 sm:w-24 flex-none">
        {isLive ? (
          <div className="md-tag md-tag-red">
            <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
            <span>Live</span>
          </div>
        ) : isCompleted ? (
          <span className="font-mono text-xs font-semibold text-[#7d8099]">
            FT
          </span>
        ) : (
          <span className="font-mono text-xs font-medium text-[#ffc23d]">
            {match.startTime ? formatMatchTime(match.startTime) : 'Upcoming'}
          </span>
        )}
      </div>

      {/* Center: Teams & Scores */}
      <div className="flex-1 min-w-0 space-y-1.5 font-hud">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <Flag src={match.team1Flag} name={match.team1} size="w-5 h-5" textSize="text-[9px]" />
            <span className="font-bold text-xs sm:text-sm text-[#f5f6ff] truncate group-hover:text-[#1fe0ff] transition-colors">
              {match.team1Short || match.team1}
            </span>
          </div>
          <div className="flex items-center gap-1.5 flex-none font-mono">
            <span className="font-bold text-xs sm:text-sm text-[#f5f6ff]">
              {t1.score}
            </span>
            {t1.overs && <span className="text-[11px] text-[#7d8099] font-medium">{t1.overs}</span>}
            {isBatting1 && <BatIcon />}
          </div>
        </div>

        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <Flag src={match.team2Flag} name={match.team2} size="w-5 h-5" textSize="text-[9px]" />
            <span className="font-bold text-xs sm:text-sm text-[#f5f6ff] truncate group-hover:text-[#1fe0ff] transition-colors">
              {match.team2Short || match.team2}
            </span>
          </div>
          <div className="flex items-center gap-1.5 flex-none font-mono">
            <span
              className={`font-bold text-xs sm:text-sm ${
                t2.hasBatted
                  ? 'text-[#f5f6ff]'
                  : 'text-[#7d8099] font-mono text-xs font-normal'
              }`}
            >
              {t2.score}
            </span>
            {t2.overs && <span className="text-[11px] text-[#7d8099] font-medium">{t2.overs}</span>}
            {isBatting2 && <BatIcon />}
          </div>
        </div>
      </div>

      {/* Right: Star & Action */}
      <div className="flex items-center gap-3 flex-none pl-2 border-l border-white/[0.08]">
        <button
          onClick={onToggleStar}
          className={`p-1 rounded transition-colors cursor-pointer ${
            isStarred ? 'text-[#ffc23d]' : 'text-[#7d8099] hover:text-[#f5f6ff]'
          }`}
        >
          <Star className={`w-3.5 h-3.5 ${isStarred ? 'fill-[#ffc23d] text-[#ffc23d]' : ''}`} />
        </button>

        <ChevronRight className="w-4 h-4 text-[#7d8099] group-hover:text-[#1fe0ff] transform group-hover:translate-x-0.5 transition-transform" />
      </div>
    </div>
  );
}