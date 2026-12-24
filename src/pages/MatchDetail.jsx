import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  MapPin,
  Clock,
  Zap,
  Tv,
  CloudSun,
  Info,
  RefreshCw,
  Activity,
  Award,
  Trophy,
  ShieldAlert,
  CloudRain,
  Coffee,
  Repeat,
  Flame,
  CheckCircle2,
  Radio,
  Calendar,
  ChevronRight,
  TrendingUp,
  Users,
} from 'lucide-react';
import Badge from '../components/Badge';
import Flag from '../components/Flag';
import PlayerJersey from '../components/JerseyAvatar';
import { apiUrl } from '../config/api';
import { applySeo } from '../utils/seo';

function getBallClass(b) {
  const v = String(b || '').replace(/^\^+/, '').toLowerCase().trim();
  if (v === 'w' || v.includes('wkt')) return 'ball bw';
  if (v === 'cd') return 'ball bcd';
  if (v === '4') return 'ball b4';
  if (v === '6') return 'ball b6';
  if (v.includes('wd') || v.includes('nb')) return 'ball bwd';
  return 'ball br';
}

export function normalizeBowler(bw) {
  if (!bw) return bw;

  const rawOversStr = String(bw.overs ?? '').trim();
  const rawMaidensNum = parseInt(bw.maidens ?? '0', 10);
  const hasNoEcon = !bw.econ || bw.econ === '–' || bw.econ === '-';

  // Detection condition for legacy/shifted payload:
  // In legacy backend:
  // meta[1] (runs) was saved as overs -> e.g. "50", "33", "30", "7", "28", "31", "37"
  // meta[2] (total balls) was saved as maidens -> e.g. "24", "6", "18", "60", "48"
  // meta[3] (maidens) was saved as runs -> e.g. "0", "3", "4"
  // meta[4] (wickets) was saved as wickets -> e.g. "1", "2", "0"
  // econ was undefined/missing/empty
  const isShifted =
    hasNoEcon &&
    (rawMaidensNum > 10 ||
      (!rawOversStr.includes('.') && rawMaidensNum >= 6 && rawMaidensNum % 6 <= 5));

  if (isShifted) {
    const actualRuns = bw.overs ?? '0';
    const totalBalls = rawMaidensNum;
    const actualMaidens = bw.runs ?? '0';
    const actualWickets = bw.wickets ?? '0';
    const compOvers = Math.floor(totalBalls / 6);
    const remBalls = totalBalls % 6;
    const actualOvers = `${compOvers}.${remBalls}`;
    const actualEcon =
      totalBalls > 0
        ? ((parseInt(actualRuns, 10) / totalBalls) * 6).toFixed(2)
        : '0.00';

    return {
      ...bw,
      overs: actualOvers,
      maidens: String(actualMaidens),
      runs: String(actualRuns),
      wickets: String(actualWickets),
      econ: actualEcon,
    };
  }

  // Ensure econ is computed if missing
  let econ = bw.econ;
  if (!econ || econ === '–' || econ === '-') {
    const parts = rawOversStr.split('.');
    const compOvers = parseInt(parts[0] || '0', 10);
    const remBalls = parseInt(parts[1] || '0', 10);
    const totalBalls = compOvers * 6 + remBalls;
    const runsNum = parseInt(bw.runs || '0', 10);
    econ = totalBalls > 0 ? ((runsNum / totalBalls) * 6).toFixed(2) : '0.00';
  }

  return {
    ...bw,
    overs: rawOversStr,
    maidens: String(bw.maidens ?? '0'),
    runs: String(bw.runs ?? '0'),
    wickets: String(bw.wickets ?? '0'),
    econ: econ || '0.00',
  };
}

export function formatLiveAction(str) {
  if (!str || typeof str !== 'string') return '';
  const trimmed = str.replace(/^\^+/, '').trim();
  const lower = trimmed.toLowerCase();

  const ACTION_MAP = {
    b: 'Ball',
    ball: 'Ball',
    bia: 'Ball in air',
    air: 'Ball in air',
    'ball in air': 'Ball in air',
    'in the air': 'Ball in air',
    o: 'Over',
    ov: 'Over',
    over: 'Over',
    w: 'WICKET',
    wkt: 'WICKET',
    wicket: 'WICKET',
    '1': '1 run',
    '2': '2 runs',
    '3': '3 runs',
    '4': 'Four',
    '6': 'Six',
    nb: 'No Ball',
    wd: 'Wide',
    cd: 'Catch Drop',
    lb: 'Lunch Break',
    tb: 'Tea Break',
    st: 'Stumps',
    rain: 'Rain Delay',
    db: 'Drinks Break',
    ib: 'Innings Break',
    e: 'Players Entering',
    wmo: 'Wicket Maiden Over',
    int: 'Interrupted',
  };

  if (ACTION_MAP[lower]) return ACTION_MAP[lower];

  if (/^\d+$/.test(trimmed)) {
    const num = parseInt(trimmed, 10);
    if (num === 0) return 'Dot Ball';
    if (num === 1) return '1 run';
    if (num === 4) return 'Four';
    if (num === 6) return 'Six';
    return `${num} runs`;
  }

  return trimmed;
}

export function getLiveBallUpdate(detail) {
  if (!detail) return null;

  // 1. Check explicit currentBall
  if (detail.currentBall) {
    const raw = String(detail.currentBall).replace(/^\^+/, '').trim();
    if (raw && !/^(live|completed|upcoming)$/i.test(raw)) return raw;
  }

  // 2. Check detail.statusText if it's a ball action
  const rawStatus = String(detail.statusText || '').replace(/^\^+/, '').trim();
  const lower = rawStatus.toLowerCase();
  const isGeneric =
    !rawStatus ||
    lower === 'live' ||
    lower === 'completed' ||
    lower === 'upcoming' ||
    lower === 'match center' ||
    lower === 'stumps' ||
    lower === 'innings break' ||
    lower === 'lunch break' ||
    lower === 'tea break' ||
    lower === 'drinks break' ||
    lower === 'rain delay';

  if (!isGeneric) {
    if (/^\d+$/.test(rawStatus)) return rawStatus;
    if (/^(w|wkt|wicket)$/i.test(rawStatus)) return 'W';
    if (/^(b|ball)$/i.test(rawStatus)) return 'BALL';
    if (/^(bia|air|ball in air|in the air)$/i.test(rawStatus)) return 'BALL IN AIR';
    if (/^(o|ov|over)$/i.test(rawStatus)) return 'OVER';
    if (/^(wd|wide)$/i.test(rawStatus)) return 'WD';
    if (/^(nb|no ball)$/i.test(rawStatus)) return 'NB';
    if (/^(four|4 runs)$/i.test(rawStatus)) return '4';
    if (/^(six|6 runs)$/i.test(rawStatus)) return '6';
    if (/^\d+\s*runs?$/i.test(rawStatus)) return rawStatus.replace(/runs?/i, '').trim();
    return rawStatus;
  }

  // 3. Fallback: Check ballFeeds
  if (Array.isArray(detail.ballFeeds)) {
    const ballItem = detail.ballFeeds.find((f) => f.kind === 'ball' && f.ballEvent);
    if (ballItem && ballItem.ballEvent) {
      const b = String(ballItem.ballEvent).replace(/^\^+/, '').trim();
      if (ballItem.isWicket || b.toLowerCase() === 'w') return 'W';
      return b;
    }
  }

  // 4. Fallback: Check recentOvers
  if (Array.isArray(detail.recentOvers) && detail.recentOvers.length > 0) {
    const latestOver = detail.recentOvers[0];
    if (Array.isArray(latestOver?.balls) && latestOver.balls.length > 0) {
      const lastBallObj = latestOver.balls[latestOver.balls.length - 1];
      if (lastBallObj?.ball) {
        const b = String(lastBallObj.ball).replace(/^\^+/, '').trim();
        if (lastBallObj.isWicket || b.toLowerCase() === 'w') return 'W';
        return b;
      }
    }
  }

  // 5. Fallback: Check latestBallEvent
  if (detail.latestBallEvent && detail.latestBallEvent.badge) {
    const b = String(detail.latestBallEvent.badge).replace(/^\^+/, '').trim();
    if (b && b !== '•' && b !== 'TIME') return b;
  }

  return null;
}

export function getBallStyle(ball) {
  if (!ball) return 'default';
  const clean = String(ball).toUpperCase().trim();
  if (clean === 'W' || clean.includes('WICKET')) return 'wicket';
  if (clean === '4' || clean.includes('FOUR')) return 'boundary';
  if (clean === '6' || clean.includes('SIX')) return 'six';
  if (clean === 'BALL IN AIR' || clean.includes('AIR')) return 'air';
  if (clean === 'OVER' || clean.includes('OVER')) return 'over';
  if (clean === 'WD' || clean === 'NB' || clean.includes('WIDE')) return 'extra';
  if (/^\d+$/.test(clean)) return 'run';
  return 'default';
}

export function getBallCaption(ball) {
  if (!ball) return '';
  const clean = String(ball).toUpperCase().trim();
  if (clean === 'W' || clean.includes('WICKET')) return 'WICKET';
  if (clean === '4' || clean.includes('FOUR')) return 'FOUR RUNS';
  if (clean === '6' || clean.includes('SIX')) return 'SIX RUNS';
  if (clean === 'BALL IN AIR' || clean.includes('AIR')) return 'BALL IN AIR';
  if (clean === 'OVER' || clean.includes('OVER')) return 'OVER COMPLETE';
  if (clean === 'WD') return 'WIDE BALL';
  if (clean === 'NB') return 'NO BALL';
  if (clean === '0') return 'DOT BALL';
  if (clean === '1') return '1 RUN';
  if (/^\d+$/.test(clean)) return `${clean} RUNS`;
  return clean;
}

function sanitizeDetail(data) {
  if (!data) return data;
  const clone = { ...data };
  if (clone.statusText) {
    clone.statusText = formatLiveAction(clone.statusText);
  }
  if (Array.isArray(clone.inningsCards)) {
    clone.inningsCards = clone.inningsCards.map((inn) => ({
      ...inn,
      bowling: Array.isArray(inn.bowling) ? inn.bowling.map(normalizeBowler) : inn.bowling,
    }));
  }
  if (clone.currentBowler) {
    clone.currentBowler = normalizeBowler(clone.currentBowler);
  }
  return clone;
}

export default function MatchDetail() {
  const { matchKey } = useParams();
  const navigate = useNavigate();

  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('live'); // 'live' | 'timeline' | 'scorecard' | 'info'
  const [feedFilter, setFeedFilter] = useState('all'); // 'all' | 'wickets' | 'boundaries' | 'overs'
  const [timelineFilter, setTimelineFilter] = useState('all'); // 'all' | 'wickets' | 'boundaries' | 'breaks'
  const [compMode, setCompMode] = useState('overall'); // 'overall' | 'onVenue'
  const [selectedScorecardInn, setSelectedScorecardInn] = useState(0);

  useEffect(() => {
    const t1Name = detail?.team1?.name || detail?.team1?.shortName;
    const t2Name = detail?.team2?.name || detail?.team2?.shortName;
    const t1Short = detail?.team1?.shortName || t1Name;
    const t2Short = detail?.team2?.shortName || t2Name;
    const todayStr = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

    if (t1Name && t2Name) {
      const scoreSummary = [
        detail.team1?.score ? `${t1Short} ${detail.team1.score}` : t1Short,
        detail.team2?.score ? `${t2Short} ${detail.team2.score}` : t2Short,
      ].join(' vs ');

      applySeo({
        title: `Cricdate | ${t1Short} vs ${t2Short} ${detail.format || ''} Live Score, Commentary & Scorecard`,
        description: `${scoreSummary}${detail.seriesName ? ` - ${detail.seriesName}` : ''}${detail.venue ? ` at ${detail.venue}` : ''}. ${detail.equation || detail.statusText || `Live cricket score, ball-by-ball commentary, and scorecard for ${todayStr}`}.`,
        keywords: `${t1Name} vs ${t2Name}, ${t1Short} vs ${t2Short} live score, ${detail.seriesName || 'cricket match'}, ${detail.format || 'cricket'} scorecard`,
        path: `/matches/${encodeURIComponent(matchKey || '')}`,
        type: 'article',
        jsonLd: {
          '@context': 'https://schema.org',
          '@type': 'SportsEvent',
          name: `${t1Name} vs ${t2Name}${detail.seriesName ? ` - ${detail.seriesName}` : ''}`,
          sport: 'Cricket',
          url: `https://cricdate.pages.dev/matches/${encodeURIComponent(matchKey || '')}`,
          eventStatus: 'https://schema.org/EventScheduled',
          startDate: new Date().toISOString().slice(0, 10),
          location: detail.venue
            ? { '@type': 'Place', name: detail.venue }
            : undefined,
          homeTeam: { '@type': 'SportsTeam', name: t1Name },
          awayTeam: { '@type': 'SportsTeam', name: t2Name },
          competitor: [
            { '@type': 'SportsTeam', name: t1Name },
            { '@type': 'SportsTeam', name: t2Name },
          ],
          description: detail.equation || detail.statusText || `${t1Name} vs ${t2Name} cricket match`,
        },
      });
    } else {
      applySeo({
        title: 'Cricdate | Match Detail',
        path: `/matches/${encodeURIComponent(matchKey || '')}`,
      });
    }
  }, [detail, matchKey]);

  const loadDetail = async (silent = false) => {
    if (!matchKey) return;
    if (!silent) setLoading(true);
    try {
      let data = null;

      // 1. Direct deployed backend
      try {
        const prodRes = await fetch(
          apiUrl(`/api/fixtures/detail?key=${encodeURIComponent(matchKey)}`),
          { signal: AbortSignal.timeout(20000) }
        );
        if (prodRes.ok) {
          const json = await prodRes.json();
          if (json && !json.error && (json.team1 || json.inningsCards?.length)) {
            data = json;
          }
        }
      } catch { }

      // 2. Relative /api proxy fallback
      if (!data) {
        try {
          const fallbackRes = await fetch(
            `/api/fixtures/detail?key=${encodeURIComponent(matchKey)}`,
            { signal: AbortSignal.timeout(20000) }
          );
          if (fallbackRes.ok) {
            const json = await fallbackRes.json();
            if (json && !json.error && (json.team1 || json.inningsCards?.length)) {
              data = json;
            }
          }
        } catch { }
      }

      const sanitized = sanitizeDetail(data);
      if (sanitized) {
        setDetail(sanitized);
        // Default to scorecard if match is completed (or has innings) with no live batters, or info if upcoming
        if (
          sanitized.status !== 'live' &&
          (!sanitized.activeBatters || sanitized.activeBatters.length === 0)
        ) {
          const fallbackTab = sanitized.inningsCards?.length > 0 ? 'scorecard' : 'info';
          setActiveTab((prev) => (prev === 'live' ? fallbackTab : prev));
        }
      } else if (!silent) {
        setDetail((prev) => prev || null);
      }
    } catch (err) {
      console.error('Failed to load detail:', err);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    loadDetail(false);
    const interval = setInterval(() => loadDetail(true), 6000);
    return () => clearInterval(interval);
  }, [matchKey]);

  const extra = detail?.matchInfoExtra;
  const compData =
    compMode === 'overall'
      ? extra?.teamComparison?.overall
      : extra?.teamComparison?.onVenue;
  const t1Comp = compData?.[0] || null;
  const t2Comp = compData?.[1] || null;

  // Filtered commentary feed items
  const filteredFeeds = (detail?.ballFeeds || []).filter((f) => {
    if (feedFilter === 'all') return true;
    if (feedFilter === 'wickets') return f.kind === 'wicket' || f.isWicket;
    if (feedFilter === 'boundaries') return f.isFour || f.isSix;
    if (feedFilter === 'overs') return f.kind === 'over_summary';
    return true;
  });

  // Key Incidents for Football-Style Timeline Tab
  const keyIncidents = (detail?.ballFeeds || []).filter((f) => {
    if (timelineFilter === 'all') {
      return (
        f.kind === 'wicket' ||
        f.isWicket ||
        f.isFour ||
        f.isSix ||
        f.kind === 'over_summary' ||
        f.kind === 'break_or_event'
      );
    }
    if (timelineFilter === 'wickets') return f.kind === 'wicket' || f.isWicket;
    if (timelineFilter === 'boundaries') return f.isFour || f.isSix;
    if (timelineFilter === 'breaks') return f.kind === 'break_or_event' || f.kind === 'over_summary';
    return true;
  });

  // Latest live event for broadcast ticker
  const rawStatus = detail?.statusText || '';
  const formattedStatus = formatLiveAction(rawStatus);
  const liveBall = getLiveBallUpdate(detail);
  const isLive = detail?.status === 'live';
  const isBallAction = Boolean(
    liveBall ||
      (formattedStatus &&
        /air|over|wicket|run|ball|four|six|wkt|no ball|wide|drop/i.test(formattedStatus))
  );

  const liveEvent =
    detail?.latestBallEvent ||
    (detail?.ballFeeds && detail.ballFeeds.length > 0
      ? {
          over: detail.ballFeeds[0].over || '',
          badge: detail.ballFeeds[0].isWicket
            ? 'W'
            : detail.ballFeeds[0].isSix
            ? '6'
            : detail.ballFeeds[0].isFour
            ? '4'
            : String(detail.ballFeeds[0].ballEvent || '•'),
          badgeType: detail.ballFeeds[0].isWicket
            ? 'wicket'
            : detail.ballFeeds[0].isSix
            ? 'six'
            : detail.ballFeeds[0].isFour
            ? 'boundary'
            : 'dot',
          label: detail.ballFeeds[0].isWicket
            ? 'WICKET!'
            : detail.ballFeeds[0].isSix
            ? 'SIX RUNS!'
            : detail.ballFeeds[0].isFour
            ? 'FOUR RUNS!'
            : 'Latest Delivery',
          title: detail.ballFeeds[0].header || 'Latest Ball Event',
          description: detail.ballFeeds[0].commentary || '',
          score: detail.ballFeeds[0].score || '',
        }
      : detail?.status === 'live' && formattedStatus && formattedStatus !== 'Live'
      ? {
          over: detail.currentOver || '',
          badge:
            formattedStatus.toUpperCase() === 'WICKET'
              ? 'W'
              : formattedStatus.toUpperCase() === 'FOUR'
              ? '4'
              : formattedStatus.toUpperCase() === 'SIX'
              ? '6'
              : '•',
          badgeType: /wicket|wkt/i.test(formattedStatus)
            ? 'wicket'
            : /air/i.test(formattedStatus)
            ? 'air'
            : /over/i.test(formattedStatus)
            ? 'over'
            : /six/i.test(formattedStatus)
            ? 'six'
            : /four/i.test(formattedStatus)
            ? 'boundary'
            : /run/i.test(formattedStatus)
            ? 'run'
            : /ball/i.test(formattedStatus)
            ? 'ball'
            : 'dot',
          label: formattedStatus.toUpperCase(),
          title: `Live Match Action: ${formattedStatus}`,
          description: `${detail.team1?.name || 'Side A'} vs ${detail.team2?.name || 'Side B'} — ${formattedStatus}`,
          score: detail.team1?.score || detail.team2?.score || '',
        }
      : null);

  if (loading && !detail) {
    return (
      <div className="md-root space-y-6">
        <style>{MD_STYLES}</style>
        <div className="md-skel h-8 w-40" />
        <div className="md-skel h-64" />
        <div className="md-skel h-96" />
        <div className="md-loader">
          <span className="md-loader-ring" />
          <span className="md-display text-xl tracking-[0.3em]">ASSEMBLING MATCH DATA</span>
        </div>
      </div>
    );
  }

  if (!detail) {
    return (
      <div className="md-root text-center py-24 space-y-6">
        <style>{MD_STYLES}</style>
        <div className="md-display text-6xl md-glitch" data-text="SIGNAL LOST">SIGNAL LOST</div>
        <p className="md-dim text-sm">Match details could not be loaded.</p>
        <div className="flex items-center justify-center gap-3">
          <button onClick={() => loadDetail(false)} className="md-btn md-btn-ghost">
            <span className="inline-flex items-center gap-2">
              <RefreshCw className="w-4 h-4" /> Retry
            </span>
          </button>
          <button onClick={() => navigate('/')} className="md-btn md-btn-red">
            <span className="inline-flex items-center gap-2">
              <ArrowLeft className="w-4 h-4" /> Back to matches
            </span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="md-root space-y-7">
      <style>{MD_STYLES}</style>

      {/* ============================================================ */}
      {/* TOP COMMAND BAR */}
      {/* ============================================================ */}
      <div className="relative z-10 flex items-center justify-between gap-3">
        <button onClick={() => navigate('/')} className="md-btn md-btn-ghost">
          <span className="inline-flex items-center gap-2">
            <ArrowLeft className="w-4 h-4" />
            <span>All Matches</span>
          </span>
        </button>

        <div className="hidden md:flex items-center gap-2 md-mono text-[11px] md-dim tracking-[0.2em] uppercase">
          <span className="md-dot md-dot-red" />
          <span>{detail.format ? `${detail.format} Match` : 'Match Detail'}</span>
        </div>

        <button onClick={() => loadDetail(false)} className="md-btn md-btn-ghost group">
          <span className="inline-flex items-center gap-2">
            <RefreshCw className="w-4 h-4 transition-transform duration-500 group-hover:rotate-180" />
            <span>Refresh</span>
          </span>
        </button>
      </div>

      {/* ============================================================ */}
      {/* HERO — CINEMATIC VERSUS SCOREBOARD */}
      {/* ============================================================ */}
      <section className="md-hero md-rise">
        <div className="md-hero-bg" aria-hidden="true">
          <div className="md-hero-glow-l" />
          <div className="md-hero-glow-r" />
          <div className="md-speedlines" />
          <div className="md-hero-slash" />
          <div className="md-hero-shine" />
        </div>

        {/* Meta bar */}
        <div className="relative z-10 px-5 md:px-8 pt-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="md-tag md-tag-gold">{detail.format}</span>
            {detail.seriesName && (
              <span className="md-display text-lg md:text-xl tracking-[0.12em] truncate max-w-[340px] md-text-soft">
                {detail.seriesName}
              </span>
            )}
          </div>
          <div className="flex items-center gap-4 min-w-0">
            {detail.venue && (
              <div className="flex items-center gap-1.5 text-xs md-dim truncate max-w-[320px]">
                <MapPin className="w-3.5 h-3.5 flex-none md-text-cyan" />
                <span className="truncate font-semibold tracking-wide">{detail.venue}</span>
              </div>
            )}
            <Badge status={detail.status} text={detail.statusText} />
          </div>
        </div>

        {/* Versus grid */}
        <div className="relative z-10 px-4 sm:px-6 md:px-8 py-5 md:py-10">
          <div className="grid grid-cols-2 md:grid-cols-11 items-center gap-4 sm:gap-6 md:gap-8">
            {/* Team 1 */}
            <div className="col-span-1 md:col-span-4 flex flex-col sm:flex-row items-center text-center sm:text-left gap-2.5 sm:gap-4 min-w-0">
              <div className="md-flag-frame flex-none">
                <Flag src={detail.team1?.flag} name={detail.team1?.name} size="w-12 h-12 sm:w-14 sm:h-14 md:w-20 md:h-20" />
              </div>
              <div className="min-w-0 w-full">
                <h2 className="md-display text-xl sm:text-3xl md:text-4xl leading-tight truncate md-text-strong">
                  {detail.team1?.name}
                </h2>
                <div className="flex flex-wrap items-baseline justify-center sm:justify-start gap-1.5 mt-1">
                  <span className="md-score text-2xl sm:text-4xl md:text-[56px]">
                    {detail.team1?.score?.split('(')[0]?.trim() || '–'}
                  </span>
                  {detail.team1?.score?.includes('(') && (
                    <span className="md-mono text-[11px] sm:text-xs md-dim">
                      ({detail.team1?.score?.split('(')[1]}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Center pillar (centered below teams on mobile, middle column on desktop) */}
            <div className="col-span-2 order-last md:order-none md:col-span-3 flex flex-col items-center justify-center text-center gap-2 pt-3 mt-1 border-t border-neutral-200 dark:border-zinc-800 md:border-t-0 md:pt-0 md:mt-0">
              <div className={`md-live-chip ${isBallAction ? 'md-live-chip-action' : ''}`}>
                <Radio className="w-3.5 h-3.5 md-flicker" />
                <span className="font-bold tracking-wider">
                  {isLive
                    ? (liveBall ? (getBallCaption(liveBall) || 'BALL UPDATE') : (formattedStatus || 'LIVE MATCH'))
                    : 'FULL TIME'}
                </span>
              </div>

              {isLive && liveBall ? (
                <div className="md-center-ball-wrap my-1">
                  <div
                    className={`md-center-ball md-center-ball-${getBallStyle(liveBall)}`}
                    key={liveBall}
                  >
                    <span>{liveBall}</span>
                  </div>
                </div>
              ) : (
                <div className="md-vs" aria-hidden="true">
                  <span>VS</span>
                </div>
              )}

              {detail.equation && (
                <div className="md-equation justify-center">
                  <Zap className="w-4 h-4 flex-none" />
                  <span className="leading-tight">{detail.equation}</span>
                </div>
              )}

              {(detail.crr || detail.rrr) && (
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {detail.crr && (
                    <span className="md-stat-pill">
                      <span className="md-dim">CRR</span>
                      <b className="md-text-cyan">{detail.crr}</b>
                    </span>
                  )}
                  {detail.rrr && (
                    <span className="md-stat-pill">
                      <span className="md-dim">RRR</span>
                      <b className="md-text-gold">{detail.rrr}</b>
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Team 2 */}
            <div className="col-span-1 md:col-span-4 flex flex-col sm:flex-row items-center sm:justify-end text-center sm:text-right gap-2.5 sm:gap-4 min-w-0">
              <div className="order-2 sm:order-1 min-w-0 w-full">
                <h2 className="md-display text-xl sm:text-3xl md:text-4xl leading-tight truncate md-text-strong">
                  {detail.team2?.name}
                </h2>
                <div className="flex flex-wrap items-baseline justify-center sm:justify-end gap-1.5 mt-1">
                  <span className="md-score text-2xl sm:text-4xl md:text-[56px]">
                    {detail.team2?.score?.split('(')[0]?.trim() || '–'}
                  </span>
                  {detail.team2?.score?.includes('(') && (
                    <span className="md-mono text-[11px] sm:text-xs md-dim">
                      ({detail.team2?.score?.split('(')[1]}
                    </span>
                  )}
                </div>
              </div>
              <div className="order-1 sm:order-2 md-flag-frame flex-none">
                <Flag src={detail.team2?.flag} name={detail.team2?.name} size="w-12 h-12 sm:w-14 sm:h-14 md:w-20 md:h-20" />
              </div>
            </div>
          </div>
        </div>

        {/* Live event ticker (responsive & readable on mobile) */}
        {liveEvent && (
          <div className={`md-ticker md-ticker-${liveEvent.badgeType || 'dot'} flex-col sm:flex-row items-stretch sm:items-center`}>
            <div className="flex items-center justify-between gap-2 sm:contents">
              <div className="flex-none">
                {liveEvent.badgeType === 'wicket' ? (
                  <span className="md-burst md-burst-red animate-pulse">
                    <ShieldAlert className="w-4 h-4" />
                    <span>WICKET!</span>
                  </span>
                ) : liveEvent.badgeType === 'air' ? (
                  <span className="md-burst md-burst-red animate-pulse">
                    <Radio className="w-4 h-4 md-flicker" />
                    <span>BALL IN AIR</span>
                  </span>
                ) : liveEvent.badgeType === 'over' ? (
                  <span className="md-burst md-burst-red">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{liveEvent.label}</span>
                  </span>
                ) : liveEvent.badgeType === 'run' || liveEvent.badgeType === 'ball' ? (
                  <span className="md-burst md-burst-red">
                    <Flame className="w-4 h-4" />
                    <span>{liveEvent.label}</span>
                  </span>
                ) : liveEvent.badgeType === 'boundary' ? (
                  <span className="md-burst md-burst-cyan">
                    <Flame className="w-4 h-4" />
                    <span>FOUR RUNS</span>
                  </span>
                ) : liveEvent.badgeType === 'six' ? (
                  <span className="md-burst md-burst-gold">
                    <Zap className="w-4 h-4" />
                    <span>SIX RUNS</span>
                  </span>
                ) : liveEvent.badgeType === 'break' ? (
                  <span className="md-burst md-burst-mute">
                    <Clock className="w-4 h-4" />
                    <span>{liveEvent.label}</span>
                  </span>
                ) : (
                  <span className="md-burst md-burst-red">
                    <span className="md-dot md-dot-cyan" />
                    <span>{liveEvent.label}</span>
                  </span>
                )}
              </div>

              {liveEvent.score && (
                <div className="flex-none md-ticker-score sm:order-3">{liveEvent.score}</div>
              )}
            </div>

            <div className="flex-1 min-w-0 text-sm sm:order-2">
              <div className="flex flex-wrap items-baseline gap-2">
                {liveEvent.over && (
                  <span className="md-mono font-bold md-text-gold flex-none">Ov {liveEvent.over}</span>
                )}
                <span className="font-bold md-text-strong tracking-wide break-words">{liveEvent.title}</span>
              </div>
              {liveEvent.description && !/^over\s+null$/i.test(String(liveEvent.description).trim()) && (
                <p
                  className="md-dim mt-1 text-xs leading-relaxed break-words"
                  dangerouslySetInnerHTML={{ __html: liveEvent.description }}
                />
              )}
            </div>
          </div>
        )}
      </section>

      {/* ============================================================ */}
      {/* MISSION TABS */}
      {/* ============================================================ */}
      <nav className="relative z-10 flex items-center gap-3 overflow-x-auto pb-2 md-noscroll">
        {[
          { id: 'live', label: 'Live Match Center', icon: Activity },
          { id: 'timeline', label: 'Match Timeline & Key Events', icon: Clock },
          { id: 'scorecard', label: 'Full Scorecard', icon: Trophy },
          { id: 'info', label: 'Pitch & Venue Insights', icon: Info },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`md-tab ${activeTab === tab.id ? 'md-tab-active' : ''}`}
            >
              <span className="md-tab-inner">
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
                {tab.id === 'live' && detail.status === 'live' && (
                  <span className="md-dot md-dot-red" />
                )}
              </span>
            </button>
          );
        })}
      </nav>

      {/* ================= TAB 1: LIVE MATCH ================= */}
      {activeTab === 'live' && (() => {
        const sortedOvers = Array.isArray(detail.recentOvers)
          ? [...detail.recentOvers].sort((a, b) => Number(b.over) - Number(a.over))
          : [];
        const latestOver = sortedOvers[0];

        // Current over ball-by-ball commentary for mobile unified view
        const allBallFeeds = Array.isArray(detail.ballFeeds) ? detail.ballFeeds : [];
        const firstBallWithOver = allBallFeeds.find((f) => f.over && f.kind !== 'over_summary');
        const currentOverPrefix = firstBallWithOver ? String(firstBallWithOver.over).split('.')[0] : null;
        const currentOverCommentary = currentOverPrefix
          ? allBallFeeds
              .filter((f) => f.kind !== 'over_summary' && String(f.over || '').split('.')[0] === currentOverPrefix)
              .slice(0, 8)
          : allBallFeeds.filter((f) => f.kind !== 'over_summary').slice(0, 6);

        // Map batter key/name -> { fours, sixes } from inningsCards
        const batterBoundaryMap = new Map();
        if (Array.isArray(detail.inningsCards)) {
          detail.inningsCards.forEach((inn) => {
            (inn.batting || []).forEach((row) => {
              const info = { fours: row.fours ?? 0, sixes: row.sixes ?? 0 };
              if (row.player?.key) batterBoundaryMap.set(String(row.player.key), info);
              if (row.player?.name) batterBoundaryMap.set(String(row.player.name).toLowerCase(), info);
            });
          });
        }
        const getBatterBoundaries = (b) => {
          const fromCard =
            batterBoundaryMap.get(String(b.id || '')) ||
            batterBoundaryMap.get(String(b.name || '').toLowerCase());
          return {
            fours: b.fours ?? fromCard?.fours ?? 0,
            sixes: b.sixes ?? fromCard?.sixes ?? 0,
          };
        };

        return (
        <div key="live" className="space-y-7 md-rise">
          {/* MOBILE-ONLY UNIFIED LIVE SCOREBOARD (Batters + Striker + Bowler + Current Over + Ball-by-Ball) */}
          {(detail.activeBatters?.length > 0 || detail.currentBowler || latestOver || currentOverCommentary.length > 0) && (
            <section className="md:hidden md-panel p-4 space-y-3.5">
              {/* Card Header */}
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-neutral-200 dark:border-zinc-800">
                <div className="flex items-center gap-2">
                  <Flame className="w-4 h-4 md-text-red" />
                  <span className="font-bold text-xs uppercase tracking-wider md-text-strong">
                    Live Crease &amp; Current Over
                  </span>
                </div>
                {latestOver && (
                  <span className="md-tag md-tag-cyan">
                    Ov {latestOver.over}: {latestOver.runs} {latestOver.runs === 1 ? 'run' : 'runs'}
                  </span>
                )}
              </div>

              {/* Batters (Striker Clearly Highlighted) */}
              {detail.activeBatters?.length > 0 && (
                <div className="space-y-1.5">
                  <div className="grid grid-cols-12 text-[10px] font-mono uppercase md-dim px-2">
                    <span className="col-span-5">Batter</span>
                    <span className="col-span-3 text-right">R (B)</span>
                    <span className="col-span-1 text-right">4s</span>
                    <span className="col-span-1 text-right">6s</span>
                    <span className="col-span-2 text-right">SR</span>
                  </div>
                  {detail.activeBatters.map((b) => {
                    const ballsNum = parseInt(b.balls, 10);
                    const sr = ballsNum > 0 ? ((parseInt(b.runs, 10) / ballsNum) * 100).toFixed(1) : '–';
                    const { fours, sixes } = getBatterBoundaries(b);
                    return (
                      <div
                        key={b.id}
                        className={`grid grid-cols-12 items-center px-2.5 py-2 rounded-lg text-xs ${
                          b.onStrike
                            ? 'bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/60'
                            : 'bg-neutral-50 dark:bg-zinc-900/60 border border-neutral-200 dark:border-zinc-800'
                        }`}
                      >
                        <div className="col-span-5 flex items-center gap-1.5 min-w-0 pr-1">
                          {b.onStrike && (
                            <Zap className="w-3.5 h-3.5 flex-none text-amber-600 dark:text-amber-400 fill-amber-500" />
                          )}
                          <Link
                            to={`/player/${encodeURIComponent(b.id)}`}
                            className="font-bold md-text-strong truncate hover:underline"
                          >
                            {b.name}
                          </Link>
                          {b.onStrike && (
                            <span className="text-[9px] font-mono font-extrabold px-1 py-0.2 rounded bg-amber-500 text-white flex-none">
                              *
                            </span>
                          )}
                        </div>
                        <div className="col-span-3 text-right font-mono font-bold md-text-strong">
                          {b.runs}
                          <span className="text-[10px] font-normal md-dim ml-0.5">({b.balls})</span>
                        </div>
                        <div className="col-span-1 text-right font-mono font-semibold md-text-cyan">
                          {fours}
                        </div>
                        <div className="col-span-1 text-right font-mono font-semibold md-text-gold">
                          {sixes}
                        </div>
                        <div className="col-span-2 text-right font-mono text-[11px] md-dim">
                          {sr}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Current Bowler */}
              {detail.currentBowler && (
                <div className="flex items-center justify-between px-2.5 py-2 rounded-lg bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800/60 text-xs">
                  <div className="min-w-0">
                    <span className="text-[9px] font-mono uppercase md-text-cyan block">Bowler</span>
                    <Link
                      to={`/player/${encodeURIComponent(detail.currentBowler.id)}`}
                      className="font-bold md-text-strong truncate block hover:underline"
                    >
                      {detail.currentBowler.name}
                    </Link>
                  </div>
                  <div className="text-right font-mono flex-none">
                    <span className="font-bold md-text-strong">
                      {detail.currentBowler.wickets}-{detail.currentBowler.runs}
                    </span>
                    <span className="text-[11px] md-dim ml-1">({detail.currentBowler.overs})</span>
                    <span className="block text-[10px] md-text-cyan">Econ {detail.currentBowler.econ}</span>
                  </div>
                </div>
              )}

              {/* Current Over Balls */}
              {latestOver && (
                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-[11px] font-mono font-bold md-dim flex-none">
                    Ov {latestOver.over}
                  </span>
                  <div className="flex flex-wrap items-center gap-1 flex-1 justify-end">
                    {(latestOver.balls || []).map((b, bIdx) => (
                      <span key={bIdx} className={getBallClass(b.ball)}>
                        {b.ball}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Current Over Ball-by-Ball Commentary */}
              {currentOverCommentary.length > 0 && (
                <div className="pt-2 border-t border-neutral-200 dark:border-zinc-800 space-y-2">
                  <div className="text-[10px] font-mono font-bold uppercase tracking-wider md-dim">
                    Current Over Commentary
                  </div>
                  <div className="divide-y divide-neutral-100 dark:divide-zinc-800/80 max-h-56 overflow-y-auto md-scroll pr-1">
                    {currentOverCommentary.map((feed) => (
                      <div key={feed.id} className="py-2 first:pt-0 last:pb-0 flex items-start gap-2.5 text-xs">
                        <div className="flex flex-col items-center gap-1 flex-none w-9">
                          <span className="md-mono text-[10px] font-bold md-dim">
                            {feed.over || '–'}
                          </span>
                          <span className={getBallClass(feed.isCatchDrop ? 'cd' : feed.ballEvent || (feed.kind === 'wicket' ? 'W' : ''))}>
                            {feed.isCatchDrop ? 'CD' : feed.ballEvent || (feed.kind === 'wicket' ? 'W' : '•')}
                          </span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="font-bold md-text-strong text-[11px]">
                            {feed.header ||
                              (feed.bowler && feed.batter
                                ? `${feed.bowler} to ${feed.batter}`
                                : feed.kind === 'wicket'
                                ? `${feed.player || 'Wicket'} ${feed.wicketDesc || ''}`
                                : 'Delivery')}
                          </div>
                          {(feed.commentary || feed.html || feed.text) && (
                            <div
                              className="md-text-soft text-[11px] leading-snug mt-0.5 break-words"
                              dangerouslySetInnerHTML={{
                                __html: feed.commentary || feed.html || feed.text || '',
                              }}
                            />
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}

          {/* 1. PLAYERS CURRENTLY AT CREASE (DESKTOP) */}
          {(detail.activeBatters?.length > 0 || detail.currentBowler) && (
            <section className="hidden md:block md-panel p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <SectionTitle icon={Flame} accent="red">Currently at Crease</SectionTitle>
                {latestOver && (
                  <span className="md-stat-pill">
                    <span className="md-dim">Latest Over (Ov {latestOver.over})</span>
                    <b className="md-text-gold">{latestOver.runs} {latestOver.runs === 1 ? 'run' : 'runs'}</b>
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {detail.activeBatters?.map((b) => {
                  const { fours, sixes } = getBatterBoundaries(b);
                  return (
                  <div
                    key={b.id}
                    className={`md-hero-card ${b.onStrike ? 'md-hero-card-strike' : ''}`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Link
                        to={`/player/${encodeURIComponent(b.id)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="md-avatar"
                        title={`View ${b.name}'s profile`}
                      >
                        <PlayerJersey player={b} team={{ key: detail.battingTeamKey }} />
                      </Link>
                      <div className="min-w-0">
                        <Link
                          to={`/player/${encodeURIComponent(b.id)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="md-player-link block text-base truncate"
                        >
                          {b.name}{' '}
                          {b.onStrike && (
                            <Zap className="w-3.5 h-3.5 inline-block ml-1 md-text-gold md-fill-gold" />
                          )}
                        </Link>
                        <span className={`md-mono text-[10px] tracking-[0.2em] uppercase ${b.onStrike ? 'md-text-gold' : 'md-dim'}`}>
                          {b.onStrike ? 'On strike' : 'Non-striker'}
                        </span>
                      </div>
                    </div>
                    <div className="text-right flex-none">
                      <div className="md-display text-3xl leading-none md-text-strong">
                        {b.runs}
                        <span className="md-mono text-xs md-dim ml-1">({b.balls})</span>
                      </div>
                      <div className="md-mono text-[10px] mt-1 flex items-center justify-end gap-2">
                        <span className="md-text-cyan">4s: {fours}</span>
                        <span className="md-text-gold">6s: {sixes}</span>
                        {parseInt(b.balls, 10) > 0 && (
                          <span className="md-dim">
                            SR {((parseInt(b.runs, 10) / parseInt(b.balls, 10)) * 100).toFixed(1)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  );
                })}

                {detail.currentBowler && (
                  <div className="sm:col-span-2 lg:col-span-1 md-hero-card md-hero-card-bowler">
                    <div className="flex items-center gap-3 min-w-0">
                      <Link
                        to={`/player/${encodeURIComponent(detail.currentBowler.id)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="md-avatar"
                        title={`View ${detail.currentBowler.name}'s profile`}
                      >
                        <PlayerJersey
                          player={detail.currentBowler}
                          team={{ key: detail.bowlingTeamKey }}
                        />
                      </Link>
                      <div className="min-w-0">
                        <Link
                          to={`/player/${encodeURIComponent(detail.currentBowler.id)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="md-player-link block text-base truncate"
                        >
                          {detail.currentBowler.name}
                        </Link>
                        <span className="md-mono text-[10px] tracking-[0.2em] uppercase md-text-cyan">
                          Current Bowler
                        </span>
                      </div>
                    </div>
                    <div className="text-right flex-none">
                      <div className="md-display text-3xl leading-none md-text-strong">
                        {detail.currentBowler.wickets}-{detail.currentBowler.runs}{' '}
                        <span className="md-mono text-xs md-dim">({detail.currentBowler.overs})</span>
                      </div>
                      <div className="md-mono text-[10px] md-text-cyan mt-1">
                        Econ {detail.currentBowler.econ}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {(Boolean(detail.partnership) || Boolean(detail.lastWicket)) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {detail.partnership && (
                    <div className="md-card p-4">
                      <span className="md-label">Partnership</span>
                      <span className="md-display text-2xl leading-none mt-1 block md-text-strong">
                        {typeof detail.partnership === 'object'
                          ? `${detail.partnership.runs ?? 0} `
                          : detail.partnership}
                        {typeof detail.partnership === 'object' && detail.partnership.balls != null && (
                          <span className="md-mono text-xs md-dim">
                            ({detail.partnership.balls} balls)
                          </span>
                        )}
                      </span>
                      {typeof detail.partnership === 'object' &&
                        (detail.partnership.batter1 || detail.partnership.batter2) && (
                          <div className="text-xs md-dim truncate mt-1.5 font-semibold">
                            {detail.partnership.batter1} &amp; {detail.partnership.batter2}
                          </div>
                        )}
                    </div>
                  )}

                  {detail.lastWicket && (
                    <div className="md-card md-card-red p-4">
                      <span className="md-label md-text-red">Last Wicket</span>
                      <span className="font-bold text-sm md-text-strong mt-1 block truncate">
                        {typeof detail.lastWicket === 'object' ? (
                          <>
                            {detail.lastWicket.name}{' '}
                            {detail.lastWicket.runs !== '' && (
                              <b className="md-mono">
                                {detail.lastWicket.runs}
                                {detail.lastWicket.balls ? ` (${detail.lastWicket.balls}b)` : ''}
                              </b>
                            )}
                          </>
                        ) : (
                          detail.lastWicket
                        )}
                      </span>
                      {typeof detail.lastWicket === 'object' && detail.lastWicket.dismissal && (
                        <div className="text-xs md-text-red truncate mt-1 font-semibold italic">
                          {detail.lastWicket.dismissal}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </section>
          )}

          {/* 2. RECENT OVERS TIMELINE (LATEST OVERS FIRST + LATEST OVER RUNS) */}
          {sortedOvers.length > 0 && (
            <section className="md-panel p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <SectionTitle icon={Activity} accent="cyan">Recent Overs Timeline</SectionTitle>
                <div className="flex flex-wrap items-center gap-2">
                  {latestOver && (
                    <span className="md-stat-pill">
                      <span className="md-dim">Latest Over (Ov {latestOver.over})</span>
                      <b className="md-text-gold">{latestOver.runs} {latestOver.runs === 1 ? 'run' : 'runs'}</b>
                    </span>
                  )}
                  {detail.crr && (
                    <span className="md-stat-pill">
                      <span className="md-dim">Current Run Rate</span>
                      <b className="md-text-cyan">{detail.crr}</b>
                    </span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {sortedOvers.map((ov, idx) => (
                  <div key={ov.over ?? idx} className="md-card md-card-hover p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-baseline gap-2">
                        <span className="md-display text-2xl leading-none md-text-strong">Ov {ov.over}</span>
                        {ov.teamScore && (
                          <span className="md-mono text-[11px] md-dim">· {ov.teamScore}</span>
                        )}
                      </div>
                      <span className="md-tag md-tag-cyan">
                        {ov.runs} {ov.runs === 1 ? 'run' : 'runs'}
                      </span>
                    </div>

                    {ov.bowler && (
                      <div className="text-xs md-dim truncate font-semibold">
                        Bowler: <span className="md-text-soft">{ov.bowler}</span>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      {(ov.balls || []).map((b, bIdx) => (
                        <span
                          key={bIdx}
                          className={getBallClass(b.ball)}
                          title={b.bowler ? `Bowler: ${b.bowler}` : undefined}
                        >
                          {b.ball}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
            {/* Left column: commentary (adequate spacing) */}
            <section className={`${detail.projectedScores?.rows?.length > 0 ? 'lg:col-span-7' : 'lg:col-span-12'} md-panel p-5 sm:p-6 space-y-4`}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <SectionTitle icon={Radio} accent="red">Ball-by-Ball Commentary</SectionTitle>
                <div className="flex flex-wrap items-center gap-1.5">
                  {[
                    { id: 'all', label: 'All' },
                    { id: 'wickets', label: 'Wickets' },
                    { id: 'boundaries', label: 'Boundaries' },
                    { id: 'overs', label: 'Overs' },
                  ].map((btn) => (
                    <button
                      key={btn.id}
                      onClick={() => setFeedFilter(btn.id)}
                      className={`md-chip ${feedFilter === btn.id ? 'md-chip-active' : ''}`}
                    >
                      <span>{btn.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="max-h-[680px] overflow-y-auto space-y-3 text-xs pr-1 md-scroll">
                {filteredFeeds.length > 0 ? (
                  filteredFeeds.map((feed) => {
                    if (feed.kind === 'over_summary') {
                      return (
                        <div key={feed.id} className="md-feed md-feed-cyan space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <Flag src={feed.teamFlag} name={feed.team} size="w-5 h-5" />
                              <div className="flex items-baseline gap-2 min-w-0">
                                <span className="md-display text-lg leading-none md-text-cyan">
                                  {feed.teamShort || feed.team || 'Team'}
                                </span>
                                <span className="md-mono text-sm font-bold md-text-strong">
                                  {feed.score ? feed.score.replace('/', '-') : '–'}
                                </span>
                                <span className="md-mono text-xs md-dim">{feed.over}.0</span>
                                {feed.inning && (
                                  <span className="text-[10px] md-dim">
                                    {feed.inning === 1 ? '1st Inn' : feed.inning === 2 ? '2nd Inn' : `${feed.inning}th Inn`}
                                  </span>
                                )}
                              </div>
                            </div>
                            <span className="md-tag md-tag-gold">Over</span>
                          </div>

                          <div className="md-divider" />

                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2 md-dim">
                              <span className="font-bold md-text-soft">{feed.bowler || 'Bowler'}</span>
                              {feed.bowlerFigures && (
                                <span className="md-mono text-[11px]">({feed.bowlerFigures})</span>
                              )}
                              <span>·</span>
                              <span className="md-mono font-semibold">
                                {feed.runs} {feed.runs === 1 ? 'run' : 'runs'}
                              </span>
                            </div>
                            {feed.balls?.length > 0 && (
                              <div className="flex items-center gap-1">
                                {feed.balls.map((b, bIdx) => (
                                  <span key={bIdx} className={getBallClass(b)}>
                                    {b}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>

                          {(feed.batter1 || feed.batter2) && (
                            <div className="flex flex-wrap items-center gap-3 text-[11px] md-mono md-dim">
                              {feed.batter1?.name && (
                                <span>
                                  {feed.batter1.name} <b className="md-text-soft">{feed.batter1.score}</b>
                                </span>
                              )}
                              {feed.batter1?.name && feed.batter2?.name && <span>·</span>}
                              {feed.batter2?.name && (
                                <span>
                                  {feed.batter2.name} <b className="md-text-soft">{feed.batter2.score}</b>
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    }

                    if (feed.kind === 'wicket') {
                      return (
                        <div key={feed.id} className="md-feed md-feed-wicket space-y-3">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="md-wicket-stamp">WICKET!</span>
                              {feed.over && (
                                <span className="md-mono text-xs font-bold md-text-red">Ov {feed.over}</span>
                              )}
                            </div>
                            {feed.score && (
                              <span className="md-mono text-xs font-bold md-text-strong">{feed.score}</span>
                            )}
                          </div>

                          <div className="flex items-center gap-3">
                            {feed.playerImg && (
                              <img
                                src={feed.playerImg}
                                alt=""
                                className="md-wicket-img"
                                onError={(e) => {
                                  e.currentTarget.style.display = 'none';
                                }}
                              />
                            )}
                            <div className="flex-1 min-w-0">
                              <div className="flex items-baseline gap-2">
                                {feed.playerKey ? (
                                  <Link
                                    to={`/player/${encodeURIComponent(feed.playerKey)}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="md-player-link md-player-link-red text-base truncate"
                                  >
                                    {feed.player}
                                  </Link>
                                ) : (
                                  <span className="font-bold text-base md-text-strong truncate">{feed.player}</span>
                                )}
                                <span className="md-mono text-xs font-semibold md-dim">
                                  {feed.runs} ({feed.balls}b)
                                </span>
                              </div>
                              <p className="text-xs md-text-red italic font-semibold">{feed.wicketDesc}</p>
                            </div>
                          </div>

                          {feed.commentary && (
                            <div
                              className="text-xs md-text-soft leading-relaxed"
                              dangerouslySetInnerHTML={{ __html: feed.commentary }}
                            />
                          )}
                        </div>
                      );
                    }

                    if (feed.kind === 'break_or_event') {
                      const tone =
                        feed.eventType === 'injury'
                          ? 'gold'
                          : feed.eventType === 'rain_delay'
                            ? 'cyan'
                            : feed.eventType === 'break'
                              ? 'rose'
                              : 'mute';
                      return (
                        <div key={feed.id} className={`md-feed md-feed-${tone} flex items-start gap-3`}>
                          <div className={`md-icon-box md-icon-${tone}`}>
                            {feed.eventType === 'injury' ? (
                              <ShieldAlert className="w-4 h-4" />
                            ) : feed.eventType === 'rain_delay' ? (
                              <CloudRain className="w-4 h-4" />
                            ) : feed.eventType === 'break' ? (
                              <Coffee className="w-4 h-4" />
                            ) : feed.eventType === 'bowling_change' ? (
                              <Repeat className="w-4 h-4" />
                            ) : (
                              <Clock className="w-4 h-4" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between font-bold text-xs mb-1 md-text-strong">
                              <span className="md-display text-base tracking-[0.08em]">{feed.title || 'Match Event'}</span>
                              {feed.over && <span className="md-mono text-[11px] md-dim">Ov {feed.over}</span>}
                            </div>
                            <div
                              className="leading-relaxed md-text-soft"
                              dangerouslySetInnerHTML={{ __html: feed.text }}
                            />
                          </div>
                        </div>
                      );
                    }

                    if (feed.kind === 'milestone') {
                      return (
                        <div key={feed.id} className="md-feed md-feed-milestone flex items-start gap-3">
                          <div className="md-icon-box md-icon-gold">
                            <Trophy className="w-4 h-4" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <span className="md-label md-text-gold">Milestone</span>
                            <div className="text-sm font-bold md-text-strong mt-0.5">{feed.text}</div>
                          </div>
                        </div>
                      );
                    }

                    return (
                      <div key={feed.id} className="md-feed md-feed-ball flex items-start gap-3 group">
                        <div className="flex flex-col items-center gap-1.5 flex-none w-11">
                          <span className="md-mono text-[11px] font-bold md-dim">
                            {feed.over || '–'}
                          </span>
                          <span className={getBallClass(feed.isCatchDrop ? 'cd' : feed.ballEvent)}>
                            {feed.isCatchDrop ? 'CD' : feed.ballEvent}
                          </span>
                        </div>
                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <div className="font-bold md-text-strong truncate tracking-wide">
                              {feed.header ||
                                (feed.bowler && feed.batter
                                  ? `${feed.bowler} to ${feed.batter}`
                                  : 'Delivery')}
                            </div>
                            {feed.score && (
                              <span className="md-mono font-bold text-[11px] md-dim flex-none">{feed.score}</span>
                            )}
                          </div>
                          <div
                            className="md-text-soft leading-relaxed break-words"
                            dangerouslySetInnerHTML={{
                              __html: feed.commentary || feed.html || '',
                            }}
                          />
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <EmptyState>No commentary entries available for this filter.</EmptyState>
                )}
              </div>
            </section>

            {/* Right column: projected score */}
            {detail.projectedScores && detail.projectedScores.rows?.length > 0 && (
              <div className="lg:col-span-5 space-y-7">
                <section className="md-panel p-5 sm:p-6 space-y-4">
                  <SectionTitle icon={TrendingUp} accent="gold">Projected Score (RR Projections)</SectionTitle>
                  <div className="md-table-wrap">
                    <table className="md-table">
                      <thead>
                        <tr>
                          <th>Run Rate</th>
                          {(detail.projectedScores.rates || []).map((r, i) => (
                            <th key={i} className="text-right">
                              {r}{i === 0 ? '*' : ''}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {detail.projectedScores.rows.map((row, i) => (
                          <tr key={i}>
                            <td className="md-text-soft font-semibold">{row.overs} Overs</td>
                            {row.scores.map((s, idx) => (
                              <td key={idx} className="text-right md-mono font-bold md-text-strong">
                                {s}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              </div>
            )}
          </div>
        </div>
        );
      })()}

      {/* ================= TAB 2: TIMELINE ================= */}
      {activeTab === 'timeline' && (
        <section key="timeline" className="md-panel p-6 md:p-8 space-y-7 md-rise">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="md-mono text-[10px] tracking-[0.35em] md-text-red uppercase">Chronicle</div>
              <h3 className="md-display text-3xl md:text-4xl leading-none md-text-strong mt-1">
                Match Incidents &amp; Progression Timeline
              </h3>
              <p className="text-xs md-dim mt-2">
                Key match incidents chronologically tracked like a football match event stream
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: 'all', label: 'All Incidents' },
                { id: 'wickets', label: 'Wickets Only' },
                { id: 'boundaries', label: 'Boundaries (4s/6s)' },
                { id: 'breaks', label: 'Overs & Breaks' },
              ].map((btn) => (
                <button
                  key={btn.id}
                  onClick={() => setTimelineFilter(btn.id)}
                  className={`md-chip ${timelineFilter === btn.id ? 'md-chip-active' : ''}`}
                >
                  <span>{btn.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="md-timeline">
            {keyIncidents.length > 0 ? (
              keyIncidents.map((ev, i) => {
                const isWkt = ev.kind === 'wicket' || ev.isWicket;
                const is4 = ev.isFour;
                const is6 = ev.isSix;
                const isOver = ev.kind === 'over_summary';
                const tone = isWkt ? 'red' : is6 ? 'gold' : is4 ? 'cyan' : isOver ? 'amber' : 'mute';

                return (
                  <div key={ev.id || i} className="relative flex items-start gap-4">
                    <div className={`md-node md-node-${tone}`}>
                      {isWkt ? (
                        <ShieldAlert className="w-3.5 h-3.5" />
                      ) : is6 || is4 ? (
                        <Zap className="w-3.5 h-3.5" />
                      ) : isOver ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : (
                        <Clock className="w-3.5 h-3.5" />
                      )}
                    </div>

                    <div className={`flex-1 md-feed md-feed-tl md-feed-tl-${tone} space-y-2`}>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          {ev.over && <span className="md-tag md-tag-mute">Ov {ev.over}</span>}
                          <span className={`md-display text-xl leading-none tracking-[0.08em] md-text-${tone}`}>
                            {isWkt
                              ? 'Wicket'
                              : is6
                                ? 'Six (Boundary)'
                                : is4
                                  ? 'Four (Boundary)'
                                  : isOver
                                    ? `End of Over ${ev.over}`
                                    : ev.title || 'Match Event'}
                          </span>
                        </div>
                        {ev.score && (
                          <span className="md-mono text-xs font-bold md-text-soft">{ev.score}</span>
                        )}
                      </div>

                      {isWkt ? (
                        <div>
                          <div className="font-bold text-base md-text-strong">
                            {ev.player || ev.batter || 'Batsman'}
                            <span className="md-mono font-semibold text-xs md-dim ml-2">
                              {ev.score || `${ev.runs || 0} (${ev.balls || 0}b)`}
                            </span>
                          </div>
                          <div className="text-xs md-text-red font-semibold italic mt-0.5">
                            {ev.wicketDesc || ev.dismissal || 'Dismissed'}
                          </div>
                          {ev.commentary && (
                            <p
                              className="text-xs md-text-soft mt-1.5 leading-relaxed"
                              dangerouslySetInnerHTML={{ __html: ev.commentary }}
                            />
                          )}
                        </div>
                      ) : isOver ? (
                        <div className="flex items-center justify-between text-xs">
                          <span className="md-dim">
                            Bowler: <b className="md-text-soft">{ev.bowler}</b>
                            {ev.bowlerFigures && ` (${ev.bowlerFigures})`}
                          </span>
                          <span className="md-mono font-bold md-text-strong">
                            {ev.runs} {ev.runs === 1 ? 'run' : 'runs'}
                          </span>
                        </div>
                      ) : ev.kind === 'break_or_event' ? (
                        <p
                          className="text-xs md-text-soft leading-relaxed"
                          dangerouslySetInnerHTML={{ __html: ev.text || ev.commentary || 'Match Stoppage / Update' }}
                        />
                      ) : (
                        <div>
                          {(ev.header || (ev.bowler && ev.batter)) && (
                            <div className="font-bold text-xs md-text-strong tracking-wide">
                              {ev.header || `${ev.bowler} to ${ev.batter}`}
                            </div>
                          )}
                          {(ev.commentary || ev.text) && (
                            <p
                              className="text-xs md-text-soft mt-0.5 leading-relaxed"
                              dangerouslySetInnerHTML={{ __html: ev.commentary || ev.text || '' }}
                            />
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            ) : (
              <EmptyState>No key incidents found for the selected filter.</EmptyState>
            )}
          </div>
        </section>
      )}

      {/* ================= TAB 3: SCORECARD ================= */}
      {activeTab === 'scorecard' && (
        <div key="scorecard" className="space-y-6 md-rise">
          {(detail.inningsCards || []).length > 0 && (
            <div className="flex flex-wrap items-center gap-3">
              {detail.inningsCards.map((inn, innIdx) => {
                const isSelected = selectedScorecardInn === innIdx;
                return (
                  <button
                    key={innIdx}
                    onClick={() => setSelectedScorecardInn(innIdx)}
                    className={`md-inn-btn ${isSelected ? 'md-inn-btn-active' : ''}`}
                  >
                    <Flag src={inn.team?.flag} name={inn.team?.name} size="w-6 h-6" />
                    <span className="md-display text-lg leading-none tracking-[0.06em]">
                      {inn.team?.name || `Innings ${innIdx + 1}`}
                      {detail.inningsCards.length > 2
                        ? ` (${inn.inningNum === 1 || innIdx === 0 ? '1st Inn' : inn.inningNum === 2 || innIdx === 1 ? '1st Inn' : '2nd Inn'})`
                        : ''}
                    </span>
                    {inn.score && <span className="md-inn-score">{inn.score}</span>}
                  </button>
                );
              })}
            </div>
          )}

          {(() => {
            const inningsList = detail.inningsCards || [];
            const activeInnIdx =
              selectedScorecardInn < inningsList.length ? selectedScorecardInn : 0;
            const inn = inningsList[activeInnIdx];

            if (!inn) {
              return (
                <div className="md-panel">
                  <EmptyState>No scorecard available for this match.</EmptyState>
                </div>
              );
            }

            return (
              <section className="md-panel p-6 md:p-8 space-y-7">
                <div className="md-inn-header">
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="md-flag-frame md-flag-red flex-none">
                      <Flag src={inn.team?.flag} name={inn.team?.name} size="w-10 h-10" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="md-display text-3xl md:text-4xl leading-none md-text-strong truncate">
                        {inn.team?.name}
                      </h3>
                      <span className="md-mono text-[10px] tracking-[0.3em] uppercase md-text-cyan">
                        {inn.inningNum === 1
                          ? '1st Innings'
                          : inn.inningNum === 2
                            ? '2nd Innings'
                            : `Innings ${inn.inningNum || activeInnIdx + 1}`}
                      </span>
                    </div>
                  </div>
                  <div className="text-right flex-none">
                    <span className="md-score md-score-red">{inn.score}</span>
                    {inn.overs && (
                      <span className="md-mono text-xs md-dim block mt-1">({inn.overs} ov)</span>
                    )}
                  </div>
                </div>

                {/* Batting */}
                <div className="space-y-3">
                  <SectionTitle icon={Flame} accent="red">Batting</SectionTitle>
                  <div className="md-table-wrap">
                    <table className="md-table">
                      <thead>
                        <tr>
                          <th>Batter</th>
                          <th className="text-right">R</th>
                          <th className="text-right">B</th>
                          <th className="text-right">4s</th>
                          <th className="text-right">6s</th>
                          <th className="text-right">SR</th>
                        </tr>
                      </thead>
                      <tbody className="md-mono">
                        {(inn.batting || [])
                          .filter((b) => !b.didNotBat)
                          .map((b, bIdx) => (
                            <tr key={bIdx}>
                              <td className="font-sans">
                                {b.player?.key ? (
                                  <Link
                                    to={`/player/${encodeURIComponent(b.player.key)}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="md-player-link block"
                                  >
                                    {b.player?.name}
                                  </Link>
                                ) : (
                                  <span className="font-bold block md-text-strong">{b.player?.name}</span>
                                )}
                                {b.dismissalText && (
                                  <span className="text-[11px] md-dim italic block">{b.dismissalText}</span>
                                )}
                              </td>
                              <td className="text-right font-bold md-text-strong text-sm">{b.runs}</td>
                              <td className="text-right md-dim">{b.balls}</td>
                              <td className="text-right md-text-cyan">{b.fours}</td>
                              <td className="text-right md-text-gold">{b.sixes}</td>
                              <td className="text-right md-dim">
                                {parseInt(b.balls, 10) > 0
                                  ? ((parseInt(b.runs, 10) / parseInt(b.balls, 10)) * 100).toFixed(2)
                                  : (b.sr || '0.00')}
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {inn.batting?.some((b) => b.didNotBat) && (
                  <div className="text-xs md-dim flex flex-wrap items-center gap-1.5">
                    <span className="md-label-inline">Did not bat:</span>
                    {inn.batting
                      .filter((b) => b.didNotBat)
                      .map((b, bIdx, arr) => (
                        <React.Fragment key={b.player?.key || bIdx}>
                          {b.player?.key ? (
                            <Link
                              to={`/player/${encodeURIComponent(b.player.key)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="md-player-link font-semibold"
                            >
                              {b.player?.name}
                            </Link>
                          ) : (
                            <span>{b.player?.name}</span>
                          )}
                          {bIdx < arr.length - 1 && <span>,</span>}
                        </React.Fragment>
                      ))}
                  </div>
                )}

                {/* Bowling */}
                {(inn.bowling || []).length > 0 && (
                  <div className="space-y-3">
                    <SectionTitle icon={Zap} accent="cyan">Bowling</SectionTitle>
                    <div className="md-table-wrap">
                      <table className="md-table md-table-cyan">
                        <thead>
                          <tr>
                            <th>Bowler</th>
                            <th className="text-right">O</th>
                            <th className="text-right">M</th>
                            <th className="text-right">R</th>
                            <th className="text-right">W</th>
                            <th className="text-right">ER</th>
                          </tr>
                        </thead>
                        <tbody className="md-mono">
                          {inn.bowling.map((rawBw, bwIdx) => {
                            const bw = normalizeBowler(rawBw);
                            return (
                              <tr key={bwIdx}>
                                <td className="font-sans">
                                  {bw.player?.key ? (
                                    <Link
                                      to={`/player/${encodeURIComponent(bw.player.key)}`}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="md-player-link block font-medium"
                                    >
                                      {bw.player?.name}
                                    </Link>
                                  ) : (
                                    <span className="font-bold block md-text-strong">{bw.player?.name}</span>
                                  )}
                                </td>
                                <td className="text-right font-bold md-text-strong">{bw.overs}</td>
                                <td className="text-right md-dim">{bw.maidens}</td>
                                <td className="text-right">{bw.runs}</td>
                                <td className="text-right font-bold md-text-cyan text-sm">{bw.wickets}</td>
                                <td className="text-right md-dim">{bw.econ || '0.00'}</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Partnerships */}
                {inn.partnerships && inn.partnerships.length > 0 && (
                  <div className="space-y-3">
                    <SectionTitle icon={Users} accent="gold">PARTNERSHIPS</SectionTitle>
                    <div className="md-card p-2 sm:p-3">
                      {(() => {
                        const maxRuns = Math.max(
                          ...inn.partnerships.map((p) => Number(p.totalRuns) || 0),
                          1
                        );
                        return inn.partnerships.map((p, pIdx) => {
                          const runs = Number(p.totalRuns) || 0;
                          const balls = Number(p.totalBalls) || 0;
                          const widthPct = Math.max(2, Math.round((runs / maxRuns) * 88));

                          return (
                            <div key={pIdx} className="md-pship">
                              <div className="flex items-center justify-between text-xs sm:text-sm gap-3">
                                <div className="flex items-center gap-3 min-w-0">
                                  <span className="md-pship-num">{pIdx + 1}</span>
                                  <div className="flex items-center gap-1.5 font-semibold min-w-0 truncate">
                                    {p.batter1Key ? (
                                      <Link
                                        to={`/player/${encodeURIComponent(p.batter1Key)}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="md-player-link"
                                      >
                                        {p.batter1}
                                      </Link>
                                    ) : (
                                      <span className="md-text-strong">{p.batter1}</span>
                                    )}
                                    <span className="md-dim text-xs mx-0.5">&amp;</span>
                                    {p.batter2Key ? (
                                      <Link
                                        to={`/player/${encodeURIComponent(p.batter2Key)}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="md-player-link"
                                      >
                                        {p.batter2}
                                      </Link>
                                    ) : (
                                      <span className="md-text-strong">{p.batter2}</span>
                                    )}
                                  </div>
                                </div>
                                <div className="flex items-baseline flex-none">
                                  <span className="md-display text-2xl leading-none md-text-strong">{runs}</span>
                                  <span className="md-mono text-xs md-dim ml-1">({balls}b)</span>
                                </div>
                              </div>
                              <div className="pl-9 pr-2 pt-2">
                                <div className="md-pship-track">
                                  <div className="md-pship-bar" style={{ width: `${widthPct}%` }} />
                                </div>
                              </div>
                            </div>
                          );
                        });
                      })()}
                    </div>
                  </div>
                )}

                {/* Fall of wickets */}
                {inn.fallOfWickets?.length > 0 && (
                  <div className="space-y-3">
                    <SectionTitle icon={ShieldAlert} accent="red">Fall of Wickets</SectionTitle>
                    <div className="flex flex-wrap gap-2 text-xs md-mono">
                      {inn.fallOfWickets.map((w, wIdx) => (
                        <span key={wIdx} className="md-fow">
                          <b className="md-text-red">{w.score}</b>
                          <span className="md-dim"> ({w.player?.name || 'Batter'}, {w.overs} ov)</span>
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            );
          })()}
        </div>
      )}

      {/* ================= TAB 4: INFO ================= */}
      {activeTab === 'info' && (
        <div key="info" className="space-y-7 md-rise">
          <section className="md-panel p-6 md:p-7 space-y-5">
            <SectionTitle icon={Info} accent="cyan">Match Information</SectionTitle>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <InfoTile label="Series">{detail.seriesName || 'Series'}</InfoTile>
              <InfoTile label="Format">{detail.format}</InfoTile>
              {detail.venue && (
                <InfoTile label="Venue" icon={MapPin}>{detail.venue}</InfoTile>
              )}
              {extra?.dateFormatted && (
                <InfoTile label="Match Time / Date" icon={Calendar}>{extra.dateFormatted}</InfoTile>
              )}
              {extra?.broadcast && (
                <InfoTile label="Live Broadcast / Streaming" icon={Tv} wide>{extra.broadcast}</InfoTile>
              )}
            </div>
          </section>

          {(extra?.pitchReport || extra?.weather) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
              {extra.pitchReport && (
                <section className="md-panel p-6 space-y-4">
                  <SectionTitle icon={Award} accent="gold">Pitch Analysis</SectionTitle>
                  {extra.pitchReport.report && (
                    <p className="text-sm md-text-soft leading-relaxed">{extra.pitchReport.report}</p>
                  )}
                  <div className="grid grid-cols-3 gap-2">
                    {extra.pitchReport.battingScore && (
                      <StatTile label="Batting" tone="red">{extra.pitchReport.battingScore}</StatTile>
                    )}
                    {extra.pitchReport.paceScore && (
                      <StatTile label="Pace" tone="cyan">{extra.pitchReport.paceScore}</StatTile>
                    )}
                    {extra.pitchReport.spinScore && (
                      <StatTile label="Spin" tone="gold">{extra.pitchReport.spinScore}</StatTile>
                    )}
                  </div>
                </section>
              )}

              {extra.weather && (
                <section className="md-panel p-6 space-y-4">
                  <SectionTitle icon={CloudSun} accent="gold">Weather Forecast</SectionTitle>
                  <div className="flex items-end justify-between">
                    <span className="md-display text-6xl leading-none md-text-strong md-glow-gold">
                      {extra.weather.temp || '–'}
                    </span>
                    <span className="md-display text-xl tracking-[0.1em] md-text-soft">{extra.weather.condition}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <StatTile label="Humidity" tone="cyan">{extra.weather.humidity || '–'}</StatTile>
                    <StatTile label="Rain Prob" tone="cyan">{extra.weather.rainProb || '–'}</StatTile>
                    <StatTile label="Wind" tone="cyan">{extra.weather.wind || '–'}</StatTile>
                  </div>
                </section>
              )}
            </div>
          )}

          {extra?.teamComparison && (
            <section className="md-panel p-6 md:p-7 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <SectionTitle icon={Trophy} accent="red">Head-to-Head Comparison</SectionTitle>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setCompMode('overall')}
                    className={`md-chip ${compMode === 'overall' ? 'md-chip-active' : ''}`}
                  >
                    <span>Overall</span>
                  </button>
                  <button
                    onClick={() => setCompMode('onVenue')}
                    className={`md-chip ${compMode === 'onVenue' ? 'md-chip-active' : ''}`}
                  >
                    <span>At Venue</span>
                  </button>
                </div>
              </div>

              {t1Comp && t2Comp && (
                <div className="md-h2h">
                  <div className="md-h2h-side md-h2h-red">
                    <Flag src={t1Comp.team?.flag} name={t1Comp.team?.name} size="w-12 h-12 mx-auto" />
                    <span className="md-display text-2xl block truncate md-text-strong mt-2">
                      {t1Comp.team?.shortName || t1Comp.team?.name}
                    </span>
                    <span className="md-display text-5xl leading-none block md-text-red md-glow-red">
                      {t1Comp.winPercent}%
                    </span>
                    <span className="md-mono text-[10px] md-dim block mt-1">
                      Win rate ({t1Comp.matchesPlayed} matches)
                    </span>
                  </div>

                  <div className="md-h2h-mid">
                    <div>
                      <span className="md-label">Avg Score</span>
                      <span className="md-mono font-bold md-text-strong">
                        {t1Comp.avgScore} vs {t2Comp.avgScore}
                      </span>
                    </div>
                    <div className="md-divider" />
                    <div>
                      <span className="md-label">Highest Total</span>
                      <span className="md-mono font-bold md-text-strong">
                        {t1Comp.highestScore} vs {t2Comp.highestScore}
                      </span>
                    </div>
                  </div>

                  <div className="md-h2h-side md-h2h-cyan">
                    <Flag src={t2Comp.team?.flag} name={t2Comp.team?.name} size="w-12 h-12 mx-auto" />
                    <span className="md-display text-2xl block truncate md-text-strong mt-2">
                      {t2Comp.team?.shortName || t2Comp.team?.name}
                    </span>
                    <span className="md-display text-5xl leading-none block md-text-cyan md-glow-cyan">
                      {t2Comp.winPercent}%
                    </span>
                    <span className="md-mono text-[10px] md-dim block mt-1">
                      Win rate ({t2Comp.matchesPlayed} matches)
                    </span>
                  </div>
                </div>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
}

/* ================================================================== */
/* PRESENTATIONAL HELPERS (styling only — no data logic)               */
/* ================================================================== */

function SectionTitle({ icon: Icon, accent = 'red', children }) {
  return (
    <div className="md-section-title">
      <span className={`md-section-bar md-bg-${accent}`} />
      {Icon && <Icon className={`w-4 h-4 md-text-${accent}`} />}
      <h3 className="md-display text-xl leading-none tracking-[0.12em] md-text-strong">{children}</h3>
    </div>
  );
}

function EmptyState({ children }) {
  return (
    <div className="py-14 text-center space-y-2">
      <div className="md-display text-2xl tracking-[0.3em] md-dim">— NO DATA —</div>
      <div className="text-xs md-dim">{children}</div>
    </div>
  );
}

function InfoTile({ label, icon: Icon, wide, children }) {
  return (
    <div className={`md-card p-4 ${wide ? 'sm:col-span-2' : ''}`}>
      <span className="md-label">{label}</span>
      <span className="font-bold text-sm md-text-strong flex items-center gap-1.5 mt-1">
        {Icon && <Icon className="w-3.5 h-3.5 md-text-cyan flex-none" />}
        <span>{children}</span>
      </span>
    </div>
  );
}

function StatTile({ label, tone = 'cyan', children }) {
  return (
    <div className={`md-stat-tile md-stat-tile-${tone}`}>
      <span className="md-label">{label}</span>
      <span className="md-display text-2xl leading-none md-text-strong">{children}</span>
    </div>
  );
}

/* ================================================================== */
/* SCOPED THEME — cinematic hero / anime HUD look.                     */
/* Everything is namespaced under .md-root so it never leaks.          */
/* ================================================================== */
const MD_STYLES = `
@import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Rajdhani:wght@500;600;700&family=JetBrains+Mono:wght@400;600;800&display=swap');

.md-root {
  --md-cut: 12px;
  position: relative;
  isolation: isolate;
  font-family: system-ui, -apple-system, sans-serif;
  font-weight: 500;
  color: var(--md-soft);
  background: var(--md-bg);
  border-radius: 16px;
  padding: clamp(12px, 2.5vw, 24px);
}

/* ---------- Type ---------- */
.md-display { font-family: 'Bebas Neue', system-ui, sans-serif; font-weight: 400; letter-spacing: 0.03em; }
.md-mono { font-family: 'JetBrains Mono', ui-monospace, monospace; }
.md-strong, .md-text-strong { color: var(--md-strong); }
.md-text-soft { color: var(--md-soft); }
.md-dim { color: var(--md-dim); }
.md-text-red { color: var(--md-red); }
.md-text-cyan { color: var(--md-cyan); }
.md-text-gold { color: var(--md-gold); }
.md-text-amber { color: var(--md-amber); }
.md-text-mute { color: var(--md-soft); }
.md-fill-gold { fill: var(--md-gold); }
.md-bg-red { background: var(--md-red); }
.md-bg-cyan { background: var(--md-cyan); }
.md-bg-gold { background: var(--md-gold); }
.md-glow-red { }
.md-glow-cyan { }
.md-glow-gold { }
.md-root a { color: inherit; }

.md-label, .md-label-inline {
  font-family: 'JetBrains Mono', monospace;
  font-size: 10px; font-weight: 600; letter-spacing: 0.16em;
  text-transform: uppercase; color: var(--md-dim);
}
.md-label { display: block; }
.md-label-inline { display: inline; }

/* ---------- Buttons ---------- */
.md-btn {
  position: relative; cursor: pointer;
  padding: 8px 16px;
  font-family: system-ui, sans-serif; font-weight: 700; font-size: 12px;
  letter-spacing: 0.06em; text-transform: uppercase;
  border-radius: 10px;
  transition: transform .15s ease, background .15s ease, color .15s ease, border-color .15s ease;
}
.md-btn:hover { transform: translateY(-1px); }
.md-btn-ghost { color: var(--md-soft); background: var(--md-panel); border: 1px solid var(--md-line); }
.md-btn-ghost:hover { color: var(--md-strong); background: var(--md-panel-2); border-color: var(--md-line-2); }
.md-btn-red { color: #fff; background: var(--md-red); border: 1px solid var(--md-red); }

/* ---------- Dots & chips ---------- */
.md-dot { width: 7px; height: 7px; border-radius: 999px; display: inline-block; flex: none; }
.md-dot-red { background: var(--md-red); animation: md-pulse 1.4s ease-in-out infinite; }
.md-dot-cyan { background: var(--md-cyan); }

.md-tag {
  display: inline-flex; align-items: center; gap: 4px;
  padding: 3px 9px; border-radius: 6px;
  font-family: 'JetBrains Mono', monospace; font-size: 10px; font-weight: 700;
  letter-spacing: 0.08em; text-transform: uppercase;
}
.md-tag-gold { color: #78350f; background: #fef3c7; border: 1px solid #fde68a; }
.md-tag-cyan { color: #075985; background: #e0f2fe; border: 1px solid #bae6fd; }
.md-tag-mute { color: var(--md-soft); background: var(--md-panel-2); border: 1px solid var(--md-line); }

.md-chip {
  cursor: pointer; padding: 5px 12px; border-radius: 8px;
  font-family: system-ui, sans-serif; font-weight: 700; font-size: 12px;
  letter-spacing: 0.05em; text-transform: uppercase;
  color: var(--md-dim); background: var(--md-panel-2);
  border: 1px solid var(--md-line);
  transition: all .15s ease;
}
.md-chip > span { display: inline-block; }
.md-chip:hover { color: var(--md-strong); border-color: var(--md-line-2); }
.md-chip-active {
  color: #fff; border-color: transparent;
  background: var(--md-strong);
}
html.dark .md-chip-active { color: #09090b; }

.md-stat-pill {
  display: inline-flex; align-items: center; gap: 8px;
  padding: 4px 12px;
  font-family: 'JetBrains Mono', monospace; font-size: 11px;
  background: var(--md-panel-2); border: 1px solid var(--md-line);
  border-radius: 999px;
}

/* ---------- Panels & cards ---------- */
.md-panel {
  position: relative;
  background: var(--md-panel);
  border: 1px solid var(--md-line);
  border-radius: 16px;
  box-shadow: 0 4px 20px -6px rgba(0, 0, 0, 0.08);
}

.md-card {
  position: relative;
  background: var(--md-panel);
  border: 1px solid var(--md-line);
  border-radius: 12px;
}
.md-card-hover { transition: transform .2s ease, border-color .2s ease, box-shadow .2s ease; }
.md-card-hover:hover { transform: translateY(-2px); border-color: var(--md-line-2); box-shadow: 0 10px 24px -10px rgba(0,0,0,0.12); }
.md-card-red { border-color: rgba(220,38,38,0.3); background: rgba(220,38,38,0.04); }

.md-divider { height: 1px; background: var(--md-line); }

.md-section-title { display: flex; align-items: center; gap: 10px; }
.md-section-bar { width: 4px; height: 20px; border-radius: 2px; display: inline-block; }

/* ---------- Hero ---------- */
.md-hero {
  position: relative; overflow: hidden;
  border: 1px solid var(--md-line);
  border-radius: 16px;
  background: var(--md-panel);
  box-shadow: 0 4px 20px -6px rgba(0,0,0,0.08);
}
.md-hero-bg { display: none; }

.md-flag-frame {
  padding: 3px; position: relative; border-radius: 999px;
  border: 1px solid var(--md-line);
  background: var(--md-panel-2);
}

.md-score {
  font-family: 'Bebas Neue', sans-serif;
  font-size: clamp(40px, 5.5vw, 64px); line-height: .9; letter-spacing: 0.02em;
  color: var(--md-strong);
}

.md-live-chip {
  display: inline-flex; align-items: center; gap: 8px;
  padding: 5px 14px; border-radius: 999px;
  font-family: 'JetBrains Mono', monospace; font-size: 11px; font-weight: 700; letter-spacing: 0.1em;
  color: var(--md-red); background: rgba(220,38,38,0.08); border: 1px solid rgba(220,38,38,0.25);
  text-transform: uppercase;
}
.md-live-chip-action {
  background: var(--md-red) !important; color: #fff !important; border-color: var(--md-red) !important;
}
.md-live-chip-action svg { color: #fff !important; }
.md-live-chip svg { color: var(--md-red); }

.md-vs {
  position: relative;
  font-family: 'Bebas Neue', sans-serif; font-size: clamp(44px, 6vw, 72px); line-height: .9;
  color: var(--md-dim);
}

.md-center-ball-wrap {
  display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 70px;
}
.md-center-ball {
  font-family: 'Bebas Neue', sans-serif;
  font-size: clamp(52px, 7vw, 80px); line-height: 0.9; letter-spacing: 0.04em;
  color: var(--md-strong);
  animation: md-pop 0.35s cubic-bezier(0.2, 1.6, 0.4, 1) both;
}
.md-center-ball-run { color: var(--md-strong); }
.md-center-ball-boundary { color: var(--md-cyan); }
.md-center-ball-six { color: var(--md-gold); }
.md-center-ball-wicket { color: var(--md-red); }
.md-center-ball-air { font-size: clamp(24px, 3.5vw, 38px) !important; color: var(--md-red); letter-spacing: 0.1em; }
.md-center-ball-over { font-size: clamp(30px, 4.5vw, 48px) !important; color: var(--md-gold); }
.md-center-ball-extra { font-size: clamp(40px, 5.5vw, 56px) !important; color: var(--md-amber); }
.md-center-ball-caption {
  font-family: 'JetBrains Mono', monospace; font-size: 11px; font-weight: 700;
  letter-spacing: 0.2em; text-transform: uppercase; color: var(--md-dim); margin-top: 4px;
}

.md-equation {
  display: inline-flex; align-items: center; gap: 6px;
  font-weight: 700; font-size: 13px; letter-spacing: 0.02em;
  color: var(--md-amber);
}
.md-equation svg { fill: var(--md-amber); }

/* ---------- Ticker ---------- */
.md-ticker {
  position: relative; z-index: 10;
  display: flex; flex-wrap: wrap; align-items: center; gap: 14px;
  padding: 12px 20px;
  border-top: 1px solid var(--md-line);
  background: var(--md-panel-2);
}
@media (min-width: 768px) { .md-ticker { flex-wrap: nowrap; } }
.md-ticker::before { content: ''; position: absolute; left: 0; top: 0; bottom: 0; width: 3px; background: var(--md-dim); }
.md-ticker-wicket::before, .md-ticker-over::before, .md-ticker-air::before, .md-ticker-run::before, .md-ticker-ball::before {
  background: var(--md-red);
}
.md-ticker-boundary::before { background: var(--md-cyan); }
.md-ticker-six::before { background: var(--md-gold); }
.md-ticker-score {
  font-family: 'Bebas Neue', sans-serif; font-size: 26px; line-height: 1; color: var(--md-strong);
  padding-left: 14px; border-left: 1px solid var(--md-line-2);
}

.md-burst {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 5px 12px; border-radius: 8px;
  font-family: 'Bebas Neue', sans-serif; font-size: 18px; letter-spacing: 0.06em; line-height: 1;
}
.md-burst-red { color: #fff; background: var(--md-red); }
.md-burst-cyan { color: #fff; background: var(--md-cyan); }
.md-burst-gold { color: #fff; background: var(--md-gold); }
.md-burst-mute { color: var(--md-strong); background: var(--md-panel); border: 1px solid var(--md-line); font-size: 15px; }

/* ---------- Tabs ---------- */
.md-noscroll { scrollbar-width: none; }
.md-noscroll::-webkit-scrollbar { display: none; }
.md-tab {
  position: relative; flex: none; cursor: pointer;
  padding: 9px 16px; border-radius: 10px;
  color: var(--md-dim);
  background: var(--md-panel-2);
  border: 1px solid var(--md-line);
  transition: color .15s ease, background .15s ease, border-color .15s ease;
}
.md-tab-inner {
  display: inline-flex; align-items: center; gap: 8px;
  font-family: system-ui, sans-serif; font-weight: 700; font-size: 12px;
  letter-spacing: 0.06em; text-transform: uppercase; white-space: nowrap;
}
.md-tab:hover { color: var(--md-strong); border-color: var(--md-line-2); }
.md-tab-active {
  color: #fff; border-color: var(--md-strong);
  background: var(--md-strong);
}
html.dark .md-tab-active { color: #09090b; }

/* ---------- Balls ---------- */
.md-root .ball {
  display: inline-flex; align-items: center; justify-content: center;
  min-width: 26px; height: 26px; padding: 0 5px;
  font-family: 'JetBrains Mono', monospace; font-size: 11px; font-weight: 800;
  border-radius: 999px;
  color: var(--md-soft);
  background: var(--md-panel-2);
  border: 1px solid var(--md-line-2);
  transition: transform .15s ease;
}
.md-root .ball:hover { transform: scale(1.12); }
.md-root .ball.b4 { color: #fff; background: var(--md-cyan); border-color: transparent; }
.md-root .ball.b6 { color: #fff; background: var(--md-gold); border-color: transparent; }
.md-root .ball.bw { color: #fff; background: var(--md-red); border-color: transparent; }
.md-root .ball.bwd { color: #9a3412; background: #ffedd5; border-color: #fdba74; }
.md-root .ball.bcd { color: #9d174d; background: #fce7f3; border-color: #f9a8d4; }

/* ---------- Player cards ---------- */
.md-hero-card {
  position: relative; overflow: hidden;
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  padding: 14px 16px; border-radius: 12px;
  background: var(--md-panel-2);
  border: 1px solid var(--md-line);
  transition: border-color .2s ease, transform .2s ease;
}
.md-hero-card:hover { transform: translateY(-2px); border-color: var(--md-line-2); }
.md-hero-card-strike { border-color: rgba(217,119,6,0.45); background: rgba(245,158,11,0.06); }
.md-hero-card-bowler { border-color: rgba(2,132,199,0.4); background: rgba(2,132,199,0.06); }

.md-avatar { display: inline-block; flex: none; transition: transform .2s ease; }
.md-avatar:hover { transform: scale(1.06); }

.md-player-link {
  font-weight: 700; color: var(--md-strong);
  transition: color .15s ease;
}
.md-player-link:hover { color: var(--md-cyan); text-decoration: underline; }
.md-player-link-red:hover { color: var(--md-red); }

/* ---------- Commentary feed ---------- */
.md-scroll { scrollbar-width: thin; scrollbar-color: var(--md-line-2) transparent; }
.md-scroll::-webkit-scrollbar { width: 6px; }
.md-scroll::-webkit-scrollbar-thumb { background: var(--md-line-2); border-radius: 6px; }

.md-feed {
  position: relative; padding: 14px;
  background: var(--md-panel-2);
  border: 1px solid var(--md-line);
  border-radius: 10px;
  transition: border-color .15s ease;
}
.md-feed-ball:hover { border-color: var(--md-line-2); }
.md-feed-cyan { border-color: rgba(2,132,199,0.3); background: rgba(2,132,199,0.05); }
.md-feed-wicket { border-color: rgba(220,38,38,0.45); background: rgba(220,38,38,0.06); }
.md-feed-gold { border-color: rgba(217,119,6,0.4); background: rgba(245,158,11,0.06); }
.md-feed-rose { border-color: rgba(219,39,119,0.35); background: rgba(219,39,119,0.05); }
.md-feed-mute { background: var(--md-panel-2); }
.md-feed-milestone { border-color: rgba(217,119,6,0.45); background: rgba(245,158,11,0.08); }
.md-feed-root a, .md-feed a { color: var(--md-cyan); }
.md-feed b, .md-feed strong { color: var(--md-strong); }

.md-wicket-stamp {
  display: inline-block; padding: 3px 10px; border-radius: 6px;
  font-family: 'Bebas Neue', sans-serif; font-size: 18px; letter-spacing: 0.1em; line-height: 1;
  color: #fff; background: var(--md-red);
}
.md-wicket-img {
  width: 44px; height: 44px; object-fit: cover; border-radius: 999px;
  border: 2px solid var(--md-red);
}

.md-icon-box { flex: none; padding: 8px; border-radius: 8px; background: var(--md-panel); border: 1px solid var(--md-line); }
.md-icon-gold { color: var(--md-gold); }
.md-icon-cyan { color: var(--md-cyan); }
.md-icon-rose { color: var(--md-rose); }
.md-icon-mute { color: var(--md-soft); }

/* ---------- Timeline ---------- */
.md-timeline { position: relative; padding-left: 36px; display: flex; flex-direction: column; gap: 16px; }
.md-timeline::before {
  content: ''; position: absolute; left: 13px; top: 6px; bottom: 6px; width: 2px;
  background: var(--md-line-2);
}
.md-node {
  position: absolute; left: -36px; top: 10px;
  width: 28px; height: 28px; border-radius: 999px;
  display: flex; align-items: center; justify-content: center;
  color: #fff; background: var(--md-dim);
}
.md-node-red { background: var(--md-red); }
.md-node-gold { background: var(--md-gold); color: #fff; }
.md-node-cyan { background: var(--md-cyan); color: #fff; }
.md-node-amber { background: var(--md-amber); color: #fff; }
.md-feed-tl { transition: transform .2s ease, border-color .2s ease; }
.md-feed-tl:hover { transform: translateX(3px); }
.md-feed-tl-red { border-color: rgba(220,38,38,0.35); }
.md-feed-tl-gold { border-color: rgba(217,119,6,0.35); }
.md-feed-tl-cyan { border-color: rgba(2,132,199,0.35); }
.md-feed-tl-amber { border-color: rgba(234,88,12,0.35); }

/* ---------- Scorecard ---------- */
.md-inn-btn {
  display: inline-flex; align-items: center; gap: 10px; cursor: pointer;
  padding: 9px 16px; border-radius: 10px;
  color: var(--md-soft);
  background: var(--md-panel-2); border: 1px solid var(--md-line);
  transition: all .15s ease;
}
.md-inn-btn:hover { color: var(--md-strong); border-color: var(--md-line-2); }
.md-inn-btn-active {
  color: #fff; border-color: var(--md-strong);
  background: var(--md-strong);
}
html.dark .md-inn-btn-active { color: #09090b; }
.md-inn-score {
  font-family: 'JetBrains Mono', monospace; font-size: 11px; font-weight: 800;
  padding: 2px 8px; background: rgba(128,128,128,0.18); border-radius: 4px;
}
.md-inn-header {
  display: flex; align-items: center; justify-content: space-between; gap: 16px;
  padding-bottom: 16px; border-bottom: 1px solid var(--md-line);
}

.md-table-wrap { overflow-x: auto; border: 1px solid var(--md-line); border-radius: 10px; }
.md-table { width: 100%; text-align: left; font-size: 12px; border-collapse: collapse; }
.md-table thead th {
  padding: 10px 14px;
  font-family: system-ui, sans-serif; font-weight: 700; font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase;
  color: var(--md-dim);
  border-bottom: 1px solid var(--md-line);
}
.md-table thead tr { background: var(--md-panel-2); }
.md-table tbody td { padding: 11px 14px; border-bottom: 1px solid var(--md-line); color: var(--md-soft); }
.md-table tbody tr:last-child td { border-bottom: 0; }
.md-table tbody tr:hover { background: var(--md-panel-2); }

.md-pship { padding: 12px 10px; border-bottom: 1px solid var(--md-line); }
.md-pship:last-child { border-bottom: 0; }
.md-pship-num {
  width: 24px; height: 24px; flex: none;
  display: inline-flex; align-items: center; justify-content: center;
  font-family: 'JetBrains Mono', monospace; font-size: 11px; font-weight: 800;
  color: var(--md-strong); border-radius: 999px;
  background: var(--md-panel-2); border: 1px solid var(--md-line);
}
.md-pship-track { height: 5px; background: var(--md-panel-2); border-radius: 999px; overflow: hidden; }
.md-pship-bar {
  height: 100%; border-radius: 999px;
  background: var(--md-cyan);
  transition: width .5s ease;
}

.md-fow {
  padding: 6px 12px; border-radius: 8px;
  background: rgba(220,38,38,0.06); border: 1px solid rgba(220,38,38,0.2);
}

/* ---------- Info ---------- */
.md-stat-tile {
  display: flex; flex-direction: column; align-items: center; gap: 6px; text-align: center;
  padding: 14px 8px; border: 1px solid var(--md-line); border-radius: 10px;
  background: var(--md-panel-2);
  border-bottom-width: 2px;
}
.md-stat-tile-red { border-bottom-color: var(--md-red); }
.md-stat-tile-cyan { border-bottom-color: var(--md-cyan); }
.md-stat-tile-gold { border-bottom-color: var(--md-gold); }

.md-h2h { display: grid; grid-template-columns: 1fr auto 1fr; gap: 12px; align-items: center; text-align: center; }
.md-h2h-side { padding: 16px 10px; border-radius: 10px; background: var(--md-panel-2); border: 1px solid var(--md-line); }
.md-h2h-mid {
  display: flex; flex-direction: column; gap: 12px; padding: 14px 18px; font-size: 12px;
  border-left: 1px solid var(--md-line); border-right: 1px solid var(--md-line);
}

/* ---------- Loading / error ---------- */
.md-skel {
  position: relative; overflow: hidden;
  background: var(--md-panel-2); border: 1px solid var(--md-line); border-radius: 12px;
}
.md-skel::after {
  content: ''; position: absolute; inset: 0;
  background: linear-gradient(100deg, transparent 30%, rgba(128,128,128,0.08) 50%, transparent 70%);
  animation: md-sweep 1.6s ease-in-out infinite;
}
.md-loader { display: flex; align-items: center; justify-content: center; gap: 14px; color: var(--md-dim); }
.md-loader-ring {
  width: 22px; height: 22px; border-radius: 999px;
  border: 2px solid var(--md-line); border-top-color: var(--md-strong); border-right-color: var(--md-cyan);
  animation: md-spin 0.9s linear infinite;
}

/* ---------- Motion ---------- */
.md-rise { animation: md-rise .35s cubic-bezier(.2,.8,.2,1) both; }
.md-flicker { animation: md-flicker 1.6s infinite; }
@keyframes md-rise { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
@keyframes md-pulse { 0%,100% { opacity: 1; transform: scale(1); } 50% { opacity: .4; transform: scale(.7); } }
@keyframes md-flicker { 0%,100% { opacity: 1; } 45% { opacity: 1; } 50% { opacity: .2; } 55% { opacity: 1; } }
@keyframes md-sweep { 0% { transform: translateX(-100%); } 60%,100% { transform: translateX(100%); } }
@keyframes md-spin { to { transform: rotate(360deg); } }
@keyframes md-pop { from { opacity: 0; transform: scale(.85); } to { opacity: 1; transform: none; } }
@media (prefers-reduced-motion: reduce) {
  .md-root *, .md-root *::before, .md-root *::after { animation: none !important; transition: none !important; }
}
`;