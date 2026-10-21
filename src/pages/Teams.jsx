import React, { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import Flag from '../components/Flag';
import PlayerJersey, { Shirt } from '../components/JerseyAvatar';

export default function Teams() {
  const [teams, setTeams] = useState([]);
  const [selectedKey, setSelectedKey] = useState(null);
  const [detail, setDetail] = useState(null);
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetch('https://cricdate-bnd.onrender.com/api/teams')
      .then((res) => res.json())
      .then((d) => {
        setTeams(d.teams || []);
        if (d.teams?.length) setSelectedKey(d.teams[0].key);
      });
  }, []);

  useEffect(() => {
    if (!selectedKey) return;
    fetch(`https://cricdate-bnd.onrender.com/api/teams/${selectedKey}`)
      .then((res) => res.json())
      .then(setDetail);
  }, [selectedKey]);

  const filtered = teams.filter((t) => (t.name || '').toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
      <div className="md:col-span-4 space-y-2">
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-neutral-400" />
          <input
            type="search"
            placeholder="Search teams..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full h-8 pl-8 pr-2.5 text-xs bg-transparent border border-neutral-200 dark:border-neutral-800 rounded-md focus:outline-none focus:ring-1 focus:ring-neutral-400"
          />
        </div>
        <div className="max-h-[70vh] overflow-y-auto space-y-1">
          {filtered.map((t) => (
            <button
              key={t.key}
              onClick={() => setSelectedKey(t.key)}
              className={`w-full flex items-center justify-between p-2 rounded-md text-xs transition-colors ${
                selectedKey === t.key
                  ? 'bg-neutral-100 dark:bg-neutral-800 font-semibold'
                  : 'hover:bg-neutral-50 dark:hover:bg-neutral-900 text-neutral-600 dark:text-neutral-400'
              }`}
            >
              <div className="flex items-center gap-2">
                <Flag src={t.flag} name={t.name} size="w-4 h-4" />
                <span>{t.name}</span>
              </div>
              <span className="font-mono text-[10px] text-neutral-400">{t.shortName}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="md:col-span-8 p-5 border border-neutral-200 dark:border-neutral-800 rounded-lg bg-white dark:bg-black">
        {detail ? (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Flag src={detail.team.flag} name={detail.team.name} size="w-10 h-10" />
                <div>
                  <h2 className="text-base font-semibold">{detail.team.name}</h2>
                  <p className="text-xs text-neutral-500 font-mono">
                    {detail.bio?.activeFrom ? `${detail.bio.activeFrom} – ${detail.bio.activeTill || 'Present'}` : ''}
                  </p>
                </div>
              </div>
              <Shirt teamKey={detail.team.key} code={detail.team.shortName} extra="solo lg" />
            </div>

            {/* Bio */}
            {detail.bio?.paragraphs?.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-xs font-semibold text-neutral-400 uppercase tracking-wider">About</h4>
                {detail.bio.paragraphs.map((p, idx) => (
                  <p key={idx} className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                    {p}
                  </p>
                ))}
              </div>
            )}

            {/* Season Stats Cards */}
            {detail.stats?.length > 0 && (
              <div>
                <h4 className="text-xs font-semibold text-neutral-400 uppercase tracking-wider mb-2">Season Stats</h4>
                {detail.stats.map((st, idx) => (
                  <div key={idx} className="mb-4">
                    <div className="flex justify-between items-center text-xs mb-2">
                      <span className="font-medium">{st.seriesName || 'Series'}</span>
                      {st.summary && (
                        <span className="text-neutral-500 font-mono text-[11px]">
                          P: {st.summary.played} | W: {st.summary.won} | L: {st.summary.lost}
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {st.items.map((it, itIdx) => (
                        <div key={itIdx} className="p-2 border border-neutral-200 dark:border-neutral-800 rounded text-xs">
                          <span className="text-neutral-400 text-[10px] block">{it.label}</span>
                          <span className="font-mono text-sm font-semibold">{it.value}</span>
                          <span className="truncate block font-medium mt-0.5">{it.player.name}</span>
                          {it.extra && <span className="text-[10px] text-neutral-500 block">{it.extra}</span>}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Squad List with Head & Jersey Composites */}
            <div>
              <h4 className="text-xs font-semibold text-neutral-400 uppercase tracking-wider mb-2">
                Squad {detail.squadSeries ? `· ${detail.squadSeries}` : ''}
              </h4>
              <div className="border border-neutral-200 dark:border-neutral-800 rounded-lg overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-neutral-50 dark:bg-neutral-900 text-neutral-400 border-b border-neutral-200 dark:border-neutral-800">
                    <tr>
                      <th className="p-2">Player</th>
                      <th className="p-2">Role</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
                    {detail.squad?.map((s, idx) => (
                      <tr key={idx}>
                        <td className="p-2 flex items-center gap-3">
                          <PlayerJersey player={s.player} team={detail.team} />
                          <div>
                            <span className="font-medium">{s.player.name}</span>
                            {s.captain && (
                              <span className="ml-2 px-1.5 py-0.5 text-[10px] rounded bg-neutral-200 dark:bg-neutral-800">
                                Captain
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="p-2 text-neutral-500">{s.roleLabel}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-xs text-neutral-400">Select a team to view profile.</div>
        )}
      </div>
    </div>
  );
}