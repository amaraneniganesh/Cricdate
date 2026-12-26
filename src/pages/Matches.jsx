import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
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
import MatchCalendar, { parseMatchDate, toDateKey } from '../components/MatchCalendar';
import { applySeo } from '../utils/seo';
import { apiUrl } from '../config/api';

// Helper: Batting indicator SVG icon (gold & wood-brown cricket bat)
function BatIcon({ className = 'w-4 h-4 flex-none' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      title="Currently batting"
    >
      <g transform="rotate(38 12 12)">
        {/* Handle grip (gold) */}
        <rect x="10.6" y="2" width="2.8" height="6" rx="1.2" fill="#D97706" stroke="#78350F" strokeWidth="0.9" />
        {/* Bat blade (rich wood brown with gold highlight) */}
        <path
          d="M9.2 8 H14.8 L15.3 19.5 C15.3 20.6 14.3 21.4 12 21.4 C9.7 21.4 8.7 20.6 8.7 19.5 Z"
          fill="#B45309"
          stroke="#78350F"
          strokeWidth="1"
          strokeLinejoin="round"
        />
        <line x1="12" y1="9" x2="12" y2="19.5" stroke="#F59E0B" strokeWidth="1.1" strokeLinecap="round" />
      </g>
    </svg>
  );
}

// Helper: Check if a single team name/short represents India Men's Senior team ONLY
function isIndiaMenTeam(name, shortName) {
  const n = String(name || '').trim().toLowerCase();
  const s = String(shortName || '').trim().toLowerCase();
  if (!n && !s) return false;
  // Explicitly reject non-India teams and non-senior/women/youth India teams
  if (
    n.includes('indonesia') ||
    n.includes('west indies') ||
    n.includes('women') ||
    n.includes('under-19') ||
    n.includes('u19') ||
    n.includes('u-19') ||
    n.includes('india a') ||
    n.includes('emerging') ||
    n.includes('legends') ||
    n.includes('masters') ||
    s === 'idn' ||
    s === 'ina' ||
    s === 'wi' ||
    s.includes('-w') ||
    s.includes('-a') ||
    s.includes('u19') ||
    s.endsWith('w') && s !== 'ind'
  ) {
    return false;
  }
  const hasIndiaWord = /\bindia\b/i.test(n);
  const hasIndShort = s === 'ind' || /^india$/i.test(n);
  return hasIndiaWord || hasIndShort;
}

// Helper: Check if match involves India Men's Senior team
function isIndiaMatch(match) {
  if (!match) return false;
  const names = `${match.team1 || ''} ${match.team2 || ''} ${match.team1Short || ''} ${match.team2Short || ''} ${match.seriesName || ''}`.toLowerCase();
  if (
    names.includes('women') ||
    names.includes('u19') ||
    names.includes('u-19') ||
    names.includes('indonesia') ||
    names.includes('india a') ||
    names.includes('ind-a') ||
    names.includes('ind-w')
  ) {
    return false;
  }
  if (isIndiaMenTeam(match.team1, match.team1Short) || isIndiaMenTeam(match.team2, match.team2Short)) {
    return true;
  }
  const keys = [match.team1Key, match.team2Key].map((k) => String(k || '').trim().toUpperCase());
  return keys.includes('O');
}

// Helper: Format raw match time to human-readable string
function formatMatchTime(ms) {
  const d = parseMatchDate(ms);
  if (!d) return '';
  const now = new Date();
  const todayKey = toDateKey(now);
  const tom = new Date(now); tom.setDate(now.getDate() + 1);
  const yest = new Date(now); yest.setDate(now.getDate() - 1);
  const dKey = toDateKey(d);
  const timeStr = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });

  if (dKey === todayKey) return `Today, ${timeStr}`;
  if (dKey === toDateKey(tom)) return `Tomorrow, ${timeStr}`;
  if (dKey === toDateKey(yest)) return `Yesterday, ${timeStr}`;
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
    res.includes('opt to') ||
    res.includes('elected to') ||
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
  const [searchOpen, setSearchOpen] = useState(false);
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
    e.preventDefault();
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
        const prodRes = await fetch(apiUrl('/api/fixtures/live'), {
          signal: AbortSignal.timeout(15000),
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

  // Compute map of dateKey -> match count for the Calendar (blocks dates with 0 matches)
  const availableDateCounts = useMemo(() => {
    const map = new Map();
    const todayKey = toDateKey(new Date());
    fixtures.forEach((m) => {
      const d = parseMatchDate(m.startTime);
      const key = d ? toDateKey(d) : (m.status === 'live' ? todayKey : null);
      if (key) {
        map.set(key, (map.get(key) || 0) + 1);
      }
    });
    return map;
  }, [fixtures]);

  // Filtered Matches
  const filteredMatches = useMemo(() => {
    const todayKey = toDateKey(new Date());
    return fixtures.filter((m) => {
      // 1. Status Filter
      if (statusFilter === 'live' && m.status !== 'live') return false;
      if (statusFilter === 'upcoming' && m.status !== 'upcoming') return false;
      if (statusFilter === 'completed' && m.status !== 'completed') return false;
      if (statusFilter === 'starred' && !favorites.has(m.key)) return false;

      // 2. Date Filter (skip if viewing all or filtering for Live)
      if (selectedDate !== 'all' && statusFilter !== 'live') {
        const parsedDate = parseMatchDate(m.startTime);
        const matchDateKey = parsedDate ? toDateKey(parsedDate) : null;
        if (matchDateKey !== selectedDate) {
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
  // Feature ONLY India Men's Senior team if present; otherwise fallback to live/other match
  const spotlightMatch = useMemo(() => {
    const indiaMenMatches = fixtures.filter(isIndiaMatch);
    if (indiaMenMatches.length > 0) {
      const liveIndia = indiaMenMatches.find((m) => m.status === 'live');
      const upcomingIndia = indiaMenMatches.find((m) => m.status === 'upcoming');
      const completedIndia = indiaMenMatches.find((m) => m.status === 'completed');
      return liveIndia || upcomingIndia || completedIndia || indiaMenMatches[0];
    }
    const liveMatches = fixtures.filter((f) => f.status === 'live');
    if (liveMatches.length > 0) {
      return liveMatches[0];
    }
    return fixtures[0] || null;
  }, [fixtures]);

  useEffect(() => {
    const todayStr = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    const liveCount = fixtures.filter((f) => f.status === 'live').length;
    const spotText = spotlightMatch
      ? `${spotlightMatch.team1} vs ${spotlightMatch.team2}${spotlightMatch.seriesName ? ` (${spotlightMatch.seriesName})` : ''}`
      : 'Live Cricket Scores & Schedule';

    applySeo({
      title: `CricDate | Matches — ${spotText}`,
      description: `Live cricket scores for ${todayStr}${liveCount ? ` (${liveCount} live matches now)` : ''}. Follow ${spotText}, ball-by-ball commentary, and upcoming fixtures on CricDate.`,
      keywords: `live cricket score, cricket matches today, ${spotlightMatch?.team1 || 'India'} cricket, CricDate`,
      path: '/',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: 'CricDate',
        url: 'https://cricdate.pages.dev/',
        potentialAction: {
          '@type': 'SearchAction',
          target: 'https://cricdate.pages.dev/?q={search_term_string}',
          'query-input': 'required name=search_term_string',
        },
      },
    });
  }, [fixtures, spotlightMatch]);

  // Live & matching suggestions for the search bar dropdown
  const searchSuggestions = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    const pool = q
      ? fixtures.filter((m) => {
          const hay = [m.team1, m.team2, m.team1Short, m.team2Short, m.seriesName, m.venue]
            .join(' ')
            .toLowerCase();
          return hay.includes(q);
        })
      : fixtures.filter((m) => m.status === 'live');

    // Prioritize live matches first
    return [...pool]
      .sort((a, b) => {
        if (a.status === 'live' && b.status !== 'live') return -1;
        if (a.status !== 'live' && b.status === 'live') return 1;
        return 0;
      })
      .slice(0, 8);
  }, [fixtures, searchQuery]);

  // Live Matches list for the Crex-style Top Matches horizontal carousel
  // Prioritized: India Men -> Other India -> Main International -> Domestic/Leagues
  const liveMatches = useMemo(() => {
    const INTL_TEAMS = [
      'australia', 'england', 'new zealand', 'south africa', 'pakistan',
      'sri lanka', 'bangladesh', 'west indies', 'afghanistan', 'ireland',
      'zimbabwe', 'netherlands', 'scotland', 'nepal', 'uae', 'united arab emirates',
      'usa', 'oman', 'namibia', 'papua new guinea', 'canada', 'uganda',
    ];
    const INTL_SHORTS = new Set([
      'AUS', 'ENG', 'NZ', 'SA', 'PAK', 'SL', 'BAN', 'WI', 'AFG', 'IRE',
      'ZIM', 'NED', 'SCO', 'NEP', 'UAE', 'USA', 'OMA', 'NAM', 'PNG', 'CAN', 'UGA',
    ]);
    const DOMESTIC_HINTS = [
      'first class', 'ranji', 'trophy', 'shield', 'county', 'super smash',
      'big bash', 'bbl', 'ipl', 'psl', 'bpl', 'cpl', 'sa20', 'ilt20',
      'premier league', 't20 blast', 'one-day cup', 'challenger', 'syed mushtaq',
      'vijay hazare', 'duleep', 'irani', 'plunket', 'ford trophy', 'quaid-e-azam',
      'logan cup', '4-day', 'multi day', 'u19', 'under-19', 'emerging',
    ];

    const isMainInternational = (m) => {
      const series = String(m.seriesName || '').toLowerCase();
      const format = String(m.format || '').toLowerCase();
      const t1 = String(m.team1 || '').toLowerCase();
      const t2 = String(m.team2 || '').toLowerCase();
      const s1 = String(m.team1Short || '').toUpperCase().replace(/-W$/, '');
      const s2 = String(m.team2Short || '').toUpperCase().replace(/-W$/, '');

      if (DOMESTIC_HINTS.some((h) => series.includes(h) || format.includes(h))) {
        return false;
      }

      const bothIntlTeams =
        (INTL_TEAMS.some((n) => t1.includes(n)) || INTL_SHORTS.has(s1)) &&
        (INTL_TEAMS.some((n) => t2.includes(n)) || INTL_SHORTS.has(s2));

      const hasIntlSeriesKeyword =
        series.includes('tour of') ||
        series.includes('world cup') ||
        series.includes('asia cup') ||
        series.includes('champions trophy') ||
        series.includes('icc ') ||
        series.includes('t20i') ||
        series.includes('odi series') ||
        series.includes('test series') ||
        format === 'test' ||
        format === 'odi' ||
        format === 't20i';

      return bothIntlTeams || hasIntlSeriesKeyword;
    };

    const getPriority = (m) => {
      if (isIndiaMatch(m)) return 0; // India Men's Senior
      const allText = `${m.team1 || ''} ${m.team2 || ''} ${m.team1Short || ''} ${m.team2Short || ''}`.toLowerCase();
      if (/\bindia\b/.test(allText) || /\bind\b/.test(allText)) return 1; // Other India teams
      if (isMainInternational(m)) return 2; // Main International matches
      return 3; // Domestic / Leagues
    };

    return fixtures
      .filter((f) => f.status === 'live')
      .sort((a, b) => getPriority(a) - getPriority(b));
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
      {/* ================= 1. HEADER & CONTROLS HERO WITH FADING STADIUM BG ================= */}
      <div className="relative rounded-3xl border border-neutral-200 bg-white overflow-hidden px-5 py-6 sm:px-8 sm:py-8 shadow-sm">
        {/* Fading Stadium Background Image */}
        <div
          className="pointer-events-none absolute inset-y-0 right-0 w-full md:w-4/5 opacity-80 dark:opacity-35"
          style={{
            WebkitMaskImage:
              'linear-gradient(to left, rgba(0,0,0,0.95) 12%, rgba(0,0,0,0.5) 55%, transparent 92%)',
            maskImage:
              'linear-gradient(to left, rgba(0,0,0,0.95) 12%, rgba(0,0,0,0.5) 55%, transparent 92%)',
          }}
        >
          <img
            src="/stadium-bg.jpg"
            alt=""
            className="w-full h-full object-cover object-center"
          />
        </div>

        {/* Soft sky-blue atmospheric wash */}
        <div
          className="pointer-events-none absolute inset-0 opacity-60 dark:opacity-30"
          style={{
            background:
              'linear-gradient(110deg, rgba(255,255,255,0.94) 18%, rgba(224,242,254,0.45) 58%, rgba(29,78,216,0.22) 100%)',
          }}
        />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-start justify-between gap-5">
          <div className="space-y-1.5">
            <div className="flex items-center gap-3">
              <span className="font-hud font-bold text-[11px] sm:text-xs tracking-[0.22em] uppercase text-sky-700">
                International Cricket
              </span>
              <span className="h-px w-14 bg-sky-400/70" />
            </div>
            <h1 className="font-display text-4xl sm:text-5xl font-black tracking-tight text-black leading-none">
              MATCHES
            </h1>
            <p className="text-xs sm:text-sm text-neutral-600 font-hud">
              Live scores, fixtures and more...
            </p>
          </div>

          {/* Action Controls: Sync, Tournaments & View Switcher */}
          <div className="flex items-center flex-wrap gap-2.5 self-start">
            <button
              onClick={() => loadFixtures(true)}
              disabled={isRefreshing}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/95 border border-neutral-200 shadow-xs text-xs font-hud font-bold text-black hover:border-neutral-300 transition-all cursor-pointer"
              title="Refresh live fixtures"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-sky-600' : ''}`} />
              <span>{isRefreshing ? 'Syncing...' : 'Sync'}</span>
            </button>

            <button
              onClick={() => setGroupBySeries((prev) => !prev)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-hud font-bold shadow-xs transition-all cursor-pointer ${
                groupBySeries
                  ? 'bg-red-600 text-white border border-red-600'
                  : 'bg-[#0f172a] text-white border border-[#0f172a] hover:bg-neutral-800'
              }`}
              title="Group fixtures by Tournament / Series"
            >
              <Trophy className="w-3.5 h-3.5" />
              <span>Tournaments</span>
            </button>

            <div className="flex items-center p-1 rounded-full border border-neutral-200 bg-white/95 shadow-xs">
              <button
                onClick={() => handleViewChange('grid')}
                className={`p-1.5 rounded-full transition-all cursor-pointer ${
                  viewMode === 'grid'
                    ? 'bg-[#0f172a] text-white shadow-xs'
                    : 'text-neutral-600 hover:text-black'
                }`}
                title="Cards Grid View"
              >
                <Grid className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => handleViewChange('compact')}
                className={`p-1.5 rounded-full transition-all cursor-pointer ${
                  viewMode === 'compact'
                    ? 'bg-[#0f172a] text-white shadow-xs'
                    : 'text-neutral-600 hover:text-black'
                }`}
                title="Compact Match List"
              >
                <List className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ================= 2. MATCH CALENDAR ================= */}
      <MatchCalendar
        selectedDate={selectedDate}
        onSelectDate={(dateKey) => {
          setSelectedDate(dateKey);
          if (statusFilter === 'live' && dateKey !== 'all') {
            setStatusFilter('all');
          }
        }}
        availableDateCounts={availableDateCounts}
        totalMatches={fixtures.length}
      />

      {/* ================= 3. SPOTLIGHT HERO: ALWAYS INDIA MATCH IF PRESENT ================= */}
      {spotlightMatch && (
        <Link
          to={`/matches/${encodeURIComponent(spotlightMatch.key)}`}
          className="relative block rounded-3xl border border-neutral-200 bg-white p-4 sm:p-6 md:p-7 shadow-sm cursor-pointer group hover:border-sky-400 transition-all duration-200 overflow-hidden"
        >
          {/* Subtle diagonal blue geometric side accents */}
          <div
            className="pointer-events-none absolute inset-0 opacity-45 dark:opacity-20"
            style={{
              background:
                'linear-gradient(125deg, rgba(14,165,233,0.16) 0%, transparent 28%, transparent 72%, rgba(37,99,235,0.18) 100%)',
            }}
          />

          {/* Top Row: Format, Series, Venue & Status Badge */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-4 md:mb-6 relative z-10 border-b border-neutral-200/80 pb-3">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              {isIndiaMatch(spotlightMatch) ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-600 text-white font-mono font-bold text-[11px] whitespace-nowrap flex-none">
                  <Radio className="w-3 h-3" />
                  <span>INDIA SPOTLIGHT</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-100 text-amber-900 font-mono font-bold text-[11px] whitespace-nowrap flex-none">
                  FEATURED MATCH
                </span>
              )}

              <span className="px-2.5 py-1 rounded-full bg-sky-100 text-sky-700 font-mono font-bold text-[11px] whitespace-nowrap flex-none">
                {spotlightMatch.format || 'CRICKET'}
              </span>
              <span className="text-neutral-400 hidden sm:inline">•</span>
              <span className="font-bold text-black tracking-wide truncate hidden sm:inline">
                {spotlightMatch.seriesName}
              </span>
            </div>

            <div className="flex items-center gap-2 flex-none">
              {spotlightMatch.venue && (
                <div className="hidden lg:flex items-center gap-1 text-neutral-600 text-xs font-mono">
                  <MapPin className="w-3.5 h-3.5 text-sky-600" />
                  <span className="truncate max-w-[220px]">{spotlightMatch.venue}</span>
                </div>
              )}

              {/* Status Badge */}
              {spotlightMatch.status === 'live' ? (
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-600 text-white font-mono font-bold text-[11px] whitespace-nowrap">
                  <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                  <span>{spotlightMatch.statusText || 'LIVE NOW'}</span>
                </div>
              ) : spotlightMatch.status === 'completed' ? (
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-100 text-sky-800 font-mono font-bold text-[11px] whitespace-nowrap">
                  <Trophy className="w-3 h-3 text-sky-700" />
                  <span>{spotlightMatch.statusText || 'Finished'}</span>
                </div>
              ) : (
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-neutral-200 text-black font-mono font-bold text-[11px] whitespace-nowrap">
                  <Clock className="w-3 h-3 text-amber-600" />
                  <span>{formatMatchTime(spotlightMatch.startTime) || 'Upcoming'}</span>
                </div>
              )}
            </div>

            {spotlightMatch.seriesName && (
              <div className="w-full text-xs font-bold text-neutral-600 truncate sm:hidden">
                {spotlightMatch.seriesName}
              </div>
            )}
          </div>

          {/* Mobile Showcase: Clean 2-Row Aligned Scorecard */}
          <div className="md:hidden space-y-3 py-1 relative z-10">
            {[
              { name: spotlightMatch.team1, flag: spotlightMatch.team1Flag, scoreObj: splitScoreAndOvers(spotlightMatch.score1) },
              { name: spotlightMatch.team2, flag: spotlightMatch.team2Flag, scoreObj: splitScoreAndOvers(spotlightMatch.score2) },
            ].map((team, idx) => (
              <div key={idx} className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <Flag src={team.flag} name={team.name} size="w-10 h-10" />
                  <h3 className="font-display text-2xl text-black tracking-wide truncate">
                    {team.name}
                  </h3>
                </div>
                <div className="text-right font-mono flex-none">
                  {team.scoreObj.score !== 'Yet to bat' ? (
                    <div className="flex items-baseline justify-end gap-1.5">
                      <span className="text-xl font-bold text-black">{team.scoreObj.score}</span>
                      {team.scoreObj.overs && (
                        <span className="text-xs text-neutral-500">({team.scoreObj.overs} ov)</span>
                      )}
                    </div>
                  ) : (
                    <span className="text-xs text-neutral-500">
                      {spotlightMatch.status === 'upcoming' ? 'Upcoming' : 'Yet to bat'}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Showcase: Teams & Scores */}
          <div className="hidden md:grid md:grid-cols-11 items-center gap-6 relative z-10 py-2">
            {/* Team 1 */}
            <div className="md:col-span-5 flex items-center gap-4">
              <Flag src={spotlightMatch.team1Flag} name={spotlightMatch.team1} size="w-14 h-14 md:w-16 md:h-16" />
              <div>
                <h3 className="font-display text-2xl sm:text-4xl text-black tracking-wide group-hover:text-sky-700 transition-colors">
                  {spotlightMatch.team1}
                </h3>
                <div className="text-2xl sm:text-3xl font-mono font-bold text-black tracking-tight mt-0.5">
                  {splitScoreAndOvers(spotlightMatch.score1).score !== 'Yet to bat' ? (
                    <span>
                      {splitScoreAndOvers(spotlightMatch.score1).score}
                      {splitScoreAndOvers(spotlightMatch.score1).overs && (
                        <span className="text-sm text-neutral-500 ml-1.5 font-normal">
                          ({splitScoreAndOvers(spotlightMatch.score1).overs} ov)
                        </span>
                      )}
                    </span>
                  ) : (
                    <span className="text-sm font-mono text-neutral-500">
                      {spotlightMatch.status === 'upcoming' ? 'Upcoming' : 'Yet to bat'}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* VS Middle Pillar with subtle side lines */}
            <div className="md:col-span-1 flex items-center justify-center gap-2">
              <span className="hidden xl:block h-px w-8 bg-neutral-200" />
              <span className="font-display text-2xl text-neutral-400">VS</span>
              <span className="hidden xl:block h-px w-8 bg-neutral-200" />
            </div>

            {/* Team 2 */}
            <div className="md:col-span-5 flex items-center justify-end gap-4 text-right">
              <div>
                <h3 className="font-display text-2xl sm:text-4xl text-black tracking-wide group-hover:text-sky-700 transition-colors">
                  {spotlightMatch.team2}
                </h3>
                <div className="text-2xl sm:text-3xl font-mono font-bold text-black tracking-tight mt-0.5">
                  {splitScoreAndOvers(spotlightMatch.score2).score !== 'Yet to bat' ? (
                    <span>
                      {splitScoreAndOvers(spotlightMatch.score2).score}
                      {splitScoreAndOvers(spotlightMatch.score2).overs && (
                        <span className="text-sm text-neutral-500 ml-1.5 font-normal">
                          ({splitScoreAndOvers(spotlightMatch.score2).overs} ov)
                        </span>
                      )}
                    </span>
                  ) : (
                    <span className="text-sm font-mono text-neutral-500">
                      {spotlightMatch.status === 'upcoming' ? 'Upcoming' : 'Yet to bat'}
                    </span>
                  )}
                </div>
              </div>
              <div>
                <Flag src={spotlightMatch.team2Flag} name={spotlightMatch.team2} size="w-14 h-14 md:w-16 md:h-16" />
              </div>
            </div>
          </div>

          {/* Bottom Banner: Status Note & Enter Match Center */}
          <div className="mt-6 pt-4 border-t border-neutral-200 flex flex-wrap items-center justify-between gap-3 text-xs relative z-10">
            <div className="flex items-center gap-2 text-neutral-800">
              <Activity className="w-3.5 h-3.5 text-sky-600" />
              <span className="font-semibold">
                {spotlightMatch.status === 'live'
                  ? computeMatchEquation(spotlightMatch)
                  : spotlightMatch.statusText || 'Click to view full scorecard and match overview'}
              </span>
            </div>

            <div className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-blue-600 text-white text-xs font-bold uppercase tracking-wider shadow-xs group-hover:bg-blue-700 transition-colors">
              <span>Enter Match Center</span>
              <ArrowUpRight className="w-4 h-4 transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
            </div>
          </div>
        </Link>
      )}

      {/* ================= 4. CREX-STYLE TOP LIVE MATCHES ROW ================= */}
      {liveMatches.length > 0 && (
        <div className="space-y-3 pt-1">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="md-dot md-dot-red" />
              <span className="font-bold text-sm tracking-wider uppercase text-black">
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
                className={`flex-none px-3.5 py-2 text-xs font-bold tracking-wider uppercase transition-all cursor-pointer flex items-center gap-1.5 rounded-lg border ${
                  active
                    ? 'bg-black text-white border-black shadow-xs'
                    : 'bg-white border-neutral-200 text-neutral-700 hover:text-black hover:bg-neutral-50'
                }`}
              >
                {Icon && (
                  <Icon
                    className={`w-3.5 h-3.5 ${
                      tab.isLive
                        ? 'text-red-600 animate-pulse'
                        : tab.isStar
                        ? 'text-amber-500 fill-amber-500'
                        : active ? 'text-white' : 'text-neutral-500'
                    }`}
                  />
                )}
                <span>{tab.label}</span>
                <span
                  className={`text-[10px] font-mono font-bold px-1.5 py-0.2 rounded ${
                    active
                      ? 'bg-white/20 text-white'
                      : 'bg-neutral-100 text-neutral-700'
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
          <div className="hidden sm:flex items-center gap-1 p-1 rounded-lg border border-neutral-200 bg-neutral-100 text-xs font-bold uppercase">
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
                    ? 'bg-black text-white shadow-xs'
                    : 'text-neutral-600 hover:text-black'
                }`}
              >
                {fmt.label}
              </button>
            ))}
          </div>

          {/* Quick Search Input with Live Match Suggestions */}
          <div className="relative flex-1 sm:w-72">
            <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search live matches, teams..."
              value={searchQuery}
              onFocus={() => setSearchOpen(true)}
              onBlur={() => setTimeout(() => setSearchOpen(false), 180)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchOpen(true);
              }}
              className="w-full pl-8 pr-7 py-2 text-xs rounded-lg border border-neutral-200 bg-white text-black placeholder-neutral-400 focus:outline-none focus:border-black transition-colors"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-black cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}

            {/* Suggestions Dropdown */}
            {searchOpen && searchSuggestions.length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-1.5 z-50 rounded-xl border border-neutral-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 shadow-xl overflow-hidden max-h-80 overflow-y-auto">
                <div className="px-3 py-1.5 bg-neutral-50 dark:bg-zinc-800/80 border-b border-neutral-200 dark:border-zinc-700 text-[10px] font-mono font-bold uppercase tracking-wider text-neutral-500">
                  {searchQuery.trim() ? 'Matching Fixtures' : 'Live Matches Suggestions'}
                </div>
                <div className="divide-y divide-neutral-100 dark:divide-zinc-800">
                  {searchSuggestions.map((m) => (
                    <button
                      key={m.key}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setSearchOpen(false);
                        navigate(`/matches/${encodeURIComponent(m.key)}`);
                      }}
                      className="w-full px-3 py-2.5 text-left hover:bg-neutral-50 dark:hover:bg-zinc-800 transition-colors flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-black dark:text-white truncate">
                          <span>{m.team1Short || m.team1}</span>
                          <span className="text-neutral-400 font-normal">vs</span>
                          <span>{m.team2Short || m.team2}</span>
                        </div>
                        <div className="text-[10px] text-neutral-500 truncate mt-0.5">
                          {m.seriesName || m.format || 'Match'}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 flex-none">
                        {m.status === 'live' ? (
                          <span className="md-tag md-tag-red text-[9px] px-1.5 py-0.5">
                            LIVE
                          </span>
                        ) : (
                          <span className="text-[10px] font-mono text-neutral-500 uppercase">
                            {m.status || 'View'}
                          </span>
                        )}
                        <ChevronRight className="w-3.5 h-3.5 text-neutral-400" />
                      </div>
                    </button>
                  ))}
                </div>
              </div>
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
  const isChasing = t1.hasBatted && t2.hasBatted;
  const isBatting1 = isLive && (match.battingTeamKey ? match.battingTeamKey === match.team1Key : (t1.hasBatted && !t2.hasBatted));
  const isBatting2 = isLive && (match.battingTeamKey ? match.battingTeamKey === match.team2Key : isChasing);

  const equation = computeMatchEquation(match);

  // Header line: e.g. "Final ODI, Sharjah Cricket Stadium, Sharjah"
  const subParts = [];
  if (match.matchNo) subParts.push(match.matchNo);
  if (match.format) subParts.push(match.format);
  const matchDesc = subParts.join(' ');
  const headerText = [matchDesc, match.venue].filter(Boolean).join(', ');

  return (
    <Link
      to={`/matches/${encodeURIComponent(match.key)}`}
      onClick={onClick}
      className={`md-card group relative flex flex-col justify-between cursor-pointer transition-all ${
        isLive ? 'md-card-accent-red' : isCompleted ? 'md-card-accent-cyan' : ''
      }`}
    >
      {/* Top Header Strip */}
      <div className="px-4 py-2.5 bg-neutral-50 border-b border-neutral-100 flex items-center justify-between gap-2">
        <div className="text-[10px] font-mono text-neutral-500 uppercase tracking-wider truncate flex-1 min-w-0">
          {headerText || match.seriesName || 'Match'}
        </div>

        <div className="flex items-center gap-1.5 flex-none">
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
            <span className="text-[11px] font-mono text-amber-700 font-semibold">
              {formatMatchTime(match.startTime) || 'Upcoming'}
            </span>
          )}

          <button
            onClick={onToggleStar}
            className={`p-1 rounded transition-colors cursor-pointer ${
              isStarred
                ? 'text-amber-500 hover:text-amber-600'
                : 'text-neutral-400 hover:text-black'
            }`}
            title={isStarred ? 'Remove from favorites' : 'Add to favorites'}
          >
            <Star className={`w-3.5 h-3.5 ${isStarred ? 'fill-amber-500 text-amber-500' : ''}`} />
          </button>
        </div>
      </div>

      {/* Middle Teams & Scores */}
      <div className="p-4 space-y-3">
        {/* Team 1 */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Flag src={match.team1Flag} name={match.team1} size="w-6 h-6" textSize="text-[10px]" />
            <span className="font-bold text-sm text-black group-hover:text-sky-700 transition-colors truncate">
              {match.team1Short || match.team1}
            </span>
          </div>
          <div className="flex items-center gap-1.5 flex-none font-mono">
            <span className="font-bold text-sm tracking-tight text-black">
              {t1.score}
            </span>
            {t1.overs && (
              <span className="text-xs text-neutral-500 font-medium">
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
            <span className="font-bold text-sm text-black group-hover:text-sky-700 transition-colors truncate">
              {match.team2Short || match.team2}
            </span>
          </div>
          <div className="flex items-center gap-1.5 flex-none font-mono">
            <span
              className={`font-bold text-sm tracking-tight ${
                t2.hasBatted
                  ? 'text-black'
                  : 'text-neutral-500 font-mono text-xs font-normal'
              }`}
            >
              {t2.score}
            </span>
            {t2.overs && (
              <span className="text-xs text-neutral-500 font-medium">
                {t2.overs}
              </span>
            )}
            {isBatting2 && <BatIcon />}
          </div>
        </div>
      </div>

      {/* Bottom Status / Equation line */}
      <div className="px-4 py-2.5 border-t border-neutral-100 flex items-center justify-between text-xs bg-neutral-50 dark:bg-zinc-900/70">
        <span
          className={`truncate font-semibold ${
            isLive
              ? 'text-amber-700'
              : 'text-neutral-600'
          }`}
        >
          {equation || match.statusText || 'Match Center'}
        </span>

        <div className="flex items-center gap-1 font-bold text-[11px] text-sky-700 group-hover:translate-x-0.5 transition-transform flex-none ml-2 uppercase tracking-wider">
          <span>Scorecard</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </div>
      </div>
    </Link>
  );
}

// ================= COMPACT MATCH ROW =================
function MatchCompactRow({ match, isStarred, onToggleStar, onClick }) {
  const isLive = match.status === 'live';
  const isCompleted = match.status === 'completed';

  const t1 = splitScoreAndOvers(match.score1);
  const t2 = splitScoreAndOvers(match.score2);

  const isChasing = t1.hasBatted && t2.hasBatted;
  const isBatting1 = isLive && (match.battingTeamKey ? match.battingTeamKey === match.team1Key : (t1.hasBatted && !t2.hasBatted));
  const isBatting2 = isLive && (match.battingTeamKey ? match.battingTeamKey === match.team2Key : isChasing);

  return (
    <Link
      to={`/matches/${encodeURIComponent(match.key)}`}
      onClick={onClick}
      className="group px-4 py-3 hover:bg-neutral-50 transition-colors flex items-center justify-between gap-4 cursor-pointer"
    >
      {/* Left: Time or Status Badge */}
      <div className="w-20 sm:w-24 flex-none">
        {isLive ? (
          <div className="md-tag md-tag-red">
            <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
            <span>Live</span>
          </div>
        ) : isCompleted ? (
          <span className="font-mono text-xs font-semibold text-neutral-500">
            FT
          </span>
        ) : (
          <span className="font-mono text-xs font-medium text-amber-700">
            {match.startTime ? formatMatchTime(match.startTime) : 'Upcoming'}
          </span>
        )}
      </div>

      {/* Center: Teams & Scores */}
      <div className="flex-1 min-w-0 space-y-1.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <Flag src={match.team1Flag} name={match.team1} size="w-5 h-5" textSize="text-[9px]" />
            <span className="font-bold text-xs sm:text-sm text-black truncate group-hover:text-sky-700 transition-colors">
              {match.team1Short || match.team1}
            </span>
          </div>
          <div className="flex items-center gap-1.5 flex-none font-mono">
            <span className="font-bold text-xs sm:text-sm text-black">
              {t1.score}
            </span>
            {t1.overs && <span className="text-[11px] text-neutral-500 font-medium">{t1.overs}</span>}
            {isBatting1 && <BatIcon />}
          </div>
        </div>

        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <Flag src={match.team2Flag} name={match.team2} size="w-5 h-5" textSize="text-[9px]" />
            <span className="font-bold text-xs sm:text-sm text-black truncate group-hover:text-sky-700 transition-colors">
              {match.team2Short || match.team2}
            </span>
          </div>
          <div className="flex items-center gap-1.5 flex-none font-mono">
            <span
              className={`font-bold text-xs sm:text-sm ${
                t2.hasBatted
                  ? 'text-black'
                  : 'text-neutral-500 font-mono text-xs font-normal'
              }`}
            >
              {t2.score}
            </span>
            {t2.overs && <span className="text-[11px] text-neutral-500 font-medium">{t2.overs}</span>}
            {isBatting2 && <BatIcon />}
          </div>
        </div>
      </div>

      {/* Right: Star & Action */}
      <div className="flex items-center gap-3 flex-none pl-2 border-l border-neutral-200">
        <button
          onClick={onToggleStar}
          className={`p-1 rounded transition-colors cursor-pointer ${
            isStarred ? 'text-amber-500' : 'text-neutral-400 hover:text-black'
          }`}
        >
          <Star className={`w-3.5 h-3.5 ${isStarred ? 'fill-amber-500 text-amber-500' : ''}`} />
        </button>

        <ChevronRight className="w-4 h-4 text-neutral-400 group-hover:text-black transform group-hover:translate-x-0.5 transition-transform" />
      </div>
    </Link>
  );
}