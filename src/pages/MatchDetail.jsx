import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  MapPin,
  Clock,
  Zap,
  Tv,
  CloudSun,
  Info,
  RefreshCw,
} from 'lucide-react';
import Badge from '../components/Badge';
import Flag from '../components/Flag';
import PlayerJersey from '../components/JerseyAvatar';

function getBallClass(b) {
  const v = String(b || '').replace(/^\^+/, '').toLowerCase();
  if (v === 'w' || v.includes('wkt')) return 'ball bw';
  if (v === 'cd') return 'ball bcd';
  if (v === '4') return 'ball b4';
  if (v === '6') return 'ball b6';
  if (v.includes('wd') || v.includes('nb')) return 'ball bwd';
  return 'ball br';
}

export default function MatchDetail() {
  const { matchKey } = useParams();
  const navigate = useNavigate();

  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('live'); // 'live' | 'scorecard' | 'info'
  const [compMode, setCompMode] = useState('overall'); // 'overall' | 'onVenue'

  const loadDetail = async (silent = false) => {
    if (!matchKey) return;
    if (!silent) setLoading(true);
    try {
      const res = await fetch(`https://cricdate-bnd.onrender.com/api/fixtures/detail?key=${encodeURIComponent(matchKey)}`);
      const data = await res.json();
      setDetail(data);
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

  if (loading && !detail) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-8 w-40 bg-neutral-200 dark:bg-neutral-800 rounded-lg" />
        <div className="h-48 bg-neutral-200 dark:bg-neutral-800 rounded-2xl" />
        <div className="h-96 bg-neutral-200 dark:bg-neutral-800 rounded-2xl" />
      </div>
    );
  }

  if (!detail) {
    return (
      <div className="text-center py-20 space-y-4">
        <p className="text-neutral-500 text-sm">Match details could not be loaded.</p>
        <button
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-2 px-4 py-2 bg-neutral-900 text-white dark:bg-white dark:text-black rounded-lg text-xs font-semibold"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to matches
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Navigation Topbar */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-2 text-xs font-semibold text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>All Matches</span>
        </button>

        <button
          onClick={() => loadDetail(false)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-900 text-neutral-500 text-xs font-medium transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh</span>
        </button>
      </div>

      {/* Hero Match Header Banner */}
      <div className="p-6 md:p-8 rounded-3xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 shadow-sm space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-500 border-b border-neutral-100 dark:border-neutral-800 pb-3">
          <div className="flex items-center gap-3">
            <span className="font-mono uppercase font-bold text-neutral-700 dark:text-neutral-300">
              {detail.format}
            </span>
            {detail.seriesName && <span>· {detail.seriesName}</span>}
          </div>
          {detail.venue && (
            <div className="flex items-center gap-1.5 text-neutral-500">
              <MapPin className="w-3.5 h-3.5" />
              <span>{detail.venue}</span>
            </div>
          )}
        </div>

        {/* Big Teams Scorecard Showcase */}
        <div className="grid grid-cols-1 md:grid-cols-11 items-center gap-6">
          <div className="md:col-span-5 flex items-center justify-between md:justify-start gap-4">
            <Flag src={detail.team1?.flag} name={detail.team1?.name} size="w-12 h-12" />
            <div>
              <h2 className="text-xl md:text-2xl font-bold text-neutral-900 dark:text-neutral-100">
                {detail.team1?.name}
              </h2>
              <span className="text-2xl md:text-3xl font-mono font-extrabold text-neutral-900 dark:text-neutral-50">
                {detail.team1?.score || '–'}
              </span>
            </div>
          </div>

          <div className="md:col-span-1 text-center font-mono font-bold text-neutral-300 dark:text-neutral-700 text-lg">
            VS
          </div>

          <div className="md:col-span-5 flex items-center justify-between md:justify-end gap-4 text-right">
            <div className="order-2 md:order-1">
              <h2 className="text-xl md:text-2xl font-bold text-neutral-900 dark:text-neutral-100">
                {detail.team2?.name}
              </h2>
              <span className="text-2xl md:text-3xl font-mono font-extrabold text-neutral-900 dark:text-neutral-50">
                {detail.team2?.score || '–'}
              </span>
            </div>
            <div className="order-1 md:order-2">
              <Flag src={detail.team2?.flag} name={detail.team2?.name} size="w-12 h-12" />
            </div>
          </div>
        </div>

        {/* Live Equation / Run Rates */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-neutral-100 dark:border-neutral-800 text-xs">
          <Badge status={detail.status} text={detail.statusText} />

          {(detail.crr || detail.rrr || detail.equation) && (
            <div className="flex flex-wrap items-center gap-4 font-mono">
              {detail.crr && (
                <span>CRR: <b className="text-neutral-900 dark:text-neutral-100">{detail.crr}</b></span>
              )}
              {detail.rrr && (
                <span>RRR: <b className="text-neutral-900 dark:text-neutral-100">{detail.rrr}</b></span>
              )}
              {detail.equation && (
                <div className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400 font-semibold">
                  <Zap className="w-3.5 h-3.5" />
                  <span>{detail.equation}</span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="flex items-center gap-2 border-b border-neutral-200 dark:border-neutral-800">
        {[
          { id: 'live', label: 'Live Commentary & Status' },
          { id: 'scorecard', label: 'Full Scorecard' },
          { id: 'info', label: 'Match & Pitch Info' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2.5 text-xs font-semibold tracking-wide border-b-2 transition-all ${
              activeTab === tab.id
                ? 'border-neutral-900 dark:border-white text-neutral-900 dark:text-white'
                : 'border-transparent text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ================= TAB 1: LIVE MATCH ================= */}
      {activeTab === 'live' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Crease & Overs (7 cols) */}
          <div className="lg:col-span-7 space-y-6">
            {/* Batters & Bowler at the Crease */}
            {(detail.activeBatters?.length > 0 || detail.currentBowler) && (
              <div className="p-5 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-400">
                  Currently at Crease
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {detail.activeBatters?.map((b) => (
                    <div
                      key={b.id}
                      className="p-3.5 border border-neutral-200/80 dark:border-neutral-800 rounded-xl flex items-center justify-between text-xs bg-neutral-50/50 dark:bg-neutral-950/40"
                    >
                      <div className="flex items-center gap-3">
                        <PlayerJersey player={b} team={{ key: detail.battingTeamKey }} />
                        <div>
                          <span className="font-semibold block text-sm">
                            {b.name} {b.onStrike && <span className="text-amber-500 font-bold">⚡</span>}
                          </span>
                          <span className="text-[11px] text-neutral-400">
                            {b.onStrike ? 'On strike' : 'Non-striker'}
                          </span>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-mono font-bold text-sm">
                          {b.runs} <span className="text-neutral-400 font-normal">({b.balls})</span>
                        </div>
                        {parseInt(b.balls, 10) > 0 && (
                          <div className="text-[10px] font-mono text-neutral-400">
                            SR: {((parseInt(b.runs, 10) / parseInt(b.balls, 10)) * 100).toFixed(1)}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}

                  {detail.currentBowler && (
                    <div className="sm:col-span-2 p-3.5 border border-neutral-200/80 dark:border-neutral-800 rounded-xl flex items-center justify-between text-xs bg-neutral-50/50 dark:bg-neutral-950/40">
                      <div className="flex items-center gap-3">
                        <PlayerJersey
                          player={detail.currentBowler}
                          team={{ key: detail.bowlingTeamKey }}
                        />
                        <div>
                          <span className="font-semibold block text-sm">{detail.currentBowler.name}</span>
                          <span className="text-[11px] text-neutral-400">Current Bowler</span>
                        </div>
                      </div>
                      <div className="text-right font-mono">
                        <div className="font-bold text-sm">
                          {detail.currentBowler.wickets}-{detail.currentBowler.runs}{' '}
                          <span className="text-neutral-400 font-normal">({detail.currentBowler.overs})</span>
                        </div>
                        <div className="text-[10px] text-neutral-400">
                          Econ: {detail.currentBowler.econ}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Projected Score Table */}
            {detail.projectedScores && detail.projectedScores.rows?.length > 0 && (
              <div className="p-5 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-400">
                  Projected Score (RR Projections)
                </h3>
                <div className="border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-x-auto">
                  <table className="w-full text-left text-xs font-mono">
                    <thead className="bg-neutral-50 dark:bg-neutral-950/60 border-b border-neutral-200 dark:border-neutral-800 text-neutral-400">
                      <tr>
                        <th className="p-3 font-medium">Run Rate</th>
                        {(detail.projectedScores.rates || []).map((r, i) => (
                          <th key={i} className="p-3 text-right font-medium">
                            {r}{i === 0 ? '*' : ''}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
                      {detail.projectedScores.rows.map((row, i) => (
                        <tr key={i}>
                          <td className="p-3 font-medium text-neutral-700 dark:text-neutral-300">
                            {row.overs} Overs
                          </td>
                          {row.scores.map((s, idx) => (
                            <td key={idx} className="p-3 text-right font-bold">
                              {s}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Recent Overs */}
            {detail.recentOvers?.length > 0 && (
              <div className="p-5 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-400">
                  Recent Overs
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {detail.recentOvers.map((o, idx) => (
                    <div
                      key={idx}
                      className="p-3.5 border border-neutral-200 dark:border-neutral-800 rounded-xl bg-neutral-50/50 dark:bg-neutral-950/40 space-y-2.5"
                    >
                      <div className="flex items-center justify-between text-xs font-medium">
                        <span className="font-semibold">Over {o.over}</span>
                        <span className="font-mono text-neutral-400 text-[11px]">{o.runs} runs</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {(o.balls || []).map((b, bIdx) => {
                          const ballLabel = String(b.ball || '').replace(/^\^+/, '');
                          return (
                            <span key={bIdx} className={getBallClass(ballLabel)}>
                              {ballLabel}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Live Commentary Feed (5 cols) */}
          <div className="lg:col-span-5 p-5 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-400">
              Live Commentary Feed
            </h3>
            <div className="max-h-[640px] overflow-y-auto space-y-3 text-xs pr-1">
              {detail.ballFeeds?.map((feed) => {
                if (feed.kind === 'wicket') {
                  return (
                    <div
                      key={feed.id}
                      className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-between"
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-red-600 dark:text-red-400 text-xs">WICKET!</span>
                          <span className="font-mono text-[11px] text-neutral-400">Ov {feed.over}</span>
                        </div>
                        <span className="font-semibold text-neutral-900 dark:text-neutral-100 block">
                          {feed.player}
                        </span>
                        <span className="text-[11px] text-neutral-500 italic block">{feed.wicketDesc}</span>
                      </div>
                      <div className="font-mono text-right">
                        <span className="font-bold text-sm block">{feed.runs} ({feed.balls})</span>
                        <span className="text-[10px] text-neutral-400">SR: {feed.sr}</span>
                      </div>
                    </div>
                  );
                }

                if (feed.kind === 'over_summary') {
                  return (
                    <div
                      key={feed.id}
                      className="py-2.5 px-3 rounded-lg bg-neutral-100 dark:bg-neutral-800 font-mono text-[11px] space-y-1"
                    >
                      <div className="flex justify-between font-semibold">
                        <span>End of Over {feed.over}</span>
                        <span>{feed.score}</span>
                      </div>
                      <div className="flex justify-between text-neutral-500">
                        <span>{feed.bowler}</span>
                        <span>{feed.runs} runs</span>
                      </div>
                    </div>
                  );
                }

                return (
                  <div key={feed.id} className="flex items-start gap-2.5 pt-2 border-t border-neutral-100 dark:border-neutral-800">
                    {feed.over && (
                      <span className="font-mono text-[11px] text-neutral-400 w-9 flex-none pt-0.5">
                        {feed.over}
                      </span>
                    )}
                    {feed.ballEvent && (
                      <span className={getBallClass(feed.isCatchDrop ? 'cd' : feed.ballEvent)}>
                        {feed.isCatchDrop ? 'CD' : feed.ballEvent}
                      </span>
                    )}
                    <div className="flex-1 min-w-0">
                      {feed.header && (
                        <div className="font-semibold text-[11px] text-neutral-500">{feed.header}</div>
                      )}
                      <div
                        className="text-neutral-700 dark:text-neutral-300 leading-relaxed"
                        dangerouslySetInnerHTML={{ __html: feed.html }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ================= TAB 2: SCORECARD ================= */}
      {activeTab === 'scorecard' && (
        <div className="space-y-6">
          {detail.inningsCards?.map((inn, idx) => (
            <div
              key={idx}
              className="p-6 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 space-y-5"
            >
              <div className="flex justify-between items-center pb-3 border-b border-neutral-200 dark:border-neutral-800">
                <span className="font-bold text-base">{inn.team?.name || `Inning ${inn.inningNum}`}</span>
                <span className="font-mono font-bold text-lg">{inn.score}</span>
              </div>

              {/* Batting */}
              <div className="border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-neutral-50 dark:bg-neutral-950 font-medium text-neutral-400">
                    <tr>
                      <th className="p-3">Batter</th>
                      <th className="p-3 text-right">R</th>
                      <th className="p-3 text-right">B</th>
                      <th className="p-3 text-right">4s</th>
                      <th className="p-3 text-right">6s</th>
                      <th className="p-3 text-right">SR</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800 font-mono">
                    {(inn.batting || []).map((b, bIdx) => (
                      <tr key={bIdx}>
                        <td className="p-3 font-sans font-medium text-neutral-800 dark:text-neutral-200">
                          {b.player?.name}
                        </td>
                        <td className="p-3 text-right font-bold">{b.runs}</td>
                        <td className="p-3 text-right text-neutral-400">{b.balls}</td>
                        <td className="p-3 text-right">{b.fours}</td>
                        <td className="p-3 text-right">{b.sixes}</td>
                        <td className="p-3 text-right text-neutral-400">{b.sr}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Bowling */}
              {(inn.bowling || []).length > 0 && (
                <div className="border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-neutral-50 dark:bg-neutral-950 font-medium text-neutral-400">
                      <tr>
                        <th className="p-3">Bowler</th>
                        <th className="p-3 text-right">O</th>
                        <th className="p-3 text-right">M</th>
                        <th className="p-3 text-right">R</th>
                        <th className="p-3 text-right font-semibold">W</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800 font-mono">
                      {inn.bowling.map((bw, bwIdx) => (
                        <tr key={bwIdx}>
                          <td className="p-3 font-sans font-medium text-neutral-800 dark:text-neutral-200">
                            {bw.player?.name}
                          </td>
                          <td className="p-3 text-right">{bw.overs}</td>
                          <td className="p-3 text-right text-neutral-400">{bw.maidens}</td>
                          <td className="p-3 text-right">{bw.runs}</td>
                          <td className="p-3 text-right font-bold text-neutral-900 dark:text-neutral-100">
                            {bw.wickets}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* ================= TAB 3: MATCH INFO ================= */}
      {activeTab === 'info' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Comparison */}
          {extra?.teamComparison && (t1Comp || t2Comp) && (
            <div className="p-6 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-sm">Head to Head Comparison</h4>
                <div className="flex p-0.5 bg-neutral-100 dark:bg-neutral-800 rounded-lg text-xs font-semibold">
                  <button
                    onClick={() => setCompMode('overall')}
                    className={`px-2.5 py-1 rounded-md transition-all ${
                      compMode === 'overall' ? 'bg-white dark:bg-black shadow-xs' : 'text-neutral-400'
                    }`}
                  >
                    Overall
                  </button>
                  <button
                    onClick={() => setCompMode('onVenue')}
                    className={`px-2.5 py-1 rounded-md transition-all ${
                      compMode === 'onVenue' ? 'bg-white dark:bg-black shadow-xs' : 'text-neutral-400'
                    }`}
                  >
                    On Venue
                  </button>
                </div>
              </div>

              <div className="divide-y divide-neutral-200 dark:divide-neutral-800 font-mono text-xs">
                <div className="py-2.5 flex items-center justify-between">
                  <span className="font-bold">{t1Comp?.matchesPlayed ?? '–'}</span>
                  <span className="font-sans text-neutral-400">Matches</span>
                  <span className="font-bold">{t2Comp?.matchesPlayed ?? '–'}</span>
                </div>
                <div className="py-2.5 flex items-center justify-between">
                  <span className="font-bold text-emerald-600">{t1Comp?.winPercent ? `${t1Comp.winPercent}%` : '–'}</span>
                  <span className="font-sans text-neutral-400">Win Rate</span>
                  <span className="font-bold text-emerald-600">{t2Comp?.winPercent ? `${t2Comp.winPercent}%` : '–'}</span>
                </div>
                <div className="py-2.5 flex items-center justify-between">
                  <span className="font-bold">{t1Comp?.avgScore ?? '–'}</span>
                  <span className="font-sans text-neutral-400">Avg Score</span>
                  <span className="font-bold">{t2Comp?.avgScore ?? '–'}</span>
                </div>
              </div>
            </div>
          )}

          {/* Pitch & Weather */}
          <div className="space-y-6">
            {extra?.pitchReport && (
              <div className="p-6 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 space-y-3">
                <div className="flex items-center gap-1.5 text-neutral-400 uppercase text-[10px] font-bold tracking-wider">
                  <Info className="w-4 h-4" />
                  <span>Pitch Analysis</span>
                </div>
                {extra.pitchReport.report && (
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 italic">
                    "{extra.pitchReport.report}"
                  </p>
                )}
                <div className="grid grid-cols-3 gap-2 font-mono pt-1 text-center">
                  <div className="p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-950">
                    <span className="text-[10px] text-neutral-400 font-sans block">Batting</span>
                    <span className="font-bold text-sm">{extra.pitchReport.battingScore}/10</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-950">
                    <span className="text-[10px] text-neutral-400 font-sans block">Pace</span>
                    <span className="font-bold text-sm">{extra.pitchReport.paceScore}/10</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-950">
                    <span className="text-[10px] text-neutral-400 font-sans block">Spin</span>
                    <span className="font-bold text-sm">{extra.pitchReport.spinScore}/10</span>
                  </div>
                </div>
              </div>
            )}

            {extra?.weather && (
              <div className="p-6 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 space-y-3">
                <div className="flex items-center gap-1.5 text-neutral-400 uppercase text-[10px] font-bold tracking-wider">
                  <CloudSun className="w-4 h-4" />
                  <span>Weather Conditions</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-center">
                  <div className="p-2 rounded-xl bg-neutral-50 dark:bg-neutral-950">
                    <span className="text-[10px] text-neutral-400 font-sans block">Temp</span>
                    <span className="font-bold text-xs">{extra.weather.temp || '–'}</span>
                  </div>
                  <div className="p-2 rounded-xl bg-neutral-50 dark:bg-neutral-950">
                    <span className="text-[10px] text-neutral-400 font-sans block">Cond</span>
                    <span className="font-bold text-xs">{extra.weather.condition || '–'}</span>
                  </div>
                  <div className="p-2 rounded-xl bg-neutral-50 dark:bg-neutral-950">
                    <span className="text-[10px] text-neutral-400 font-sans block">Humidity</span>
                    <span className="font-bold text-xs">{extra.weather.humidity || '–'}</span>
                  </div>
                  <div className="p-2 rounded-xl bg-neutral-50 dark:bg-neutral-950">
                    <span className="text-[10px] text-neutral-400 font-sans block">Wind</span>
                    <span className="font-bold text-xs">{extra.weather.wind || '–'}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}