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

  const loadDetail = async (silent = false) => {
    if (!matchKey) return;
    if (!silent) setLoading(true);
    try {
      let data = null;

      // 1. Direct deployed backend
      try {
        const prodRes = await fetch(
          `https://cricdate-bnd.onrender.com/api/fixtures/detail?key=${encodeURIComponent(matchKey)}`,
          { signal: AbortSignal.timeout(8000) }
        );
        if (prodRes.ok) {
          const json = await prodRes.json();
          if (json && !json.error && json.team1) {
            data = json;
          }
        }
      } catch { }

      // 2. Relative /api proxy fallback
      if (!data) {
        try {
          const fallbackRes = await fetch(
            `/api/fixtures/detail?key=${encodeURIComponent(matchKey)}`,
            { signal: AbortSignal.timeout(8000) }
          );
          if (fallbackRes.ok) {
            const json = await fallbackRes.json();
            if (json && !json.error && json.team1) {
              data = json;
            }
          }
        } catch { }
      }

      const sanitized = sanitizeDetail(data);
      setDetail(sanitized);

      // Default to scorecard if match is completed and has no live active batters
      if (
        sanitized &&
        sanitized.status === 'completed' &&
        (!sanitized.activeBatters || sanitized.activeBatters.length === 0)
      ) {
        setActiveTab((prev) => (prev === 'live' ? 'scorecard' : prev));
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
        <button onClick={() => navigate('/')} className="md-btn md-btn-red">
          <span className="inline-flex items-center gap-2">
            <ArrowLeft className="w-4 h-4" /> Back to matches
          </span>
        </button>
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

        <div className="hidden md:flex items-center gap-2 md-mono text-[11px] md-dim tracking-[0.25em] uppercase">
          <span className="md-dot md-dot-red" />
          <span>Match Center // {detail.format}</span>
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
        <div className="relative z-10 px-5 md:px-8 py-8 md:py-12">
          <div className="grid grid-cols-1 md:grid-cols-11 items-center gap-8">
            {/* Team 1 */}
            <div className="md:col-span-4 flex items-center gap-5">
              <div className="md-flag-frame md-flag-red flex-none">
                <Flag src={detail.team1?.flag} name={detail.team1?.name} size="w-16 h-16 md:w-20 md:h-20" />
              </div>
              <div className="min-w-0">
                <div className="md-mono text-[10px] tracking-[0.35em] md-text-red uppercase mb-1">Side A</div>
                <h2 className="md-display text-3xl md:text-4xl leading-none truncate md-text-strong">
                  {detail.team1?.name}
                </h2>
                <div className="flex items-baseline gap-2 mt-2">
                  <span className="md-score md-score-red">
                    {detail.team1?.score?.split('(')[0]?.trim() || '–'}
                  </span>
                  {detail.team1?.score?.includes('(') && (
                    <span className="md-mono text-xs md-dim">
                      ({detail.team1?.score?.split('(')[1]}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Center pillar */}
            <div className="md:col-span-3 flex flex-col items-center text-center gap-2">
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
                  <div className="md-center-ball-caption">
                    {getBallCaption(liveBall)}
                  </div>
                </div>
              ) : (
                <div className="md-vs" aria-hidden="true">
                  <span>VS</span>
                </div>
              )}

              {detail.equation && (
                <div className="md-equation">
                  <Zap className="w-4 h-4 flex-none" />
                  <span className="leading-tight">{detail.equation}</span>
                </div>
              )}

              {(detail.crr || detail.rrr) && (
                <div className="flex items-center justify-center gap-2">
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
            <div className="md:col-span-4 flex items-center justify-between md:justify-end gap-5 text-right">
              <div className="order-2 md:order-1 min-w-0">
                <div className="md-mono text-[10px] tracking-[0.35em] md-text-cyan uppercase mb-1">Side B</div>
                <h2 className="md-display text-3xl md:text-4xl leading-none truncate md-text-strong">
                  {detail.team2?.name}
                </h2>
                <div className="flex items-baseline justify-end gap-2 mt-2">
                  <span className="md-score md-score-cyan">
                    {detail.team2?.score?.split('(')[0]?.trim() || '–'}
                  </span>
                  {detail.team2?.score?.includes('(') && (
                    <span className="md-mono text-xs md-dim">
                      ({detail.team2?.score?.split('(')[1]}
                    </span>
                  )}
                </div>
              </div>
              <div className="order-1 md:order-2 md-flag-frame md-flag-cyan flex-none">
                <Flag src={detail.team2?.flag} name={detail.team2?.name} size="w-16 h-16 md:w-20 md:h-20" />
              </div>
            </div>
          </div>
        </div>

        {/* Live event ticker */}
        {liveEvent && (
          <div className={`md-ticker md-ticker-${liveEvent.badgeType || 'dot'}`}>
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

            <div className="flex-1 min-w-0 text-sm">
              <div className="flex items-baseline gap-2 truncate">
                {liveEvent.over && (
                  <span className="md-mono font-bold md-text-gold flex-none">Ov {liveEvent.over}</span>
                )}
                <span className="font-bold md-text-strong truncate tracking-wide">{liveEvent.title}</span>
              </div>
              {liveEvent.description && (
                <p
                  className="md-dim truncate mt-0.5 text-xs"
                  dangerouslySetInnerHTML={{ __html: liveEvent.description }}
                />
              )}
            </div>

            {liveEvent.score && (
              <div className="flex-none md-ticker-score">{liveEvent.score}</div>
            )}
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
      {activeTab === 'live' && (
        <div key="live" className="space-y-7 md-rise">
          {detail.recentOvers && detail.recentOvers.length > 0 && (
            <section className="md-panel p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <SectionTitle icon={Activity} accent="cyan">Recent Overs Timeline</SectionTitle>
                {detail.crr && (
                  <span className="md-stat-pill">
                    <span className="md-dim">Current Run Rate</span>
                    <b className="md-text-cyan">{detail.crr}</b>
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {detail.recentOvers.map((ov, idx) => (
                  <div key={idx} className="md-card md-card-hover p-4 space-y-3">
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
            {/* Left column */}
            <div className="lg:col-span-7 space-y-7">
              {(detail.activeBatters?.length > 0 || detail.currentBowler) && (
                <section className="md-panel p-5 sm:p-6 space-y-5">
                  <SectionTitle icon={Flame} accent="red">Currently at Crease</SectionTitle>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {detail.activeBatters?.map((b) => (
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
                          {parseInt(b.balls, 10) > 0 && (
                            <div className="md-mono text-[10px] md-text-cyan mt-1">
                              SR {((parseInt(b.runs, 10) / parseInt(b.balls, 10)) * 100).toFixed(1)}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}

                    {detail.currentBowler && (
                      <div className="sm:col-span-2 md-hero-card md-hero-card-bowler">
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

              {detail.projectedScores && detail.projectedScores.rows?.length > 0 && (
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
              )}
            </div>

            {/* Right column: commentary */}
            <section className="lg:col-span-5 md-panel p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <SectionTitle icon={Radio} accent="red">Ball-by-Ball Commentary</SectionTitle>
                <div className="flex items-center gap-1.5">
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
          </div>
        </div>
      )}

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
  --md-bg: #06060b;
  --md-panel: #0d0e17;
  --md-panel-2: #12131f;
  --md-line: rgba(255,255,255,0.07);
  --md-line-2: rgba(255,255,255,0.14);
  --md-strong: #f5f6ff;
  --md-soft: #c4c6d8;
  --md-dim: #7d8099;
  --md-red: #ff2b4a;
  --md-red-deep: #a3001c;
  --md-cyan: #1fe0ff;
  --md-gold: #ffc23d;
  --md-amber: #ff8a1f;
  --md-rose: #ff5fa2;
  --md-cut: 14px;

  position: relative;
  isolation: isolate;
  font-family: 'Rajdhani', system-ui, sans-serif;
  font-weight: 500;
  color: var(--md-soft);
  background:
    radial-gradient(1200px 600px at 0% -10%, rgba(255,43,74,0.16), transparent 60%),
    radial-gradient(1000px 600px at 100% 0%, rgba(31,224,255,0.12), transparent 60%),
    radial-gradient(800px 500px at 50% 120%, rgba(255,194,61,0.08), transparent 60%),
    var(--md-bg);
  border-radius: 28px;
  padding: clamp(14px, 3vw, 32px);
  overflow: hidden;
}
.md-root::before {
  content: '';
  position: absolute; inset: 0; z-index: -1; pointer-events: none;
  background-image:
    linear-gradient(rgba(255,255,255,0.025) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255,255,255,0.025) 1px, transparent 1px);
  background-size: 44px 44px;
  mask-image: radial-gradient(ellipse at 50% 0%, #000 30%, transparent 75%);
}
.md-root::after {
  content: '';
  position: absolute; inset: 0; z-index: 50; pointer-events: none;
  background: repeating-linear-gradient(0deg, rgba(255,255,255,0.018) 0 1px, transparent 1px 3px);
  mix-blend-mode: overlay;
}

/* ---------- Type ---------- */
.md-display { font-family: 'Bebas Neue', 'Rajdhani', sans-serif; font-weight: 400; letter-spacing: 0.03em; }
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
.md-bg-red { background: var(--md-red); box-shadow: 0 0 14px var(--md-red); }
.md-bg-cyan { background: var(--md-cyan); box-shadow: 0 0 14px var(--md-cyan); }
.md-bg-gold { background: var(--md-gold); box-shadow: 0 0 14px var(--md-gold); }
.md-glow-red { text-shadow: 0 0 24px rgba(255,43,74,0.6); }
.md-glow-cyan { text-shadow: 0 0 24px rgba(31,224,255,0.6); }
.md-glow-gold { text-shadow: 0 0 24px rgba(255,194,61,0.5); }
.md-root a { color: inherit; }

.md-label, .md-label-inline {
  font-family: 'JetBrains Mono', monospace;
  font-size: 10px; font-weight: 600; letter-spacing: 0.25em;
  text-transform: uppercase; color: var(--md-dim);
}
.md-label { display: block; }
.md-label-inline { display: inline; }

/* ---------- Buttons ---------- */
.md-btn {
  position: relative; cursor: pointer;
  padding: 9px 18px;
  font-family: 'Rajdhani', sans-serif; font-weight: 700; font-size: 13px;
  letter-spacing: 0.14em; text-transform: uppercase;
  clip-path: polygon(10px 0, 100% 0, calc(100% - 10px) 100%, 0 100%);
  transition: transform .2s ease, background .2s ease, color .2s ease, box-shadow .2s ease;
}
.md-btn:hover { transform: translateY(-1px); }
.md-btn-ghost { color: var(--md-soft); background: rgba(255,255,255,0.05); }
.md-btn-ghost:hover { color: var(--md-strong); background: rgba(255,255,255,0.1); }
.md-btn-red { color: #fff; background: linear-gradient(100deg, var(--md-red), var(--md-red-deep)); box-shadow: 0 10px 30px -10px var(--md-red); }

/* ---------- Dots & chips ---------- */
.md-dot { width: 7px; height: 7px; border-radius: 999px; display: inline-block; flex: none; }
.md-dot-red { background: var(--md-red); box-shadow: 0 0 10px var(--md-red); animation: md-pulse 1.4s ease-in-out infinite; }
.md-dot-cyan { background: var(--md-cyan); box-shadow: 0 0 10px var(--md-cyan); }

.md-tag {
  display: inline-flex; align-items: center; gap: 4px;
  padding: 3px 10px;
  font-family: 'JetBrains Mono', monospace; font-size: 10px; font-weight: 800;
  letter-spacing: 0.18em; text-transform: uppercase;
  clip-path: polygon(6px 0, 100% 0, calc(100% - 6px) 100%, 0 100%);
}
.md-tag-gold { color: #1a1200; background: var(--md-gold); }
.md-tag-cyan { color: var(--md-cyan); background: rgba(31,224,255,0.12); }
.md-tag-mute { color: var(--md-soft); background: rgba(255,255,255,0.08); }

.md-chip {
  cursor: pointer; padding: 5px 12px;
  font-family: 'Rajdhani', sans-serif; font-weight: 700; font-size: 12px;
  letter-spacing: 0.1em; text-transform: uppercase;
  color: var(--md-dim); background: rgba(255,255,255,0.04);
  border: 1px solid var(--md-line);
  transform: skewX(-12deg);
  transition: all .2s ease;
}
.md-chip > span { display: inline-block; transform: skewX(12deg); }
.md-chip:hover { color: var(--md-strong); border-color: var(--md-line-2); }
.md-chip-active {
  color: #fff; border-color: transparent;
  background: linear-gradient(100deg, var(--md-red), var(--md-red-deep));
  box-shadow: 0 6px 20px -6px var(--md-red);
}

.md-stat-pill {
  display: inline-flex; align-items: center; gap: 8px;
  padding: 4px 12px;
  font-family: 'JetBrains Mono', monospace; font-size: 11px;
  background: rgba(255,255,255,0.04); border: 1px solid var(--md-line);
  border-radius: 999px;
}

/* ---------- Panels & cards ---------- */
.md-panel {
  position: relative;
  background:
    linear-gradient(180deg, rgba(18,19,31,0.92), rgba(10,11,18,0.92)) padding-box,
    linear-gradient(135deg, rgba(255,43,74,0.55), rgba(255,255,255,0.05) 30%, rgba(255,255,255,0.05) 70%, rgba(31,224,255,0.55)) border-box;
  border: 1px solid transparent;
  clip-path: polygon(var(--md-cut) 0, 100% 0, 100% calc(100% - var(--md-cut)), calc(100% - var(--md-cut)) 100%, 0 100%, 0 var(--md-cut));
  box-shadow: 0 30px 60px -30px rgba(0,0,0,0.8);
  backdrop-filter: blur(8px);
}
.md-panel::before, .md-panel::after {
  content: ''; position: absolute; width: 22px; height: 22px; pointer-events: none;
}
.md-panel::before { top: 8px; right: 8px; border-top: 2px solid var(--md-red); border-right: 2px solid var(--md-red); }
.md-panel::after { bottom: 8px; left: 8px; border-bottom: 2px solid var(--md-cyan); border-left: 2px solid var(--md-cyan); }

.md-card {
  position: relative;
  background: linear-gradient(180deg, rgba(255,255,255,0.035), rgba(255,255,255,0.01));
  border: 1px solid var(--md-line);
  border-radius: 6px;
}
.md-card-hover { transition: transform .25s ease, border-color .25s ease, box-shadow .25s ease; }
.md-card-hover:hover { transform: translateY(-3px); border-color: rgba(31,224,255,0.4); box-shadow: 0 14px 30px -18px var(--md-cyan); }
.md-card-red { border-color: rgba(255,43,74,0.3); background: linear-gradient(180deg, rgba(255,43,74,0.1), rgba(255,43,74,0.02)); }

.md-divider { height: 1px; background: linear-gradient(90deg, transparent, var(--md-line-2), transparent); }

.md-section-title { display: flex; align-items: center; gap: 10px; }
.md-section-bar { width: 4px; height: 20px; transform: skewX(-14deg); display: inline-block; }

/* ---------- Hero ---------- */
.md-hero {
  position: relative; overflow: hidden;
  border: 1px solid var(--md-line-2);
  clip-path: polygon(0 0, calc(100% - 28px) 0, 100% 28px, 100% 100%, 28px 100%, 0 calc(100% - 28px));
  background: linear-gradient(180deg, #0c0d16, #08080e);
}
.md-hero-bg { position: absolute; inset: 0; pointer-events: none; }
.md-hero-glow-l { position: absolute; inset: -20% 50% -20% -20%; background: radial-gradient(closest-side, rgba(255,43,74,0.45), transparent); filter: blur(10px); }
.md-hero-glow-r { position: absolute; inset: -20% -20% -20% 50%; background: radial-gradient(closest-side, rgba(31,224,255,0.35), transparent); filter: blur(10px); }
.md-speedlines {
  position: absolute; inset: -50%;
  background: repeating-conic-gradient(from 0deg at 50% 50%, rgba(255,255,255,0.05) 0deg 1.2deg, transparent 1.2deg 7deg);
  mask-image: radial-gradient(circle at 50% 50%, transparent 14%, #000 40%, transparent 72%);
  animation: md-spin 120s linear infinite;
}
.md-hero-slash {
  position: absolute; top: -20%; bottom: -20%; left: 50%; width: 3px;
  background: linear-gradient(180deg, transparent, var(--md-gold), transparent);
  transform: rotate(14deg); box-shadow: 0 0 30px 6px rgba(255,194,61,0.25); opacity: .4;
}
.md-hero-shine {
  position: absolute; inset: 0;
  background: linear-gradient(110deg, transparent 40%, rgba(255,255,255,0.07) 50%, transparent 60%);
  transform: translateX(-100%); animation: md-sweep 6s ease-in-out infinite;
}

.md-flag-frame {
  padding: 4px; position: relative;
  clip-path: polygon(10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%, 0 10px);
}
.md-flag-red { background: linear-gradient(135deg, var(--md-red), transparent 70%); box-shadow: 0 0 40px -6px rgba(255,43,74,0.7); }
.md-flag-cyan { background: linear-gradient(225deg, var(--md-cyan), transparent 70%); box-shadow: 0 0 40px -6px rgba(31,224,255,0.7); }

.md-score {
  font-family: 'Bebas Neue', sans-serif;
  font-size: clamp(44px, 6vw, 72px); line-height: .9; letter-spacing: 0.02em;
  color: var(--md-strong);
}
.md-score-red { text-shadow: 0 0 30px rgba(255,43,74,0.55), 3px 3px 0 rgba(255,43,74,0.35); }
.md-score-cyan { text-shadow: 0 0 30px rgba(31,224,255,0.5), -3px 3px 0 rgba(31,224,255,0.3); }

.md-live-chip {
  display: inline-flex; align-items: center; gap: 8px;
  padding: 5px 14px;
  font-family: 'JetBrains Mono', monospace; font-size: 11px; font-weight: 800; letter-spacing: 0.15em;
  color: #fff; background: rgba(255,43,74,0.18); border: 1px solid rgba(255,43,74,0.6);
  box-shadow: 0 0 24px -4px rgba(255,43,74,0.6), inset 0 0 12px rgba(255,43,74,0.25);
  text-transform: uppercase;
}
.md-live-chip-action {
  background: rgba(255,43,74,0.35) !important;
  border-color: rgba(255,43,74,0.95) !important;
  box-shadow: 0 0 30px rgba(255,43,74,0.85), inset 0 0 14px rgba(255,43,74,0.4) !important;
  animation: md-pulse-glow 1.4s ease-in-out infinite alternate;
}
@keyframes md-pulse-glow {
  0% { transform: scale(1); box-shadow: 0 0 20px rgba(255,43,74,0.6); }
  100% { transform: scale(1.05); box-shadow: 0 0 34px rgba(255,43,74,0.95); }
}
.md-live-chip svg { color: var(--md-red); }

.md-vs {
  position: relative;
  font-family: 'Bebas Neue', sans-serif; font-size: clamp(64px, 9vw, 110px); line-height: .8;
  background: linear-gradient(180deg, #fff 10%, var(--md-gold) 55%, var(--md-amber));
  -webkit-background-clip: text; background-clip: text; color: transparent;
  filter: drop-shadow(0 0 24px rgba(255,194,61,0.45));
  transform: skewX(-8deg);
}
.md-vs::before {
  content: 'VS'; position: absolute; inset: 0; z-index: -1;
  -webkit-text-stroke: 2px rgba(255,43,74,0.6); color: transparent;
  transform: translate(5px, 4px);
}

.md-center-ball-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 80px;
}
.md-center-ball {
  font-family: 'Bebas Neue', sans-serif;
  font-size: clamp(64px, 8vw, 96px);
  line-height: 0.88;
  letter-spacing: 0.04em;
  color: #fff;
  filter: drop-shadow(0 0 24px rgba(255, 194, 61, 0.5));
  animation: md-pop 0.35s cubic-bezier(0.2, 1.6, 0.4, 1) both;
}
.md-center-ball-run {
  color: #fffbdf;
  text-shadow: 0 0 32px rgba(255, 215, 0, 0.75), 0 0 12px rgba(255, 194, 61, 0.9);
}
.md-center-ball-boundary {
  color: var(--md-cyan);
  text-shadow: 0 0 34px var(--md-cyan), 0 0 14px #fff;
}
.md-center-ball-six {
  color: var(--md-gold);
  text-shadow: 0 0 34px var(--md-gold), 0 0 16px var(--md-amber);
}
.md-center-ball-wicket {
  color: var(--md-red);
  text-shadow: 0 0 34px var(--md-red), 0 0 16px #ff7b88;
  animation: md-pulse-glow 0.8s ease-in-out infinite alternate;
}
.md-center-ball-air {
  font-size: clamp(28px, 4vw, 44px) !important;
  color: var(--md-red);
  text-shadow: 0 0 32px var(--md-red);
  letter-spacing: 0.12em;
  animation: md-pulse-glow 0.8s ease-in-out infinite alternate;
}
.md-center-ball-over {
  font-size: clamp(34px, 5vw, 54px) !important;
  color: var(--md-gold);
  text-shadow: 0 0 32px var(--md-gold);
}
.md-center-ball-extra {
  font-size: clamp(48px, 6vw, 68px) !important;
  color: #ffc23d;
  text-shadow: 0 0 30px rgba(255, 194, 61, 0.8);
}
.md-center-ball-caption {
  font-family: 'JetBrains Mono', monospace;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.25em;
  text-transform: uppercase;
  color: var(--md-gold);
  margin-top: 4px;
}

.md-equation {
  display: inline-flex; align-items: center; gap: 6px;
  font-weight: 700; font-size: 14px; letter-spacing: 0.04em;
  color: var(--md-gold);
}
.md-equation svg { fill: var(--md-gold); }

/* ---------- Ticker ---------- */
.md-ticker {
  position: relative; z-index: 10;
  display: flex; flex-wrap: wrap; align-items: center; gap: 14px;
  padding: 14px 22px;
  border-top: 1px solid var(--md-line-2);
  background: linear-gradient(90deg, rgba(0,0,0,0.6), rgba(0,0,0,0.25));
}
@media (min-width: 768px) { .md-ticker { flex-wrap: nowrap; } }
.md-ticker::before { content: ''; position: absolute; left: 0; top: 0; bottom: 0; width: 4px; background: var(--md-dim); }
.md-ticker-wicket::before, .md-ticker-over::before, .md-ticker-air::before, .md-ticker-run::before, .md-ticker-ball::before {
  background: var(--md-red); box-shadow: 0 0 20px var(--md-red);
}
.md-ticker-boundary::before { background: var(--md-cyan); box-shadow: 0 0 20px var(--md-cyan); }
.md-ticker-six::before { background: var(--md-gold); box-shadow: 0 0 20px var(--md-gold); }
.md-ticker-score {
  font-family: 'Bebas Neue', sans-serif; font-size: 28px; line-height: 1; color: var(--md-strong);
  padding-left: 16px; border-left: 1px solid var(--md-line-2);
}

.md-burst {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 6px 14px;
  font-family: 'Bebas Neue', sans-serif; font-size: 20px; letter-spacing: 0.08em; line-height: 1;
  clip-path: polygon(8px 0, 100% 0, calc(100% - 8px) 100%, 0 100%);
  animation: md-pop .5s cubic-bezier(.2,1.6,.4,1) both;
}
.md-burst-red { color: #fff; background: linear-gradient(100deg, var(--md-red), var(--md-red-deep)); box-shadow: 0 0 30px var(--md-red); }
.md-burst-cyan { color: #001a20; background: var(--md-cyan); box-shadow: 0 0 30px var(--md-cyan); }
.md-burst-gold { color: #1a1200; background: linear-gradient(100deg, var(--md-gold), var(--md-amber)); box-shadow: 0 0 30px var(--md-gold); }
.md-burst-mute { color: var(--md-strong); background: rgba(255,255,255,0.1); font-size: 16px; }

/* ---------- Tabs ---------- */
.md-noscroll { scrollbar-width: none; }
.md-noscroll::-webkit-scrollbar { display: none; }
.md-tab {
  position: relative; flex: none; cursor: pointer;
  padding: 12px 22px;
  color: var(--md-dim);
  background: rgba(255,255,255,0.03);
  border: 1px solid var(--md-line);
  transform: skewX(-14deg);
  transition: color .2s ease, background .2s ease, border-color .2s ease, box-shadow .25s ease;
}
.md-tab-inner {
  display: inline-flex; align-items: center; gap: 8px; transform: skewX(14deg);
  font-family: 'Rajdhani', sans-serif; font-weight: 700; font-size: 13px;
  letter-spacing: 0.12em; text-transform: uppercase; white-space: nowrap;
}
.md-tab:hover { color: var(--md-strong); border-color: var(--md-line-2); background: rgba(255,255,255,0.06); }
.md-tab-active {
  color: #fff; border-color: transparent;
  background: linear-gradient(100deg, var(--md-red) 0%, var(--md-red-deep) 100%);
  box-shadow: 0 10px 30px -10px var(--md-red), inset 0 1px 0 rgba(255,255,255,0.3);
}
.md-tab-active::after {
  content: ''; position: absolute; left: 10%; right: 10%; bottom: -6px; height: 2px;
  background: var(--md-gold); box-shadow: 0 0 12px var(--md-gold);
}

/* ---------- Balls ---------- */
.md-root .ball {
  display: inline-flex; align-items: center; justify-content: center;
  min-width: 26px; height: 26px; padding: 0 5px;
  font-family: 'JetBrains Mono', monospace; font-size: 11px; font-weight: 800;
  border-radius: 999px;
  color: var(--md-soft);
  background: rgba(255,255,255,0.06);
  border: 1px solid var(--md-line-2);
  transition: transform .2s ease;
}
.md-root .ball:hover { transform: scale(1.15); }
.md-root .ball.br { }
.md-root .ball.b4 { color: #001a20; background: var(--md-cyan); border-color: transparent; box-shadow: 0 0 14px rgba(31,224,255,0.7); }
.md-root .ball.b6 { color: #1a1200; background: linear-gradient(135deg, var(--md-gold), var(--md-amber)); border-color: transparent; box-shadow: 0 0 16px rgba(255,194,61,0.8); }
.md-root .ball.bw { color: #fff; background: var(--md-red); border-color: transparent; box-shadow: 0 0 16px rgba(255,43,74,0.85); }
.md-root .ball.bwd { color: var(--md-amber); background: rgba(255,138,31,0.12); border-color: rgba(255,138,31,0.5); }
.md-root .ball.bcd { color: var(--md-rose); background: rgba(255,95,162,0.12); border-color: rgba(255,95,162,0.5); }

/* ---------- Player cards ---------- */
.md-hero-card {
  position: relative; overflow: hidden;
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  padding: 14px 16px;
  background: linear-gradient(120deg, rgba(255,255,255,0.05), rgba(255,255,255,0.01));
  border: 1px solid var(--md-line);
  clip-path: polygon(0 0, calc(100% - 12px) 0, 100% 12px, 100% 100%, 12px 100%, 0 calc(100% - 12px));
  transition: border-color .25s ease, transform .25s ease;
}
.md-hero-card:hover { transform: translateY(-2px); border-color: var(--md-line-2); }
.md-hero-card::before {
  content: ''; position: absolute; left: 0; top: 0; bottom: 0; width: 3px; background: var(--md-dim);
}
.md-hero-card-strike { border-color: rgba(255,194,61,0.45); background: linear-gradient(120deg, rgba(255,194,61,0.14), rgba(255,255,255,0.01) 60%); }
.md-hero-card-strike::before { background: var(--md-gold); box-shadow: 0 0 16px var(--md-gold); }
.md-hero-card-bowler { border-color: rgba(31,224,255,0.35); background: linear-gradient(120deg, rgba(31,224,255,0.1), rgba(255,255,255,0.01) 60%); }
.md-hero-card-bowler::before { background: var(--md-cyan); box-shadow: 0 0 16px var(--md-cyan); }

.md-avatar { display: inline-block; flex: none; transition: transform .25s ease, filter .25s ease; }
.md-avatar:hover { transform: scale(1.08) rotate(-3deg); filter: drop-shadow(0 0 12px rgba(255,194,61,0.6)); }

.md-player-link {
  font-weight: 700; color: var(--md-strong); letter-spacing: 0.02em;
  background-image: linear-gradient(var(--md-cyan), var(--md-cyan));
  background-size: 0 1px; background-repeat: no-repeat; background-position: 0 100%;
  transition: color .2s ease, background-size .25s ease;
}
.md-player-link:hover { color: var(--md-cyan); background-size: 100% 1px; }
.md-player-link-red:hover { color: var(--md-red); background-image: linear-gradient(var(--md-red), var(--md-red)); }

/* ---------- Commentary feed ---------- */
.md-scroll { scrollbar-width: thin; scrollbar-color: rgba(255,43,74,0.5) transparent; }
.md-scroll::-webkit-scrollbar { width: 6px; }
.md-scroll::-webkit-scrollbar-thumb { background: linear-gradient(var(--md-red), var(--md-cyan)); border-radius: 6px; }

.md-feed {
  position: relative; padding: 14px;
  background: rgba(255,255,255,0.025);
  border: 1px solid var(--md-line);
  border-radius: 6px;
  transition: border-color .2s ease, background .2s ease;
}
.md-feed-ball:hover { border-color: var(--md-line-2); background: rgba(255,255,255,0.045); }
.md-feed-cyan { border-color: rgba(31,224,255,0.3); background: linear-gradient(135deg, rgba(31,224,255,0.09), rgba(31,224,255,0.01)); }
.md-feed-wicket {
  border-color: rgba(255,43,74,0.55);
  background:
    repeating-linear-gradient(-45deg, rgba(255,43,74,0.06) 0 8px, transparent 8px 16px),
    linear-gradient(135deg, rgba(255,43,74,0.22), rgba(255,43,74,0.03));
  box-shadow: 0 0 30px -12px var(--md-red), inset 0 0 0 1px rgba(255,43,74,0.15);
}
.md-feed-gold { border-color: rgba(255,194,61,0.4); background: linear-gradient(135deg, rgba(255,194,61,0.12), transparent); }
.md-feed-rose { border-color: rgba(255,95,162,0.4); background: linear-gradient(135deg, rgba(255,95,162,0.12), transparent); }
.md-feed-mute { background: rgba(255,255,255,0.04); }
.md-feed-milestone {
  border-color: rgba(255,194,61,0.55);
  background: linear-gradient(135deg, rgba(255,194,61,0.2), rgba(255,138,31,0.04));
  box-shadow: 0 0 30px -14px var(--md-gold);
}
.md-feed-root a, .md-feed a { color: var(--md-cyan); }
.md-feed b, .md-feed strong { color: var(--md-strong); }

.md-wicket-stamp {
  display: inline-block; padding: 3px 12px;
  font-family: 'Bebas Neue', sans-serif; font-size: 20px; letter-spacing: 0.12em; line-height: 1;
  color: #fff; background: var(--md-red);
  transform: skewX(-12deg) rotate(-2deg);
  box-shadow: 0 0 20px var(--md-red), 3px 3px 0 #000;
}
.md-wicket-img {
  width: 44px; height: 44px; object-fit: cover; border-radius: 999px;
  border: 2px solid var(--md-red); box-shadow: 0 0 18px rgba(255,43,74,0.6);
}

.md-icon-box { flex: none; padding: 8px; border-radius: 6px; background: rgba(0,0,0,0.4); }
.md-icon-gold { color: var(--md-gold); box-shadow: inset 0 0 0 1px rgba(255,194,61,0.4); }
.md-icon-cyan { color: var(--md-cyan); box-shadow: inset 0 0 0 1px rgba(31,224,255,0.4); }
.md-icon-rose { color: var(--md-rose); box-shadow: inset 0 0 0 1px rgba(255,95,162,0.4); }
.md-icon-mute { color: var(--md-soft); box-shadow: inset 0 0 0 1px var(--md-line-2); }

/* ---------- Timeline ---------- */
.md-timeline { position: relative; padding-left: 36px; display: flex; flex-direction: column; gap: 18px; }
.md-timeline::before {
  content: ''; position: absolute; left: 13px; top: 6px; bottom: 6px; width: 2px;
  background: linear-gradient(180deg, var(--md-red), var(--md-gold) 50%, var(--md-cyan));
  box-shadow: 0 0 14px rgba(255,43,74,0.5);
}
.md-node {
  position: absolute; left: -36px; top: 10px;
  width: 28px; height: 28px; display: flex; align-items: center; justify-content: center;
  clip-path: polygon(50% 0, 100% 50%, 50% 100%, 0 50%);
  color: #fff; background: var(--md-dim);
}
.md-node-red { background: var(--md-red); filter: drop-shadow(0 0 8px var(--md-red)); }
.md-node-gold { background: var(--md-gold); color: #1a1200; filter: drop-shadow(0 0 8px var(--md-gold)); }
.md-node-cyan { background: var(--md-cyan); color: #001a20; filter: drop-shadow(0 0 8px var(--md-cyan)); }
.md-node-amber { background: var(--md-amber); color: #1a0a00; }
.md-feed-tl { transition: transform .25s ease, border-color .25s ease; }
.md-feed-tl:hover { transform: translateX(4px); }
.md-feed-tl-red { border-color: rgba(255,43,74,0.45); background: linear-gradient(90deg, rgba(255,43,74,0.14), transparent 70%); }
.md-feed-tl-gold { border-color: rgba(255,194,61,0.45); background: linear-gradient(90deg, rgba(255,194,61,0.14), transparent 70%); }
.md-feed-tl-cyan { border-color: rgba(31,224,255,0.4); background: linear-gradient(90deg, rgba(31,224,255,0.12), transparent 70%); }
.md-feed-tl-amber { border-color: rgba(255,138,31,0.35); background: linear-gradient(90deg, rgba(255,138,31,0.1), transparent 70%); }

/* ---------- Scorecard ---------- */
.md-inn-btn {
  display: inline-flex; align-items: center; gap: 10px; cursor: pointer;
  padding: 10px 18px;
  color: var(--md-soft);
  background: rgba(255,255,255,0.04); border: 1px solid var(--md-line);
  clip-path: polygon(10px 0, 100% 0, calc(100% - 10px) 100%, 0 100%);
  transition: all .2s ease;
}
.md-inn-btn:hover { color: var(--md-strong); background: rgba(255,255,255,0.08); }
.md-inn-btn-active {
  color: #fff; border-color: transparent;
  background: linear-gradient(100deg, rgba(255,43,74,0.9), rgba(163,0,28,0.9));
  box-shadow: 0 10px 30px -10px var(--md-red);
}
.md-inn-score {
  font-family: 'JetBrains Mono', monospace; font-size: 11px; font-weight: 800;
  padding: 2px 8px; background: rgba(0,0,0,0.35); border-radius: 4px;
}
.md-inn-header {
  display: flex; align-items: center; justify-content: space-between; gap: 16px;
  padding-bottom: 20px; border-bottom: 1px solid var(--md-line);
}

.md-table-wrap { overflow-x: auto; border: 1px solid var(--md-line); border-radius: 6px; }
.md-table { width: 100%; text-align: left; font-size: 12px; border-collapse: collapse; }
.md-table thead th {
  padding: 10px 14px;
  font-family: 'Bebas Neue', sans-serif; font-weight: 400; font-size: 15px; letter-spacing: 0.14em;
  color: var(--md-dim);
  border-bottom: 1px solid rgba(255,43,74,0.35);
}
.md-table thead tr { background: linear-gradient(90deg, rgba(255,43,74,0.16), rgba(255,255,255,0.02)); }
.md-table-cyan thead tr { background: linear-gradient(90deg, rgba(31,224,255,0.14), rgba(255,255,255,0.02)); }
.md-table-cyan thead th { border-bottom-color: rgba(31,224,255,0.35); }
.md-table tbody td { padding: 11px 14px; border-bottom: 1px solid var(--md-line); color: var(--md-soft); }
.md-table tbody tr:last-child td { border-bottom: 0; }
.md-table tbody tr { position: relative; transition: background .2s ease; }
.md-table tbody tr:hover { background: rgba(255,255,255,0.04); }
.md-table tbody tr:hover td:first-child { box-shadow: inset 3px 0 0 var(--md-red); }
.md-table-cyan tbody tr:hover td:first-child { box-shadow: inset 3px 0 0 var(--md-cyan); }

.md-pship { padding: 12px 10px; border-bottom: 1px solid var(--md-line); }
.md-pship:last-child { border-bottom: 0; }
.md-pship-num {
  width: 24px; height: 24px; flex: none;
  display: inline-flex; align-items: center; justify-content: center;
  font-family: 'JetBrains Mono', monospace; font-size: 11px; font-weight: 800;
  color: var(--md-gold); position: relative;
}
.md-pship-num::before {
  content: ''; position: absolute; inset: 2px;
  border: 1px solid rgba(255,194,61,0.45); transform: rotate(45deg);
}
.md-pship-track { height: 4px; background: rgba(255,255,255,0.06); border-radius: 999px; overflow: hidden; }
.md-pship-bar {
  height: 100%; border-radius: 999px;
  background: linear-gradient(90deg, var(--md-red), var(--md-gold), var(--md-cyan));
  box-shadow: 0 0 12px rgba(255,194,61,0.6);
  transition: width .6s cubic-bezier(.2,.8,.2,1);
}

.md-fow {
  padding: 6px 12px;
  background: rgba(255,43,74,0.06); border: 1px solid rgba(255,43,74,0.25);
  clip-path: polygon(6px 0, 100% 0, calc(100% - 6px) 100%, 0 100%);
}

/* ---------- Info ---------- */
.md-stat-tile {
  display: flex; flex-direction: column; align-items: center; gap: 6px; text-align: center;
  padding: 14px 8px; border: 1px solid var(--md-line); border-radius: 6px;
  background: rgba(255,255,255,0.03);
  border-bottom-width: 2px;
}
.md-stat-tile-red { border-bottom-color: var(--md-red); }
.md-stat-tile-cyan { border-bottom-color: var(--md-cyan); }
.md-stat-tile-gold { border-bottom-color: var(--md-gold); }

.md-h2h { display: grid; grid-template-columns: 1fr auto 1fr; gap: 12px; align-items: center; text-align: center; }
.md-h2h-side { padding: 18px 10px; border-radius: 6px; }
.md-h2h-red { background: radial-gradient(closest-side, rgba(255,43,74,0.18), transparent); }
.md-h2h-cyan { background: radial-gradient(closest-side, rgba(31,224,255,0.16), transparent); }
.md-h2h-mid {
  display: flex; flex-direction: column; gap: 12px; padding: 14px 18px; font-size: 12px;
  border-left: 1px solid var(--md-line); border-right: 1px solid var(--md-line);
}

/* ---------- Loading / error ---------- */
.md-skel {
  position: relative; overflow: hidden;
  background: rgba(255,255,255,0.04); border: 1px solid var(--md-line);
  clip-path: polygon(12px 0, 100% 0, 100% calc(100% - 12px), calc(100% - 12px) 100%, 0 100%, 0 12px);
}
.md-skel::after {
  content: ''; position: absolute; inset: 0;
  background: linear-gradient(100deg, transparent 30%, rgba(255,43,74,0.12) 50%, transparent 70%);
  animation: md-sweep 1.6s ease-in-out infinite;
}
.md-loader { display: flex; align-items: center; justify-content: center; gap: 14px; color: var(--md-dim); }
.md-loader-ring {
  width: 22px; height: 22px; border-radius: 999px;
  border: 2px solid rgba(255,255,255,0.1); border-top-color: var(--md-red); border-right-color: var(--md-cyan);
  animation: md-spin 0.9s linear infinite;
}
.md-glitch { position: relative; color: var(--md-strong); letter-spacing: 0.1em; }
.md-glitch::before, .md-glitch::after {
  content: attr(data-text); position: absolute; inset: 0;
}
.md-glitch::before { color: var(--md-red); transform: translate(-3px, 0); mix-blend-mode: screen; animation: md-glitch 2.4s infinite steps(2); }
.md-glitch::after { color: var(--md-cyan); transform: translate(3px, 0); mix-blend-mode: screen; animation: md-glitch 2.4s infinite steps(2) reverse; }

/* ---------- Motion ---------- */
.md-rise { animation: md-rise .5s cubic-bezier(.2,.8,.2,1) both; }
.md-flicker { animation: md-flicker 1.6s infinite; }
@keyframes md-rise { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
@keyframes md-pulse { 0%,100% { opacity: 1; transform: scale(1); } 50% { opacity: .4; transform: scale(.7); } }
@keyframes md-flicker { 0%,100% { opacity: 1; } 45% { opacity: 1; } 50% { opacity: .2; } 55% { opacity: 1; } }
@keyframes md-sweep { 0% { transform: translateX(-100%); } 60%,100% { transform: translateX(100%); } }
@keyframes md-spin { to { transform: rotate(360deg); } }
@keyframes md-pop { from { opacity: 0; transform: scale(.6) rotate(-6deg); } to { opacity: 1; transform: none; } }
@keyframes md-glitch {
  0% { clip-path: inset(0 0 70% 0); } 25% { clip-path: inset(40% 0 30% 0); }
  50% { clip-path: inset(80% 0 0 0); } 75% { clip-path: inset(10% 0 60% 0); } 100% { clip-path: inset(0 0 90% 0); }
}
@media (prefers-reduced-motion: reduce) {
  .md-root *, .md-root *::before, .md-root *::after { animation: none !important; transition: none !important; }
}
`;