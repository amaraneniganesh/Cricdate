import React, { useEffect, useState, useRef } from 'react';
import SegmentControl from '../components/SegmentControl';
import Flag from '../components/Flag';
import PlayerJersey from '../components/JerseyAvatar';

const BAT_COLS = [
  ['mat', 'Mat'], ['inns', 'Inns'], ['runs', 'Runs'], ['hs', 'HS'],
  ['avg', 'Avg'], ['sr', 'SR'], ['hundreds', '100s'], ['fifties', '50s'],
  ['fours', '4s'], ['sixes', '6s']
];

const BOWL_COLS = [
  ['mat', 'Mat'], ['inns', 'Inns'], ['wickets', 'Wkts'],
  ['avg', 'Avg'], ['econ', 'Econ'], ['sr', 'SR']
];

const FORMAT_NAMES = { 1: 'ODI', 2: 'T20', 3: 'Test' };

export default function Stats() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  // Stats query state
  const [cat, setCat] = useState('runs');
  const [format, setFormat] = useState(2);
  const [tid, setTid] = useState('s5');
  const [tournament, setTournament] = useState(0);
  const [series, setSeries] = useState(5);
  const [season, setSeason] = useState('-1');
  const [page, setPage] = useState(1);

  // Meta dropdowns
  const [tournaments, setTournaments] = useState([
    { id: 's5', tournament: 0, series: 5, name: 'IPL', format: 2, group: 'main' },
    { id: 't1', tournament: 1, series: null, name: 'T20 World Cup', format: 2, group: 'main' },
    { id: 't2', tournament: 2, series: null, name: 'ODI World Cup (men)', format: 1, group: 'main' },
    { id: 't6', tournament: 6, series: null, name: 'Asia Cup', format: -1, group: 'main' },
    { id: 't9', tournament: 9, series: null, name: 'Champions Trophy', format: 1, group: 'main' },
  ]);
  const [seasons, setSeasons] = useState([]);

  // Client-side table sort
  const [sortKey, setSortKey] = useState(null);
  const [sortDir, setSortDir] = useState('desc');
  const reqCount = useRef(0);

  // Load tournament list on mount
  useEffect(() => {
    fetch('/api/stats/tournaments')
      .then(res => res.json())
      .then(d => {
        if (d.tournaments?.length) setTournaments(d.tournaments);
      })
      .catch(() => {});
  }, []);

  const loadStats = (fetchMeta = false) => {
    const curReq = ++reqCount.current;
    setLoading(true);

    const q = new URLSearchParams({
      cat,
      format,
      tournament,
      series,
      season,
      page
    });
    if (fetchMeta) q.set('meta', '1');

    fetch(`https://cricdate-bnd.onrender.com/api/stats?${q.toString()}`)
      .then(res => res.json())
      .then(d => {
        if (curReq !== reqCount.current) return;
        if (fetchMeta && d.seasons) {
          setSeasons(d.seasons);
        }
        setData(d);
        setLoading(false);
      })
      .catch(() => {
        if (curReq === reqCount.current) setLoading(false);
      });
  };

  // When filters change, request new data
  useEffect(() => {
    loadStats(true);
  }, [cat, format, tid, season, page]);

  const handleTournamentChange = (e) => {
    const chosenId = e.target.value;
    const t = tournaments.find(x => x.id === chosenId);
    if (!t) return;
    setTid(t.id);
    setTournament(t.tournament || 0);
    setSeries(t.series || 5);
    setFormat(t.format ?? -1);
    setSeason('-1');
    setPage(1);
    setSortKey(null);
  };

  const handleSeasonChange = (e) => {
    const newSeason = e.target.value;
    setSeason(newSeason);
    const opt = e.target.selectedOptions?.[0];
    if (opt?.dataset?.fmt) {
      setFormat(parseInt(opt.dataset.fmt, 10));
    }
    setPage(1);
    setSortKey(null);
  };

  const handleSort = (key) => {
    if (sortKey === key) {
      setSortDir(sortDir === 'desc' ? 'asc' : 'desc');
    } else {
      setSortKey(key);
      setSortDir(key === 'player' || key === 'team' ? 'asc' : 'desc');
    }
  };

  // Sorted rows calculation
  const getSortedRows = () => {
    if (!data?.rows) return [];
    if (!sortKey) return data.rows;

    const dir = sortDir === 'desc' ? -1 : 1;
    return [...data.rows].sort((a, b) => {
      let x = a[sortKey];
      let y = b[sortKey];

      if (sortKey === 'player') {
        x = a.player?.name || '';
        y = b.player?.name || '';
      } else if (sortKey === 'team') {
        x = a.team?.shortName || a.team?.name || '';
        y = b.team?.shortName || b.team?.name || '';
      } else {
        x = parseFloat(x);
        y = parseFloat(y);
        x = isNaN(x) ? -Infinity : x;
        y = isNaN(y) ? -Infinity : y;
      }

      if (x === y) return 0;
      if (typeof x === 'string') return x.localeCompare(y) * dir;
      return (x - y) * dir;
    });
  };

  const cols = data?.kind === 'bowling' ? BOWL_COLS : BAT_COLS;
  const boldKey = cat === 'sixes' ? 'sixes' : cat === 'wickets' ? 'wickets' : 'runs';
  const rows = getSortedRows();

  return (
    <div className="space-y-4">
      {/* Toolbar / Selectors */}
      <div className="flex flex-wrap items-center gap-3">
        <SegmentControl
          value={cat}
          onChange={(v) => { setCat(v); setPage(1); setSortKey(null); }}
          options={[
            { label: 'Most Runs', value: 'runs' },
            { label: 'Most Sixes', value: 'sixes' },
            { label: 'Most Wickets', value: 'wickets' },
          ]}
        />

        <SegmentControl
          value={format}
          onChange={(v) => { setFormat(Number(v)); setSeason('-1'); setPage(1); setSortKey(null); }}
          options={[
            { label: 'All', value: -1 },
            { label: 'T20', value: 2 },
            { label: 'ODI', value: 1 },
            { label: 'Test', value: 3 },
          ]}
        />

        <select
          value={tid}
          onChange={handleTournamentChange}
          className="h-8 px-2.5 text-xs bg-white dark:bg-black border border-neutral-200 dark:border-neutral-800 rounded-md focus:outline-none focus:ring-1 focus:ring-neutral-400"
        >
          <optgroup label="Main Tournaments">
            {tournaments.filter(t => t.group !== 'more').map(t => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </optgroup>
          {tournaments.some(t => t.group === 'more') && (
            <optgroup label="More">
              {tournaments.filter(t => t.group === 'more').map(t => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </optgroup>
          )}
        </select>

        <select
          value={season}
          disabled={seasons.length === 0}
          onChange={handleSeasonChange}
          className="h-8 px-2.5 text-xs bg-white dark:bg-black border border-neutral-200 dark:border-neutral-800 rounded-md disabled:opacity-40 focus:outline-none focus:ring-1 focus:ring-neutral-400"
        >
          <option value="-1">All seasons</option>
          {seasons.map(s => (
            <option key={s.key} value={s.key} data-fmt={s.format ?? ''}>
              {s.year}{s.format && FORMAT_NAMES[s.format] ? ` · ${FORMAT_NAMES[s.format]}` : ''}
            </option>
          ))}
        </select>
      </div>

      {/* Stats Table */}
      <div className="border border-neutral-200 dark:border-neutral-800 rounded-lg overflow-x-auto bg-white dark:bg-black">
        {loading && !data ? (
          <div className="p-8 text-center text-xs text-neutral-500">Loading stats…</div>
        ) : rows.length === 0 ? (
          <div className="p-8 text-center text-xs text-neutral-500">No stats found for this selection.</div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="bg-neutral-50 dark:bg-neutral-900 text-neutral-400 border-b border-neutral-200 dark:border-neutral-800 select-none">
              <tr>
                <th className="p-2.5 w-10 text-right cursor-pointer" onClick={() => handleSort('rank')}>
                  # {sortKey === 'rank' ? (sortDir === 'desc' ? '↓' : '↑') : ''}
                </th>
                <th className="p-2.5 cursor-pointer min-w-[200px]" onClick={() => handleSort('player')}>
                  Player {sortKey === 'player' ? (sortDir === 'desc' ? '↓' : '↑') : ''}
                </th>
                <th className="p-2.5 cursor-pointer min-w-[120px]" onClick={() => handleSort('team')}>
                  Team {sortKey === 'team' ? (sortDir === 'desc' ? '↓' : '↑') : ''}
                </th>
                {cols.map(([k, label]) => (
                  <th key={k} className="p-2.5 text-right cursor-pointer" onClick={() => handleSort(k)}>
                    {label} {sortKey === k ? (sortDir === 'desc' ? '↓' : '↑') : ''}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
              {rows.map(r => (
                <tr key={r.rank}>
                  <td className="p-2.5 text-right font-mono text-neutral-400">{r.rank}</td>
                  <td className="p-2.5">
                    <div className="flex items-center gap-2">
                      <PlayerJersey player={r.player} team={r.team} />
                      <span className="font-medium text-neutral-800 dark:text-neutral-200">{r.player?.name}</span>
                    </div>
                  </td>
                  <td className="p-2.5">
                    {r.team ? (
                      <div className="flex items-center gap-2">
                        <Flag src={r.team.flag} name={r.team.name} size="w-4 h-4" />
                        <span className="text-neutral-600 dark:text-neutral-300">{r.team.shortName || r.team.name}</span>
                      </div>
                    ) : '–'}
                  </td>
                  {cols.map(([k]) => (
                    <td
                      key={k}
                      className={`p-2.5 text-right font-mono ${
                        k === boldKey ? 'font-semibold text-neutral-900 dark:text-neutral-100' : 'text-neutral-600 dark:text-neutral-400'
                      }`}
                    >
                      {r[k] ?? '–'}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Pager */}
      <div className="flex justify-between items-center text-xs">
        <span className="text-neutral-500 font-mono">Page {page} · click column headers to sort this page</span>
        <div className="space-x-2">
          <button
            disabled={page <= 1}
            onClick={() => { setPage(p => p - 1); setSortKey(null); }}
            className="px-3 py-1 border border-neutral-200 dark:border-neutral-800 rounded-md disabled:opacity-30 hover:bg-neutral-50 dark:hover:bg-neutral-900"
          >
            Previous
          </button>
          <button
            disabled={!data?.hasMore}
            onClick={() => { setPage(p => p + 1); setSortKey(null); }}
            className="px-3 py-1 border border-neutral-200 dark:border-neutral-800 rounded-md disabled:opacity-30 hover:bg-neutral-50 dark:hover:bg-neutral-900"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}