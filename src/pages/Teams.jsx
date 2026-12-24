import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Trophy,
  Calendar,
  Users,
  Award,
  Shield,
  ChevronRight,
  Flame,
  Info,
  MapPin,
  X,
  Activity,
  Layers,
} from 'lucide-react';
import Flag from '../components/Flag';
import PlayerJersey, { Shirt } from '../components/JerseyAvatar';
import { apiUrl } from '../config/api';
import { applySeo } from '../utils/seo';

function RecordCard({ label, value, player, icon: Icon }) {
  if (!value && value !== 0) return null;
  return (
    <div className="md-card p-3.5 flex items-start gap-3">
      <div className="p-2 rounded-lg bg-sky-50 text-sky-600 flex-none">
        <Icon className="w-4 h-4" />
      </div>
      <div className="min-w-0 flex-1">
        <span className="text-[10px] uppercase font-mono font-semibold text-neutral-500 tracking-wider block">
          {label}
        </span>
        <span className="text-base font-bold font-mono text-sky-600 block mt-0.5">
          {value}
        </span>
        {player?.name && (
          player.key ? (
            <Link
              to={`/player/${encodeURIComponent(player.key)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-hud font-bold text-black hover:text-sky-600 hover:underline truncate block mt-0.5"
            >
              {player.name}
            </Link>
          ) : (
            <span className="text-xs font-hud font-bold text-neutral-800 truncate block mt-0.5">
              {player.name}
            </span>
          )
        )}
      </div>
    </div>
  );
}

export default function Teams() {
  const [teams, setTeams] = useState([]);
  const [groupedTeams, setGroupedTeams] = useState(null);
  const [selectedKey, setSelectedKey] = useState(null);
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const [activeTab, setActiveTab] = useState('overview');
  const [selectedRecordFormat, setSelectedRecordFormat] = useState('all');

  useEffect(() => {
    if (detail?.name) {
      applySeo({
        title: `Cricdate | ${detail.name} Cricket Team — Matches, Squad, Records & Stats`,
        description: `Follow ${detail.name} cricket team fixtures, recent results, current squad, and format-wise records on CricDate.`,
        keywords: `${detail.name} cricket, ${detail.name} squad, ${detail.name} matches, ${detail.name} stats`,
        path: '/teams',
        jsonLd: {
          '@context': 'https://schema.org',
          '@type': 'SportsTeam',
          name: detail.name,
          sport: 'Cricket',
          url: 'https://cricdate.pages.dev/teams',
        },
      });
    } else {
      applySeo({
        title: 'Cricdate | Teams',
        description: 'Explore international and domestic cricket teams, squads, match schedules, and team records on CricDate.',
        path: '/teams',
      });
    }
  }, [detail]);

  // Fetch teams list
  useEffect(() => {
    let isMounted = true;
    const fetchTeamsList = async () => {
      try {
        const res = await fetch(apiUrl('/api/teams'));
        if (res.ok) {
          const d = await res.json();
          if (!isMounted) return;
          setTeams(d.teams || []);
          setGroupedTeams(d.grouped || null);
          if (d.teams?.length) setSelectedKey((prev) => prev || d.teams[0].key);
          return;
        }
      } catch {}

      try {
        const res = await fetch('/api/teams');
        if (res.ok) {
          const d = await res.json();
          if (!isMounted) return;
          setTeams(d.teams || []);
          setGroupedTeams(d.grouped || null);
          if (d.teams?.length) setSelectedKey((prev) => prev || d.teams[0].key);
        }
      } catch (e) {
        console.error(e);
      }
    };
    fetchTeamsList();
    return () => {
      isMounted = false;
    };
  }, []);

  // Fetch team details on key change
  useEffect(() => {
    if (!selectedKey) return;
    let isMounted = true;
    setLoading(true);

    const fetchDetail = async () => {
      try {
        const res = await fetch(apiUrl(`/api/teams/${encodeURIComponent(selectedKey)}`));
        if (res.ok) {
          const d = await res.json();
          if (!isMounted) return;
          setDetail(d);
          if (d.records?.length && !d.records.some((r) => r.formatKey === selectedRecordFormat)) {
            setSelectedRecordFormat(d.records[0].formatKey);
          }
          setLoading(false);
          return;
        }
      } catch {}

      try {
        const res = await fetch(`/api/teams/${encodeURIComponent(selectedKey)}`);
        if (res.ok) {
          const d = await res.json();
          if (!isMounted) return;
          setDetail(d);
          if (d.records?.length && !d.records.some((r) => r.formatKey === selectedRecordFormat)) {
            setSelectedRecordFormat(d.records[0].formatKey);
          }
        }
      } catch (e) {
        console.error(e);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchDetail();
    return () => {
      isMounted = false;
    };
  }, [selectedKey]);

  // Categories available for filtering
  const categories = ['All', 'International', 'IPL', 'Leagues & Domestic', 'Other'];

  const filteredTeams = teams.filter((t) => {
    const matchesSearch =
      (t.name || '').toLowerCase().includes(search.toLowerCase()) ||
      (t.shortName || '').toLowerCase().includes(search.toLowerCase());
    if (!matchesSearch) return false;
    if (activeCategory === 'All') return true;
    return t.category === activeCategory;
  });

  const activeRecord = detail?.records?.find((r) => r.formatKey === selectedRecordFormat) || detail?.records?.[0];

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start md-rise">
      {/* Left Sidebar: Search, Categories, and Team Directory */}
      <div className="md:col-span-4 space-y-3">
        {/* Search Input */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-3 top-3 text-neutral-500" />
          <input
            type="search"
            placeholder="Search teams or code..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full h-9 pl-9 pr-8 text-xs bg-neutral-50 text-black placeholder-neutral-400 border border-neutral-200 rounded-lg focus:outline-none focus:border-black font-hud"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-2.5 top-2.5 text-neutral-500 hover:text-black"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Category Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-[11px]">
          {categories.map((cat) => {
            const isActive = activeCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`px-3 py-1 rounded-md whitespace-nowrap transition-colors font-hud font-bold uppercase tracking-wider ${
                  isActive
                    ? 'bg-black text-white shadow-xs'
                    : 'bg-neutral-50 border border-neutral-200 text-neutral-500 hover:text-black hover:bg-neutral-50'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Teams List */}
        <div className="max-h-[75vh] overflow-y-auto space-y-1 pr-1 border border-neutral-200 rounded-xl p-1.5 bg-white backdrop-blur-md">
          {filteredTeams.length > 0 ? (
            filteredTeams.map((t) => {
              const isSelected = selectedKey === t.key;
              return (
                <button
                  key={t.key}
                  onClick={() => setSelectedKey(t.key)}
                  className={`w-full flex items-center justify-between p-2.5 rounded-lg text-xs transition-colors text-left font-hud ${
                    isSelected
                      ? 'bg-neutral-100 dark:bg-zinc-800 text-black dark:text-white font-bold border-l-2 border-red-600'
                      : 'hover:bg-neutral-50 text-neutral-800'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Flag src={t.flag} name={t.name} size="w-5 h-5" />
                    <span className="truncate">{t.name}</span>
                  </div>
                  <span
                    className={`font-mono text-[10px] px-1.5 py-0.5 rounded flex-none ${
                      isSelected
                        ? 'bg-[#ff2b4a]/30 text-white font-bold'
                        : 'bg-neutral-50 text-neutral-500'
                    }`}
                  >
                    {t.shortName}
                  </span>
                </button>
              );
            })
          ) : (
            <div className="p-6 text-center text-xs font-mono text-neutral-500">
              No teams match your filter.
            </div>
          )}
        </div>
      </div>

      {/* Right Main Detail Display */}
      <div className="md:col-span-8 p-5 sm:p-7 md-panel shadow-xs">
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center space-y-3">
            <div className="w-8 h-8 border-2 border-black border-t-transparent rounded-full animate-spin" />
            <span className="text-xs font-mono text-neutral-500">Loading team intelligence profile...</span>
          </div>
        ) : detail ? (
          <div className="space-y-6">
            {/* Team Banner / Hero Header */}
            <div className="border-b border-neutral-200 pb-5">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="p-1 rounded-full border border-neutral-200 bg-neutral-50">
                    <Flag src={detail.team.flag} name={detail.team.name} size="w-12 h-12 sm:w-14 sm:h-14" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2.5">
                      <h1 className="font-display text-2xl sm:text-4xl tracking-wide text-black">
                        {detail.team.name}
                      </h1>
                      <span className="md-tag md-tag-cyan font-mono text-xs">
                        {detail.team.shortName}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-neutral-500 font-mono">
                      {detail.bio?.board && (
                        <span className="font-bold text-neutral-800">
                          {detail.bio.board}
                        </span>
                      )}
                      {detail.bio?.board && detail.bio?.activeFrom && <span>·</span>}
                      {detail.bio?.activeFrom && (
                        <span>
                          {detail.bio.activeFrom} – {detail.bio.activeTill || 'Present'}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex-none">
                  <Shirt teamKey={detail.team.key} code={detail.team.shortName} extra="solo lg" />
                </div>
              </div>

              {/* Format Captains Chips */}
              {detail.captains && (detail.captains.odi || detail.captains.t20 || detail.captains.test) && (
                <div className="flex flex-wrap items-center gap-2 mt-4 pt-3 border-t border-neutral-200">
                  <span className="text-[10px] font-mono uppercase font-bold tracking-wider text-neutral-500">
                    Captains:
                  </span>
                  {detail.captains.odi && (
                    <Link
                      to={`/player/${encodeURIComponent(detail.captains.odi.key)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="md-tag md-tag-gold text-xs font-hud font-bold flex items-center gap-1.5"
                    >
                      <span className="font-mono">ODI</span>
                      <span>·</span>
                      <span className="hover:underline">{detail.captains.odi.name}</span>
                    </Link>
                  )}
                  {detail.captains.t20 && (
                    <Link
                      to={`/player/${encodeURIComponent(detail.captains.t20.key)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="md-tag md-tag-cyan text-xs font-hud font-bold flex items-center gap-1.5"
                    >
                      <span className="font-mono">T20I</span>
                      <span>·</span>
                      <span className="hover:underline">{detail.captains.t20.name}</span>
                    </Link>
                  )}
                  {detail.captains.test && (
                    <Link
                      to={`/player/${encodeURIComponent(detail.captains.test.key)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="md-tag md-tag-mute text-xs font-hud font-bold flex items-center gap-1.5 text-white"
                    >
                      <span className="font-mono text-amber-600">TEST</span>
                      <span>·</span>
                      <span className="hover:underline">{detail.captains.test.name}</span>
                    </Link>
                  )}
                </div>
              )}

              {/* ICC Rankings Badges */}
              {detail.rankings && detail.rankings.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 mt-2">
                  <span className="text-[10px] font-mono uppercase font-bold tracking-wider text-neutral-500">
                    ICC Rank:
                  </span>
                  {detail.rankings.map((r, i) => (
                    <span
                      key={i}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded md-tag md-tag-cyan font-mono"
                    >
                      <Award className="w-3 h-3 text-[#001a20]" />
                      <span>#{r.rank} {r.formatName}</span>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Navigation Tabs */}
            <div className="flex items-center gap-2 border-b border-neutral-200 overflow-x-auto scrollbar-none pt-1">
              {[
                { id: 'overview', label: 'Overview', icon: Info },
                { id: 'matches', label: 'Matches & Series', icon: Calendar },
                { id: 'records', label: 'Records & Stats', icon: Activity },
                { id: 'squad', label: 'Squad', icon: Users },
              ].map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`md-tab ${isActive ? 'md-tab-active' : ''}`}
                  >
                    <span className="md-tab-inner">
                      <Icon className="w-3.5 h-3.5" />
                      <span>{tab.label}</span>
                    </span>
                  </button>
                );
              })}
            </div>

            {/* TAB CONTENT: 1. OVERVIEW */}
            {activeTab === 'overview' && (
              <div className="space-y-6">
                {/* FEATURED MATCHES SECTION (Exact layout from reference) */}
                {detail.featuredMatches && detail.featuredMatches.length > 0 && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                        Featured Matches
                      </h3>
                      <button
                        onClick={() => setActiveTab('matches')}
                        className="text-xs font-medium text-sky-600 dark:text-sky-400 hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <span>All Matches</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="space-y-2.5">
                      {detail.featuredMatches.slice(0, 5).map((m) => (
                        <Link
                          key={m.matchId}
                          to={`/matches/${encodeURIComponent(m.matchId)}`}
                          className="block p-3.5 sm:p-4 rounded-xl border border-neutral-200/90 dark:border-neutral-800/90 bg-white dark:bg-neutral-900/40 hover:border-neutral-300 dark:hover:border-neutral-700 hover:shadow-xs transition-all group"
                        >
                          {/* Match Header Subtitle */}
                          <div className="text-[11px] sm:text-xs text-neutral-400 dark:text-neutral-500 font-medium mb-2.5 truncate">
                            {m.title || `${m.format || 'Match'}, ${m.seriesName || ''}`}
                          </div>

                          <div className="flex items-center justify-between gap-4">
                            {/* Teams & Scores */}
                            <div className="space-y-2 flex-1 min-w-0">
                              {/* Team 1 */}
                              <div className="flex items-center gap-2.5">
                                <Flag src={m.team1?.flag} name={m.team1?.name} size="w-5 h-5" />
                                <div className="flex items-baseline gap-2 truncate">
                                  <span
                                    className={`text-xs sm:text-sm truncate ${
                                      m.winner === m.team1?.key
                                        ? 'font-bold text-neutral-900 dark:text-neutral-50'
                                        : 'font-medium text-neutral-700 dark:text-neutral-300'
                                    }`}
                                  >
                                    {m.s1
                                      ? (m.team1?.shortName || m.team1?.name || 'T1')
                                      : (m.team1?.name || m.team1?.shortName || 'T1')}
                                  </span>
                                  {m.s1 && (
                                    <span className="text-xs sm:text-sm font-bold text-neutral-900 dark:text-neutral-100 font-mono">
                                      {m.s1}
                                    </span>
                                  )}
                                  {m.o1 && (
                                    <span className="text-[11px] text-neutral-400 font-mono">
                                      {m.o1}
                                    </span>
                                  )}
                                </div>
                              </div>

                              {/* Team 2 */}
                              <div className="flex items-center gap-2.5">
                                <Flag src={m.team2?.flag} name={m.team2?.name} size="w-5 h-5" />
                                <div className="flex items-baseline gap-2 truncate">
                                  <span
                                    className={`text-xs sm:text-sm truncate ${
                                      m.winner === m.team2?.key
                                        ? 'font-bold text-neutral-900 dark:text-neutral-50'
                                        : 'font-medium text-neutral-700 dark:text-neutral-300'
                                    }`}
                                  >
                                    {m.s2
                                      ? (m.team2?.shortName || m.team2?.name || 'T2')
                                      : (m.team2?.name || m.team2?.shortName || 'T2')}
                                  </span>
                                  {m.s2 && (
                                    <span className="text-xs sm:text-sm font-bold text-neutral-900 dark:text-neutral-100 font-mono">
                                      {m.s2}
                                    </span>
                                  )}
                                  {m.o2 && (
                                    <span className="text-[11px] text-neutral-400 font-mono">
                                      {m.o2}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* Right Status / Date Column with Clean Vertical Divider */}
                            <div className="pl-4 sm:pl-6 border-l border-neutral-200 dark:border-neutral-800 text-right flex flex-col justify-center min-w-[120px] sm:min-w-[145px] flex-none">
                              {m.isUpcoming ? (
                                <>
                                  <span className="text-[11px] sm:text-xs text-neutral-400 dark:text-neutral-500 font-normal">
                                    {m.rightLabel || 'Match on'}
                                  </span>
                                  <span className="text-xs sm:text-sm font-bold text-neutral-900 dark:text-neutral-100">
                                    {m.rightSub || m.timeFormatted || m.date}
                                  </span>
                                </>
                              ) : (
                                <>
                                  <span className="text-xs sm:text-sm font-semibold text-sky-600 dark:text-sky-400">
                                    {m.rightLabel || m.result}
                                  </span>
                                  {m.rightSub && (
                                    <span className="text-[11px] sm:text-xs text-neutral-500 dark:text-neutral-400 font-normal">
                                      {m.rightSub}
                                    </span>
                                  )}
                                </>
                              )}
                            </div>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

                {/* About Paragraphs */}
                {detail.bio?.paragraphs?.length > 0 && (
                  <div className="space-y-2.5 pt-2">
                    <h3 className="text-xs font-semibold text-neutral-400 uppercase tracking-wider">
                      About {detail.team.name}
                    </h3>
                    <div className="space-y-2">
                      {detail.bio.paragraphs.map((p, idx) => (
                        <p
                          key={idx}
                          className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed"
                        >
                          {p}
                        </p>
                      ))}
                    </div>
                  </div>
                )}

                {/* Major Trophies & Championships */}
                {detail.trophies && detail.trophies.length > 0 && (
                  <div className="space-y-2.5 pt-2">
                    <div className="flex items-center gap-2">
                      <Trophy className="w-4 h-4 text-amber-500" />
                      <h3 className="text-xs font-semibold text-neutral-400 uppercase tracking-wider">
                        Championships & Trophies
                      </h3>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                      {detail.trophies.map((t, i) => (
                        <div
                          key={i}
                          className="p-3 rounded-xl border border-neutral-200/80 dark:border-neutral-800/80 bg-neutral-50/50 dark:bg-neutral-900/40 flex items-start gap-3"
                        >
                          <div className="p-2 rounded-lg bg-amber-500/10 text-amber-500 flex-none">
                            <Trophy className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <h4 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 truncate">
                              {t.seriesName}
                            </h4>
                            {t.captain && (
                              <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate mt-0.5">
                                Capt. {t.captain.name}
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Upcoming Tours & Series */}
                {detail.upcomingSeries && detail.upcomingSeries.length > 0 && (
                  <div className="space-y-2.5 pt-2">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-sky-500" />
                      <h3 className="text-xs font-semibold text-neutral-400 uppercase tracking-wider">
                        Upcoming Tours & Series
                      </h3>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {detail.upcomingSeries.map((u, i) => (
                        <div
                          key={i}
                          className="p-3 rounded-xl border border-neutral-200/80 dark:border-neutral-800/80 bg-neutral-50/50 dark:bg-neutral-900/40 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <h4 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 truncate">
                              {u.seriesName}
                            </h4>
                            <p className="text-[11px] text-neutral-400 font-mono mt-0.5">
                              {u.startDate
                                ? new Date(u.startDate).toLocaleDateString(undefined, {
                                    month: 'short',
                                    year: 'numeric',
                                  })
                                : 'Scheduled'}
                            </p>
                          </div>
                          <span className="text-[10px] uppercase font-semibold px-2 py-0.5 rounded bg-neutral-200/80 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 flex-none">
                            Tour
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB CONTENT: 2. MATCHES & SERIES */}
            {activeTab === 'matches' && (
              <div className="space-y-6">
                {detail.matchesBySeries && detail.matchesBySeries.length > 0 ? (
                  detail.matchesBySeries.map((grp) => (
                    <div key={grp.seriesKey} className="space-y-2.5">
                      <div className="flex items-center gap-2 border-b border-neutral-200 dark:border-neutral-800 pb-2">
                        <Trophy className="w-3.5 h-3.5 text-sky-500" />
                        <h3 className="text-xs font-bold text-neutral-800 dark:text-neutral-200">
                          {grp.seriesName}
                        </h3>
                        <span className="text-[10px] text-neutral-400 font-mono">
                          ({grp.matches.length} {grp.matches.length === 1 ? 'match' : 'matches'})
                        </span>
                      </div>

                      <div className="grid grid-cols-1 gap-2">
                        {grp.matches.map((m) => (
                          <Link
                            key={m.matchId}
                            to={`/matches/${encodeURIComponent(m.matchId)}`}
                            className="p-3.5 rounded-xl border border-neutral-200/80 dark:border-neutral-800/80 bg-white dark:bg-neutral-900/40 hover:border-neutral-300 dark:hover:border-neutral-700 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 group"
                          >
                            <div className="space-y-1.5 flex-1 min-w-0">
                              <div className="flex items-center gap-2 text-[11px] text-neutral-400">
                                <span className="font-semibold text-neutral-600 dark:text-neutral-300 font-mono">
                                  {m.matchNumber || m.format}
                                </span>
                                <span>·</span>
                                <span>{m.dateFormatted || m.date}</span>
                                {m.venue && (
                                  <>
                                    <span>·</span>
                                    <span className="truncate flex items-center gap-1">
                                      <MapPin className="w-3 h-3 flex-none" />
                                      {m.venue}
                                    </span>
                                  </>
                                )}
                              </div>

                              <div className="flex flex-col gap-1">
                                <div className="flex items-center justify-between text-xs">
                                  <div className="flex items-center gap-2">
                                    <Flag src={m.team1?.flag} name={m.team1?.name} size="w-4 h-4" />
                                    <span className={m.winner === m.team1?.key ? 'font-bold' : ''}>
                                      {m.team1?.name || m.team1?.shortName}
                                    </span>
                                  </div>
                                  {m.score1 && (
                                    <span className="font-mono font-semibold">{m.score1}</span>
                                  )}
                                </div>
                                <div className="flex items-center justify-between text-xs">
                                  <div className="flex items-center gap-2">
                                    <Flag src={m.team2?.flag} name={m.team2?.name} size="w-4 h-4" />
                                    <span className={m.winner === m.team2?.key ? 'font-bold' : ''}>
                                      {m.team2?.name || m.team2?.shortName}
                                    </span>
                                  </div>
                                  {m.score2 && (
                                    <span className="font-mono font-semibold">{m.score2}</span>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div className="sm:text-right border-t sm:border-t-0 sm:border-l border-neutral-100 dark:border-neutral-800/80 pt-2 sm:pt-0 sm:pl-4 flex-none sm:min-w-[130px]">
                              <span
                                className={`text-xs font-semibold block ${
                                  m.status === 'completed'
                                    ? 'text-sky-600 dark:text-sky-400'
                                    : 'text-neutral-500'
                                }`}
                              >
                                {m.result}
                              </span>
                            </div>
                          </Link>
                        ))}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="p-8 text-center text-xs text-neutral-400">
                    No tournament matches found.
                  </div>
                )}
              </div>
            )}

            {/* TAB CONTENT: 3. RECORDS & STATS */}
            {activeTab === 'records' && (
              <div className="space-y-6">
                {/* Format Filter Switcher */}
                <div className="flex items-center gap-2 border-b border-neutral-200 dark:border-neutral-800 pb-3">
                  {detail.records?.map((rec) => (
                    <button
                      key={rec.formatKey}
                      onClick={() => setSelectedRecordFormat(rec.formatKey)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                        selectedRecordFormat === rec.formatKey
                          ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900'
                          : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-200 dark:hover:bg-neutral-700'
                      }`}
                    >
                      {rec.formatLabel}
                    </button>
                  ))}
                </div>

                {activeRecord ? (
                  <div className="space-y-5">
                    {/* Match Win/Loss Summary */}
                    <div className="p-4 rounded-xl border border-neutral-200/90 dark:border-neutral-800/90 bg-neutral-50/60 dark:bg-neutral-900/40">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
                          {activeRecord.formatLabel} Overall Record
                        </h4>
                        <span className="text-xs font-mono font-bold text-sky-600 dark:text-sky-400">
                          Win Rate: {activeRecord.summary?.winPercent}%
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-3 text-center my-3">
                        <div className="p-2.5 rounded-lg bg-white dark:bg-neutral-800 border border-neutral-200/60 dark:border-neutral-700/60">
                          <span className="text-[10px] text-neutral-400 block font-medium uppercase">
                            Played
                          </span>
                          <span className="text-base font-bold font-mono">
                            {activeRecord.summary?.played}
                          </span>
                        </div>
                        <div className="p-2.5 rounded-lg bg-white dark:bg-neutral-800 border border-neutral-200/60 dark:border-neutral-700/60">
                          <span className="text-[10px] text-emerald-500 block font-medium uppercase">
                            Won
                          </span>
                          <span className="text-base font-bold font-mono text-emerald-600 dark:text-emerald-400">
                            {activeRecord.summary?.won}
                          </span>
                        </div>
                        <div className="p-2.5 rounded-lg bg-white dark:bg-neutral-800 border border-neutral-200/60 dark:border-neutral-700/60">
                          <span className="text-[10px] text-rose-500 block font-medium uppercase">
                            Lost
                          </span>
                          <span className="text-base font-bold font-mono text-rose-600 dark:text-rose-400">
                            {activeRecord.summary?.lost}
                          </span>
                        </div>
                      </div>

                      {/* Ratio Progress Bar */}
                      {activeRecord.summary?.played > 0 && (
                        <div className="w-full h-2 rounded-full bg-rose-200 dark:bg-rose-950 overflow-hidden flex">
                          <div
                            className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                            style={{ width: `${activeRecord.summary.winPercent}%` }}
                          />
                        </div>
                      )}
                    </div>

                    {/* Record Holders Grid */}
                    <div className="space-y-2.5">
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
                        Historical Record Leaders
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {activeRecord.mostRuns && (
                          <RecordCard
                            label="Most Runs"
                            value={activeRecord.mostRuns.value?.toLocaleString()}
                            player={activeRecord.mostRuns.player}
                            icon={Award}
                          />
                        )}
                        {activeRecord.mostHundreds && (
                          <RecordCard
                            label="Most Hundreds"
                            value={activeRecord.mostHundreds.value}
                            player={activeRecord.mostHundreds.player}
                            icon={Award}
                          />
                        )}
                        {activeRecord.mostWickets && (
                          <RecordCard
                            label="Most Wickets"
                            value={activeRecord.mostWickets.value}
                            player={activeRecord.mostWickets.player}
                            icon={Shield}
                          />
                        )}
                        {activeRecord.mostSixes && (
                          <RecordCard
                            label="Most Sixes"
                            value={activeRecord.mostSixes.value}
                            player={activeRecord.mostSixes.player}
                            icon={Flame}
                          />
                        )}
                        {activeRecord.bestFigures && (
                          <RecordCard
                            label="Best Figures / High Score"
                            value={activeRecord.bestFigures.value}
                            player={activeRecord.bestFigures.player}
                            icon={Trophy}
                          />
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="p-8 text-center text-xs text-neutral-400">
                    No records available for this format.
                  </div>
                )}
              </div>
            )}

            {/* TAB CONTENT: 4. SQUAD */}
            {activeTab === 'squad' && (
              <div className="space-y-5">
                {detail.squad && detail.squad.length > 0 ? (
                  <div>
                    <h4 className="text-xs font-semibold text-neutral-400 uppercase tracking-wider mb-2.5">
                      Current Squad {detail.squadSeries ? `· ${detail.squadSeries}` : ''}
                    </h4>
                    <div className="border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-neutral-50 dark:bg-neutral-900 text-neutral-400 border-b border-neutral-200 dark:border-neutral-800">
                          <tr>
                            <th className="p-3">Player</th>
                            <th className="p-3">Role</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
                          {detail.squad.map((s, idx) => (
                            <tr key={idx} className="hover:bg-neutral-50 dark:hover:bg-neutral-900/40">
                              <td className="p-3 flex items-center gap-3">
                                {s.player?.key ? (
                                  <Link
                                    to={`/player/${encodeURIComponent(s.player.key)}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="transition-transform hover:scale-105"
                                  >
                                    <PlayerJersey player={s.player} team={detail.team} />
                                  </Link>
                                ) : (
                                  <PlayerJersey player={s.player} team={detail.team} />
                                )}
                                <div>
                                  {s.player?.key ? (
                                    <Link
                                      to={`/player/${encodeURIComponent(s.player.key)}`}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="font-medium hover:text-sky-600 dark:hover:text-sky-400 hover:underline transition-colors block"
                                    >
                                      {s.player.name}
                                    </Link>
                                  ) : (
                                    <span className="font-medium block">{s.player?.name}</span>
                                  )}
                                  {s.captain && (
                                    <span className="inline-block mt-0.5 px-1.5 py-0.2 rounded text-[10px] font-semibold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                                      Captain
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className="p-3 text-neutral-500">{s.roleLabel}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-5">
                    {/* Notice for squad not yet announced */}
                    <div className="p-4 rounded-xl border border-neutral-200/90 dark:border-neutral-800/90 bg-neutral-50/60 dark:bg-neutral-900/40 flex items-start gap-3">
                      <div className="p-2 rounded-lg bg-sky-500/10 text-sky-500 flex-none">
                        <Users className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-xs font-semibold text-neutral-800 dark:text-neutral-200">
                          Official Tour Squad Announcement Pending
                        </h4>
                        <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1 leading-relaxed">
                          The official 15-player squad list for the next bilateral tour or championship will be updated here once officially confirmed by the cricket board. Meanwhile, you can review current format leaders and key stars below.
                        </p>
                      </div>
                    </div>

                    {/* Format Captains */}
                    {detail.captains && (
                      <div className="space-y-2.5">
                        <h4 className="text-xs font-semibold text-neutral-400 uppercase tracking-wider">
                          Format Captains
                        </h4>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                          {['odi', 't20', 'test'].map((fmt) => {
                            const cap = detail.captains[fmt];
                            if (!cap) return null;
                            return (
                              <Link
                                key={fmt}
                                to={`/player/${encodeURIComponent(cap.key)}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="p-3 rounded-xl border border-neutral-200/80 dark:border-neutral-800/80 hover:border-neutral-300 dark:hover:border-neutral-700 bg-white dark:bg-neutral-900 flex items-center gap-3 transition-colors group"
                              >
                                <PlayerJersey player={cap} team={detail.team} />
                                <div className="min-w-0">
                                  <span className="text-[10px] font-semibold uppercase text-sky-600 dark:text-sky-400 block font-mono">
                                    {fmt.toUpperCase()} Captain
                                  </span>
                                  <span className="text-xs font-semibold truncate group-hover:text-sky-600 dark:group-hover:text-sky-400 transition-colors block">
                                    {cap.name}
                                  </span>
                                </div>
                              </Link>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Top Ranked Stars from ICC rankings */}
                    {detail.rankings && detail.rankings.length > 0 && (
                      <div className="space-y-2.5">
                        <h4 className="text-xs font-semibold text-neutral-400 uppercase tracking-wider">
                          Key Squad Pillars (ICC Ranked)
                        </h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                          {detail.rankings.flatMap((r) =>
                            (r.topPlayers || []).map((tp, idx) => (
                              <Link
                                key={`${r.formatKey}-${idx}`}
                                to={`/player/${encodeURIComponent(tp.player?.key)}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="p-3 rounded-xl border border-neutral-200/80 dark:border-neutral-800/80 hover:border-neutral-300 dark:hover:border-neutral-700 bg-white dark:bg-neutral-900 flex items-center justify-between gap-3 transition-colors group"
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <PlayerJersey player={tp.player} team={detail.team} />
                                  <div className="min-w-0">
                                    <span className="text-xs font-semibold truncate group-hover:text-sky-600 dark:group-hover:text-sky-400 transition-colors block">
                                      {tp.player?.name}
                                    </span>
                                    <span className="text-[10px] text-neutral-400 block">
                                      {tp.role}
                                    </span>
                                  </div>
                                </div>
                                <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 flex-none">
                                  #{tp.position} {r.formatName}
                                </span>
                              </Link>
                            ))
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="py-20 text-center text-xs text-neutral-400">
            Select a team from the directory to view its profile.
          </div>
        )}
      </div>
    </div>
  );
}