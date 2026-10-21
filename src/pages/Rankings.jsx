import React, { useEffect, useState } from 'react';
import SegmentControl from '../components/SegmentControl';
import Flag from '../components/Flag';
import PlayerJersey from '../components/JerseyAvatar';

const FMT_ID = { test: 3, odi: 1, t20: 2 };

export default function Rankings() {
  const [rankings, setRankings] = useState({});
  const [fullRankings, setFullRankings] = useState({});
  const [play, setPlay] = useState(0); // 0: Teams, 1: Batters, 2: Bowlers, 3: All-rounders
  const [gender, setGender] = useState(0); // 0: Men, 1: Women
  const [format, setFormat] = useState('t20');
  const [loading, setLoading] = useState(true);

  // Load front rankings (top 10)
  useEffect(() => {
    setLoading(true);
    fetch(`https://cricdate-bnd.onrender.com/api/rankings?play=${play}&gender=${gender}`)
      .then(res => res.json())
      .then(d => {
        setRankings(d.rankings || {});
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [play, gender]);

  // Load full ranking in background for current format
  useEffect(() => {
    const cacheKey = `${play}-${gender}-${format}`;
    if (fullRankings[cacheKey]) return;

    fetch(`https://cricdate-bnd.onrender.com/api/rankings/full?play=${play}&gender=${gender}&format=${FMT_ID[format]}`)
      .then(res => res.json())
      .then(d => {
        if (d.rows?.length) {
          setFullRankings(prev => ({ ...prev, [cacheKey]: d.rows }));
        }
      })
      .catch(() => {});
  }, [play, gender, format]);

  const activeKey = `${play}-${gender}-${format}`;
  const rows = fullRankings[activeKey] || rankings[format] || [];
  const hasPoints = rows.some(r => r.points !== null && r.points !== undefined);
  const hasMatches = rows.some(r => r.matches !== null && r.matches !== undefined);
  const isPlayer = play !== 0;

  return (
    <div className="space-y-4">
      {/* Segmented Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentControl
          value={play}
          onChange={setPlay}
          options={[
            { label: 'Teams', value: 0 },
            { label: 'Batters', value: 1 },
            { label: 'Bowlers', value: 2 },
            { label: 'All-rounders', value: 3 },
          ]}
        />
        <SegmentControl
          value={gender}
          onChange={setGender}
          options={[
            { label: 'Men', value: 0 },
            { label: 'Women', value: 1 },
          ]}
        />
        <SegmentControl
          value={format}
          onChange={setFormat}
          options={[
            { label: 'T20', value: 't20' },
            { label: 'ODI', value: 'odi' },
            { label: 'Test', value: 'test' },
          ]}
        />
      </div>

      {/* Rankings Table */}
      <div className="border border-neutral-200 dark:border-neutral-800 rounded-lg overflow-x-auto bg-white dark:bg-black">
        {loading && !rows.length ? (
          <div className="p-8 text-center text-xs text-neutral-500">Loading rankings…</div>
        ) : !rows.length ? (
          <div className="p-8 text-center text-xs text-neutral-500">No rankings found for this selection.</div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="bg-neutral-50 dark:bg-neutral-900 text-neutral-400 border-b border-neutral-200 dark:border-neutral-800">
              <tr>
                <th className="p-2.5 w-12 text-right">#</th>
                <th className="p-2.5">{isPlayer ? 'Player' : 'Team'}</th>
                <th className="p-2.5 text-right font-semibold">Rating</th>
                {hasPoints && <th className="p-2.5 text-right">Points</th>}
                {hasMatches && <th className="p-2.5 text-right">Matches</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
              {rows.map((r, i) => (
                <tr key={i}>
                  <td className="p-2.5 text-right font-mono text-neutral-400">{r.rank}</td>
                  <td className="p-2.5">
                    {isPlayer ? (
                      <div className="flex items-center gap-2">
                        <PlayerJersey player={r.player} team={r.team} />
                        <div>
                          <div className="font-medium text-neutral-800 dark:text-neutral-200">{r.player?.name}</div>
                          {r.team && (
                            <div className="text-[11px] font-mono text-neutral-400">{r.team.shortName || r.team.name}</div>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <Flag src={r.team?.flag} name={r.team?.name} size="w-5 h-5" />
                        <span className="font-medium text-neutral-800 dark:text-neutral-200">{r.team?.name}</span>
                      </div>
                    )}
                  </td>
                  <td className="p-2.5 text-right font-mono font-semibold text-neutral-900 dark:text-neutral-100">
                    {r.rating ?? '–'}
                  </td>
                  {hasPoints && (
                    <td className="p-2.5 text-right font-mono text-neutral-600 dark:text-neutral-400">
                      {r.points ?? '–'}
                    </td>
                  )}
                  {hasMatches && (
                    <td className="p-2.5 text-right font-mono text-neutral-600 dark:text-neutral-400">
                      {r.matches ?? '–'}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <div className="text-[11px] text-neutral-400 font-mono">
        {fullRankings[activeKey] ? `${rows.length} ranked` : `Showing top ${rows.length}`}
      </div>
    </div>
  );
}