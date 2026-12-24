import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Trophy, Award, Crown } from 'lucide-react';
import SegmentControl from '../components/SegmentControl';
import Flag from '../components/Flag';
import PlayerJersey from '../components/JerseyAvatar';
import { apiUrl } from '../config/api';
import { applySeo } from '../utils/seo';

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
    const genderLabel = gender === 1 ? "Women's" : "Men's";
    const playLabel = play === 0 ? 'Teams' : play === 1 ? 'Batters' : play === 2 ? 'Bowlers' : 'All-Rounders';
    const fmtLabel = format.toUpperCase();

    applySeo({
      title: `Cricdate | ICC ${genderLabel} ${fmtLabel} ${playLabel} Rankings`,
      description: `Official ICC ${genderLabel} ${fmtLabel} ${playLabel} rankings, ratings, and points table updated live on CricDate.`,
      keywords: `ICC rankings, ${genderLabel} ${fmtLabel} ${playLabel} rankings, cricket rankings`,
      path: '/rankings',
    });

    setLoading(true);
    fetch(apiUrl(`/api/rankings?play=${play}&gender=${gender}`))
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

    fetch(apiUrl(`/api/rankings/full?play=${play}&gender=${gender}&format=${FMT_ID[format]}`))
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
    <div className="space-y-6 md-rise">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-neutral-200">
        <div>
          <span className="md-label">ICC GLOBAL RANKINGS</span>
          <h1 className="font-display text-3xl sm:text-4xl tracking-wide text-black flex items-center gap-2.5">
            <Trophy className="w-6 h-6 text-amber-600" />
            <span>CRICKET OFFICIAL RANKINGS</span>
          </h1>
        </div>
        <span className="md-tag md-tag-gold font-mono">
          {fullRankings[activeKey] ? `${rows.length} RANKED` : `TOP ${rows.length}`}
        </span>
      </div>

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
        <div className="flex items-center gap-2.5 flex-wrap">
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
      </div>

      {/* Rankings Table */}
      <div className="md-panel overflow-x-auto">
        {loading && !rows.length ? (
          <div className="p-12 text-center text-xs font-mono text-neutral-500">Loading rankings intelligence…</div>
        ) : !rows.length ? (
          <div className="p-12 text-center text-xs font-mono text-neutral-500">No rankings found for this selection.</div>
        ) : (
          <table className="w-full text-left text-xs font-hud">
            <thead className="bg-neutral-50 text-neutral-500 font-mono text-[11px] uppercase tracking-wider border-b border-neutral-200">
              <tr>
                <th className="p-3 w-14 text-center">#</th>
                <th className="p-3">{isPlayer ? 'Player' : 'Team'}</th>
                <th className="p-3 text-right font-bold text-black">Rating</th>
                {hasPoints && <th className="p-3 text-right">Points</th>}
                {hasMatches && <th className="p-3 text-right">Matches</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200">
              {rows.map((r, i) => {
                const isTop1 = r.rank === 1 || r.rank === '1';
                const isTop2 = r.rank === 2 || r.rank === '2';
                const isTop3 = r.rank === 3 || r.rank === '3';
                return (
                  <tr key={i} className="hover:bg-neutral-50 transition-colors">
                    <td className="p-3 text-center font-mono font-bold">
                      {isTop1 ? (
                        <span className="md-tag md-tag-gold text-[11px] px-2">#1</span>
                      ) : isTop2 ? (
                        <span className="md-tag md-tag-cyan text-[11px] px-2">#2</span>
                      ) : isTop3 ? (
                        <span className="md-tag bg-[#ff8a1f]/20 text-[#ff8a1f] border border-[#ff8a1f]/40 text-[11px] px-2">#3</span>
                      ) : (
                        <span className="text-neutral-500">#{r.rank}</span>
                      )}
                    </td>
                    <td className="p-3">
                      {isPlayer ? (
                        <div className="flex items-center gap-3">
                          {r.player?.key ? (
                            <Link
                              to={`/player/${encodeURIComponent(r.player.key)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="transition-transform hover:scale-105"
                              title={`View ${r.player.name}'s profile`}
                            >
                              <PlayerJersey player={r.player} team={r.team} />
                            </Link>
                          ) : (
                            <PlayerJersey player={r.player} team={r.team} />
                          )}
                          <div>
                            {r.player?.key ? (
                              <Link
                                to={`/player/${encodeURIComponent(r.player.key)}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="font-bold text-sm text-black hover:text-sky-600 transition-colors"
                              >
                                {r.player?.name}
                              </Link>
                            ) : (
                              <div className="font-bold text-sm text-black">{r.player?.name}</div>
                            )}
                            {r.team && (
                              <div className="text-[11px] font-mono text-neutral-500 uppercase">{r.team.shortName || r.team.name}</div>
                            )}
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2.5">
                          <Flag src={r.team?.flag} name={r.team?.name} size="w-6 h-6" />
                          <span className="font-bold text-sm text-black">{r.team?.name}</span>
                        </div>
                      )}
                    </td>
                    <td className="p-3 text-right font-mono font-bold text-base text-sky-600">
                      {r.rating ?? '–'}
                    </td>
                    {hasPoints && (
                      <td className="p-3 text-right font-mono text-neutral-800">
                        {r.points ?? '–'}
                      </td>
                    )}
                    {hasMatches && (
                      <td className="p-3 text-right font-mono text-neutral-500">
                        {r.matches ?? '–'}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}