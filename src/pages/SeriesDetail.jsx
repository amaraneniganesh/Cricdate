import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Flag from '../components/Flag';

function FormChip({ r }) {
  const bg = r === 'W' ? 'bg-emerald-500' : r === 'L' ? 'bg-red-500' : 'bg-neutral-400';
  return (
    <span className={`inline-grid place-items-center w-4 h-4 rounded text-[10px] font-mono text-white font-bold mr-1 ${bg}`}>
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
    setLoading(true);
    fetch(`https://cricdate-bnd.onrender.com/api/series/overview/${sf}`)
      .then(res => res.json())
      .then(d => {
        setData(d);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [sf]);

  if (loading) return <div className="p-8 text-center text-xs text-neutral-500">Loading series overview…</div>;
  if (!data) return <div className="p-8 text-center text-xs text-neutral-500">Series not found.</div>;

  return (
    <div className="space-y-6">
      <button
        onClick={() => navigate('/series')}
        className="text-xs text-neutral-500 hover:text-black dark:hover:text-white transition-colors"
      >
        ← Back to Series
      </button>

      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">{data.seriesName || `Series ${data.sf}`}</h2>
          <span className="text-xs font-mono text-neutral-400">ID: {data.sf}</span>
        </div>
      </div>

      {/* Points Table / Standings */}
      {data.pointsTable?.map((group, gIdx) => (
        <div key={gIdx} className="space-y-2">
          <h3 className="text-xs font-semibold text-neutral-400 uppercase tracking-wider">{group.groupName}</h3>
          <div className="border border-neutral-200 dark:border-neutral-800 rounded-lg overflow-x-auto bg-white dark:bg-black">
            <table className="w-full text-left text-xs">
              <thead className="bg-neutral-50 dark:bg-neutral-900 text-neutral-400 border-b border-neutral-200 dark:border-neutral-800">
                <tr>
                  <th className="p-2.5">Team</th>
                  <th className="p-2.5 text-right">P</th>
                  <th className="p-2.5 text-right">W</th>
                  <th className="p-2.5 text-right">L</th>
                  <th className="p-2.5 text-right font-semibold">Pts</th>
                  <th className="p-2.5 text-right">NRR</th>
                  <th className="p-2.5 min-w-[100px]">Form</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
                {group.rows.map((r, rIdx) => (
                  <tr key={rIdx}>
                    <td className="p-2.5">
                      <div className="flex items-center gap-2">
                        <Flag src={r.team?.flag} name={r.team?.name} size="w-5 h-5" />
                        <span className="font-medium text-neutral-800 dark:text-neutral-200">{r.team?.name}</span>
                      </div>
                    </td>
                    <td className="p-2.5 text-right font-mono text-neutral-600 dark:text-neutral-400">{r.played}</td>
                    <td className="p-2.5 text-right font-mono text-neutral-600 dark:text-neutral-400">{r.won}</td>
                    <td className="p-2.5 text-right font-mono text-neutral-600 dark:text-neutral-400">{r.lost}</td>
                    <td className="p-2.5 text-right font-mono font-semibold text-neutral-900 dark:text-neutral-100">{r.points}</td>
                    <td className="p-2.5 text-right font-mono text-neutral-600 dark:text-neutral-400">{r.nrr}</td>
                    <td className="p-2.5">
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
      <div className="space-y-3">
        <h3 className="text-xs font-semibold text-neutral-400 uppercase tracking-wider">
          Matches <span className="font-mono">({data.matches?.length || 0})</span>
        </h3>
        {data.matches?.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {data.matches.map((m, mIdx) => (
              <div
                key={mIdx}
                className="p-3.5 border border-neutral-200 dark:border-neutral-800 rounded-lg bg-white dark:bg-black space-y-2"
              >
                <div className="flex justify-between items-center text-[11px] text-neutral-400 font-mono">
                  <span>Match {m.matchNumber || ''} {m.format ? `· ${m.format}` : ''}</span>
                  <span>{m.date || ''}</span>
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between items-center text-xs">
                    <div className="flex items-center gap-2">
                      <Flag src={m.team1?.flag} name={m.team1?.name} size="w-4 h-4" />
                      <span className="font-medium text-neutral-800 dark:text-neutral-200 truncate">{m.team1?.name}</span>
                    </div>
                    <span className="font-mono text-neutral-600 dark:text-neutral-400">{m.score1}</span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <div className="flex items-center gap-2">
                      <Flag src={m.team2?.flag} name={m.team2?.name} size="w-4 h-4" />
                      <span className="font-medium text-neutral-800 dark:text-neutral-200 truncate">{m.team2?.name}</span>
                    </div>
                    <span className="font-mono text-neutral-600 dark:text-neutral-400">{m.score2}</span>
                  </div>
                </div>
                <div className="pt-2 border-t border-neutral-100 dark:border-neutral-900 text-[11px] text-neutral-500 truncate">
                  {m.result}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-8 text-center text-xs text-neutral-500 border border-dashed border-neutral-200 dark:border-neutral-800 rounded-lg">
            No matches scheduled for this series.
          </div>
        )}
      </div>
    </div>
  );
}