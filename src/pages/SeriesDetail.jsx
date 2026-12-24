import React, { useEffect, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Trophy, Calendar, CheckCircle2, XCircle, Minus } from 'lucide-react';
import Flag from '../components/Flag';
import { apiUrl } from '../config/api';
import { applySeo } from '../utils/seo';

function FormChip({ r }) {
  const isWin = r === 'W';
  const isLoss = r === 'L';
  const bg = isWin ? 'bg-sky-50 text-sky-700 border border-sky-200' : isLoss ? 'bg-red-50 text-red-700 border border-red-200' : 'bg-neutral-100 text-neutral-600 border border-neutral-200';
  return (
    <span className={`inline-grid place-items-center w-5 h-5 rounded text-[10px] font-mono font-bold mr-1 ${bg}`}>
      {r}
    </span>
  );
}

export default function SeriesDetail() {
  const { sf } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const sName = data?.seriesName || data?.series?.name;
    applySeo({
      title: sName ? `Cricdate | ${sName} — Fixtures, Points Table & Results` : 'Cricdate | Series Detail',
      description: sName
        ? `View ${sName} schedule, points table, net run rate, and match results on CricDate.`
        : 'Series fixtures, points table, and results on CricDate.',
      path: `/series/${encodeURIComponent(sf || '')}`,
    });
  }, [data, sf]);

  useEffect(() => {
    setLoading(true);
    fetch(apiUrl(`/api/series/overview/${sf}`))
      .then(res => res.json())
      .then(d => {
        setData(d);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [sf]);

  if (loading) {
    return (
      <div className="space-y-6 md-rise">
        <div className="h-8 w-40 md-skel rounded-md" />
        <div className="h-64 md-skel" />
        <div className="h-96 md-skel" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="text-center py-24 space-y-4 md-rise">
        <p className="font-hud text-lg text-neutral-500">Series details could not be found.</p>
        <button onClick={() => navigate('/series')} className="md-btn md-btn-ghost">
          <ArrowLeft className="w-4 h-4 mr-2" /> Back to Series
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-7 md-rise">
      {/* Top Bar */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate('/series')}
          className="md-btn md-btn-ghost text-xs"
        >
          <ArrowLeft className="w-4 h-4 mr-1.5" />
          <span>Series Archive</span>
        </button>
        <span className="md-tag md-tag-gold font-mono">
          ID: {data.sf}
        </span>
      </div>

      {/* Series Title Hero */}
      <div className="md-panel p-6 sm:p-8">
        <div className="flex items-center gap-2 mb-2">
          <Trophy className="w-5 h-5 text-amber-600" />
          <span className="md-label">STANDINGS & FIXTURES</span>
        </div>
        <h1 className="font-display text-3xl sm:text-5xl tracking-wide text-black">
          {data.seriesName || `Series ${data.sf}`}
        </h1>
      </div>

      {/* Points Table / Standings */}
      {data.pointsTable?.map((group, gIdx) => (
        <div key={gIdx} className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="md-dot md-dot-cyan" />
            <h3 className="font-hud font-bold text-sm tracking-wider uppercase text-black">
              {group.groupName || 'Tournament Standings'}
            </h3>
          </div>

          <div className="md-panel overflow-x-auto">
            <table className="w-full text-left text-xs font-hud">
              <thead className="bg-neutral-50 text-neutral-500 font-mono text-[11px] uppercase tracking-wider border-b border-neutral-200">
                <tr>
                  <th className="p-3">Team</th>
                  <th className="p-3 text-right">P</th>
                  <th className="p-3 text-right">W</th>
                  <th className="p-3 text-right">L</th>
                  <th className="p-3 text-right font-bold text-black">Pts</th>
                  <th className="p-3 text-right">NRR</th>
                  <th className="p-3 min-w-[120px]">Form</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                {group.rows.map((r, rIdx) => (
                  <tr key={rIdx} className="hover:bg-neutral-50 transition-colors">
                    <td className="p-3">
                      <div className="flex items-center gap-2.5">
                        <Flag src={r.team?.flag} name={r.team?.name} size="w-5 h-5" />
                        <span className="font-bold text-sm text-black">{r.team?.name}</span>
                      </div>
                    </td>
                    <td className="p-3 text-right font-mono text-neutral-800">{r.played}</td>
                    <td className="p-3 text-right font-mono text-sky-600 font-bold">{r.won}</td>
                    <td className="p-3 text-right font-mono text-red-600">{r.lost}</td>
                    <td className="p-3 text-right font-mono font-bold text-base text-amber-600">{r.points}</td>
                    <td className="p-3 text-right font-mono text-neutral-500">{r.nrr}</td>
                    <td className="p-3">
                      <div className="flex items-center">
                        {(r.recentForm || []).map((form, fIdx) => (
                          <FormChip key={fIdx} r={form} />
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}

      {/* Series Matches */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="md-dot md-dot-red" />
            <h3 className="font-hud font-bold text-sm tracking-wider uppercase text-black">
              Series Fixtures & Results
            </h3>
          </div>
          <span className="md-tag md-tag-mute font-mono">
            {data.matches?.length || 0} FIXTURES
          </span>
        </div>

        {data.matches?.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
            {data.matches.map((m, mIdx) => {
              const cardContent = (
                <>
                  <div className="flex justify-between items-center text-[10px] text-neutral-500 font-mono tracking-wider uppercase">
                    <span>Match {m.matchNumber || ''} {m.format ? `// ${m.format}` : ''}</span>
                    <span className="text-neutral-800">{m.date || ''}</span>
                  </div>

                  <div className="space-y-2 py-1">
                    <div className="flex justify-between items-center text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <Flag src={m.team1?.flag} name={m.team1?.name} size="w-4 h-4" />
                        <span className="font-bold text-black group-hover:text-sky-700 truncate">{m.team1?.name}</span>
                      </div>
                      <span className="font-mono font-semibold text-black flex-none">{m.score1}</span>
                    </div>
                    <div className="flex justify-between items-center text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <Flag src={m.team2?.flag} name={m.team2?.name} size="w-4 h-4" />
                        <span className="font-bold text-black group-hover:text-sky-700 truncate">{m.team2?.name}</span>
                      </div>
                      <span className="font-mono font-semibold text-black flex-none">{m.score2}</span>
                    </div>
                  </div>

                  {m.result && (
                    <div className="pt-2 border-t border-neutral-200 text-[11px] font-mono text-sky-600 flex items-center justify-between gap-2">
                      <span className="truncate">{m.result}</span>
                      {m.matchId && (
                        <span className="text-[10px] font-bold uppercase tracking-wider text-black flex-none">
                          Details →
                        </span>
                      )}
                    </div>
                  )}
                </>
              );

              return m.matchId ? (
                <Link
                  key={m.matchId || mIdx}
                  to={`/matches/${encodeURIComponent(m.matchId)}`}
                  className="md-card p-4 space-y-3 cursor-pointer hover:border-black transition-all group block"
                >
                  {cardContent}
                </Link>
              ) : (
                <div key={mIdx} className="md-card p-4 space-y-3">
                  {cardContent}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="p-8 text-center text-xs font-mono text-neutral-500 md-card">
            No matches scheduled for this series.
          </div>
        )}
      </div>
    </div>
  );
}