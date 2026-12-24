import React, { useEffect, useState, useRef } from 'react';
import { BarChart3, ChevronLeft, ChevronRight } from 'lucide-react';
import SegmentControl from '../components/SegmentControl';
import Flag from '../components/Flag';
import PlayerJersey from '../components/JerseyAvatar';
import { apiUrl } from '../config/api';
import { applySeo } from '../utils/seo';

const BAT_COLS = [
  ['mat', 'Mat'], ['inns', 'Inns'], ['runs', 'Runs'], ['hs', 'HS'],
  ['avg', 'Avg'], ['sr', 'SR'], ['hundreds', '100s'], ['fifties', '50s'],
  ['fours', '4s'], ['sixes', '6s']
];

const BOWL_COLS = [
  ['mat', 'Mat'], ['inns', 'Inns'], ['wickets', 'Wkts'],
  ['maidens', 'Mdns'], ['fiveWickets', '5W'], ['tenWickets', '10W'],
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

  useEffect(() => {
    const activeT = tournaments.find((x) => x.id === tid)?.name || 'Tournament';
    applySeo({
      title: `Cricdate | ${activeT} Stats & Records`,
      description: `Explore ${activeT} batting and bowling records, most runs, most sixes, and most wickets on CricDate.`,
      path: '/stats',
    });
  }, [tid, tournaments]);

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
    fetch(apiUrl('/api/stats/tournaments'))
      .then(res => res.json())
      .then(d => {
        if (d.tournaments?.length) setTournaments(d.tournaments);
      })
      .catch(() => {
        fetch('/api/stats/tournaments')
          .then(res => res.json())
          .then(d => {
            if (d.tournaments?.length) setTournaments(d.tournaments);
          })
          .catch(() => {});
      });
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
      venue: '-1',
      team: '-1',
      page
    });
    if (fetchMeta) q.set('meta', '1');

    fetch(apiUrl(`/api/stats?${q.toString()}`))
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
    <div className="space-y-6 md-rise">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-neutral-200">
        <div>
          <span className="md-label">TOURNAMENT ARCHIVES</span>
          <h1 className="font-display text-3xl sm:text-4xl tracking-wide text-black flex items-center gap-2.5">
            <BarChart3 className="w-6 h-6 text-sky-600" />
            <span>CRICKET STATS & RECORDS</span>
          </h1>
        </div>
        <span className="md-tag md-tag-cyan font-mono">
          PAGE {page}
        </span>
      </div>

      {/* Quick World Cup & Major Tournament Presets */}
      <div className="flex flex-wrap items-center gap-2">
        {tournaments.filter(t => t.group !== 'more').map((t) => {
          const active = tid === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTid(t.id);
                setTournament(t.tournament || 0);
                setSeries(t.series || 5);
                setFormat(t.format ?? -1);
                setSeason('-1');
                setPage(1);
                setSortKey(null);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                active
                  ? 'bg-black text-white border-black dark:bg-white dark:text-black dark:border-white'
                  : 'bg-neutral-50 text-neutral-700 border-neutral-200 hover:bg-neutral-100 dark:bg-zinc-900 dark:text-zinc-300 dark:border-zinc-700'
              }`}
            >
              {t.name}
            </button>
          );
        })}
      </div>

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
          className="h-9 px-3 text-xs bg-white text-black border border-neutral-200 rounded-lg focus:outline-none focus:border-black font-hud font-bold uppercase tracking-wider"
        >
          <optgroup label="Main Tournaments" className="bg-white">
            {tournaments.filter(t => t.group !== 'more').map(t => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </optgroup>
          {tournaments.some(t => t.group === 'more') && (
            <optgroup label="More Tournaments" className="bg-white">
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
          className="h-9 px-3 text-xs bg-white text-black border border-neutral-200 rounded-lg disabled:opacity-40 focus:outline-none focus:border-black font-hud font-bold uppercase tracking-wider"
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
      <div className="md-panel overflow-x-auto">
        {loading && !data ? (
          <div className="p-12 text-center text-xs font-mono text-neutral-500">Analyzing statistical database…</div>
        ) : rows.length === 0 ? (
          <div className="p-12 text-center text-xs font-mono text-neutral-500">No stats found for this selection.</div>
        ) : (
          <table className="w-full text-left text-xs font-hud">
            <thead className="bg-neutral-50 text-neutral-500 font-mono text-[11px] uppercase tracking-wider border-b border-neutral-200 select-none">
              <tr>
                <th className="p-3 w-12 text-right cursor-pointer" onClick={() => handleSort('rank')}>
                  # {sortKey === 'rank' ? (sortDir === 'desc' ? '↓' : '↑') : ''}
                </th>
                <th className="p-3 cursor-pointer min-w-[200px]" onClick={() => handleSort('player')}>
                  Player {sortKey === 'player' ? (sortDir === 'desc' ? '↓' : '↑') : ''}
                </th>
                <th className="p-3 cursor-pointer min-w-[120px]" onClick={() => handleSort('team')}>
                  Team {sortKey === 'team' ? (sortDir === 'desc' ? '↓' : '↑') : ''}
                </th>
                {cols.map(([k, label]) => (
                  <th key={k} className="p-3 text-right cursor-pointer" onClick={() => handleSort(k)}>
                    {label} {sortKey === k ? (sortDir === 'desc' ? '↓' : '↑') : ''}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200">
              {rows.map(r => (
                <tr key={r.rank} className="hover:bg-neutral-50 transition-colors">
                  <td className="p-3 text-right font-mono text-neutral-500 font-bold">{r.rank}</td>
                  <td className="p-3">
                    <div className="flex items-center gap-2.5">
                      <PlayerJersey player={r.player} team={r.team} />
                      <span className="font-bold text-sm text-black">{r.player?.name}</span>
                    </div>
                  </td>
                  <td className="p-3">
                    {r.team ? (
                      <div className="flex items-center gap-2">
                        <Flag src={r.team.flag} name={r.team.name} size="w-4 h-4" />
                        <span className="font-mono text-xs text-neutral-800">{r.team.shortName || r.team.name}</span>
                      </div>
                    ) : '–'}
                  </td>
                  {cols.map(([k]) => (
                    <td
                      key={k}
                      className={`p-3 text-right font-mono text-xs ${
                        k === boldKey ? 'font-bold text-sm text-sky-600' : 'text-neutral-800'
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
      <div className="flex justify-between items-center text-xs font-hud">
        <span className="text-neutral-500 font-mono">Page {page} · Click column headers to sort this page</span>
        <div className="flex items-center gap-2">
          <button
            disabled={page <= 1}
            onClick={() => { setPage(p => p - 1); setSortKey(null); }}
            className="md-btn md-btn-ghost text-xs py-1 px-3 disabled:opacity-30"
          >
            <ChevronLeft className="w-3.5 h-3.5 mr-1" /> Previous
          </button>
          <button
            disabled={!data?.hasMore}
            onClick={() => { setPage(p => p + 1); setSortKey(null); }}
            className="md-btn md-btn-ghost text-xs py-1 px-3 disabled:opacity-30"
          >
            Next <ChevronRight className="w-3.5 h-3.5 ml-1" />
          </button>
        </div>
      </div>
    </div>
  );
}