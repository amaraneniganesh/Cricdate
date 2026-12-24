import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  ChevronRight,
  ExternalLink,
  Calendar,
  MapPin,
  Sparkles,
  Share2,
  RefreshCw,
  Camera,
  Award,
  Activity,
  Zap,
  X,
} from 'lucide-react';
import Flag from '../components/Flag';
import { fetchPlayerOverview } from '../services/playerService';
import { apiUrl } from '../config/api';
import { applySeo, buildNewsArticleJsonLd } from '../utils/seo';

export default function PlayerDetail() {
  const { playerKey } = useParams();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'matches' | 'news'
  const [selectedMedia, setSelectedMedia] = useState(null);
  const [imgError, setImgError] = useState(false);
  const [jerseyFailed, setJerseyFailed] = useState(false);

  useEffect(() => {
    const name = data?.basicInfo?.name || data?.name;
    const country = data?.basicInfo?.country || data?.country || '';
    const role = data?.basicInfo?.role || data?.role || 'Cricketer';
    const isPublic = data?.isPublic !== false;
    if (name) {
      const path = `/player/${encodeURIComponent(playerKey || '')}`;
      const isNewsTab = activeTab === 'news';
      applySeo({
        title: isNewsTab
          ? `Cricdate | ${name} Latest Cricket News & Articles`
          : `Cricdate | ${name} Profile, Career Stats, Records & Recent Matches`,
        description: isNewsTab
          ? `Latest cricket news, updates, and articles about ${name}${country ? ` (${country})` : ''} on CricDate.`
          : `View ${name}${country ? ` (${country})` : ''} cricket profile, career batting and bowling stats, ICC rankings, and recent match performances on CricDate.`,
        keywords: `${name}, ${name} news, ${name} stats, ${name} cricket profile, ${country} cricketer`,
        path,
        type: isNewsTab ? 'article' : 'profile',
        isPublic,
        jsonLd: isNewsTab
          ? buildNewsArticleJsonLd({
              headline: `${name} Latest Cricket News & Updates`,
              description: `Cricket news and stories featuring ${name}${country ? ` (${country})` : ''}.`,
              path,
              isPublic,
            })
          : {
              '@context': 'https://schema.org',
              '@type': 'Person',
              name,
              jobTitle: role,
              nationality: country || undefined,
              birthDate: data?.basicInfo?.birthDate || undefined,
              url: `https://cricdate.pages.dev${path}`,
            },
      });
    } else {
      applySeo({
        title: 'Cricdate | Player Profile',
        path: `/player/${encodeURIComponent(playerKey || '')}`,
      });
    }
  }, [data, playerKey, activeTab]);

  const loadPlayer = async () => {
    if (!playerKey) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetchPlayerOverview(playerKey);
      setData(res);
    } catch (err) {
      console.error('Failed to load player overview:', err);
      setError('Unable to load player details. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPlayer();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [playerKey]);

  if (loading) {
    return (
      <div className="space-y-6 md-rise">
        <div className="h-8 w-40 md-skel rounded" />
        <div className="h-64 md-skel rounded-2xl" />
        <div className="h-10 w-72 md-skel rounded-lg" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 md-skel" />
          ))}
        </div>
        <div className="h-64 md-skel" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="text-center py-24 space-y-4 md-rise">
        <p className="text-neutral-500 font-hud text-lg">{error || 'Player profile could not be loaded.'}</p>
        <button
          onClick={() => navigate(-1)}
          className="md-btn md-btn-ghost"
        >
          <ArrowLeft className="w-4 h-4 mr-1.5" /> Back
        </button>
      </div>
    );
  }

  const { player, basicInfo, recentForm, careerStats, debuts, media, teams } = data;

  const initials = String(basicInfo.name || playerKey)
    .trim()
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  // Combine matches from recent batting and bowling for the Matches tab
  const matchMap = new Map();

  (recentForm?.batting || []).forEach((b) => {
    const key = `${b.matchKey || b.date}`;
    if (!matchMap.has(key)) {
      matchMap.set(key, {
        matchKey: b.matchKey,
        date: b.date,
        format: b.format,
        vs: b.vs,
        vsFlag: b.vsFlag,
        batting: b.displayScore,
        bowling: '–',
      });
    } else {
      matchMap.get(key).batting = b.displayScore;
    }
  });

  (recentForm?.bowling || []).forEach((bw) => {
    const key = `${bw.matchKey || bw.date}`;
    if (!matchMap.has(key)) {
      matchMap.set(key, {
        matchKey: bw.matchKey,
        date: bw.date,
        format: bw.format,
        vs: bw.vs,
        vsFlag: bw.vsFlag,
        batting: '–',
        bowling: bw.displayFigures,
      });
    } else {
      matchMap.get(key).bowling = bw.displayFigures;
    }
  });

  const matchesList = Array.from(matchMap.values()).sort((a, b) => (b.date || 0) - (a.date || 0));

  return (
    <div className="space-y-6 md-rise">
      {/* Top back button */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate(-1)}
          className="md-btn md-btn-ghost text-xs"
        >
          <ArrowLeft className="w-4 h-4 mr-1.5" />
          <span>Back</span>
        </button>

        <button
          onClick={loadPlayer}
          className="md-btn md-btn-ghost text-xs"
        >
          <RefreshCw className="w-3.5 h-3.5 mr-1.5 text-sky-600" />
          <span>Refresh</span>
        </button>
      </div>

      {/* ================= HERO PLAYER BANNER ================= */}
      <div className="md-panel overflow-hidden">
        <div className="px-6 pt-8 md:px-10 md:pt-10 flex flex-col md:flex-row items-center md:items-end gap-6 md:gap-10">
          {/* Player Vector Illustration / Bust Composite */}
          <div className="relative w-52 h-56 md:w-60 md:h-64 flex-none flex items-end justify-center overflow-visible">
            {!imgError ? (
              <div className="relative w-full h-full flex items-end justify-center">
                {/* 1. Head image (z-10) */}
                <img
                  src={player.avatarOrg || player.image}
                  alt={basicInfo.name}
                  referrerPolicy="no-referrer"
                  className={`relative z-10 object-contain drop-shadow-[0_10px_20px_rgba(0,0,0,0.8)] transition-all ${
                    !jerseyFailed && basicInfo.primaryTeamKey
                      ? 'w-36 h-36 md:w-44 md:h-44 mb-8 md:mb-10'
                      : 'w-full h-full object-bottom'
                  }`}
                  onError={() => setImgError(true)}
                />

                {/* 2. Team Jersey image on top (z-20) */}
                {!jerseyFailed && basicInfo.primaryTeamKey && (
                  <img
                    src={apiUrl(`/api/img?jersey=${encodeURIComponent(basicInfo.primaryTeamKey)}`)}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="absolute bottom-0 z-20 w-48 md:w-56 h-auto object-contain pointer-events-none drop-shadow-[0_15px_25px_rgba(0,0,0,0.9)]"
                    onError={() => setJerseyFailed(true)}
                  />
                )}
              </div>
            ) : (
              <div className="w-36 h-36 rounded-full bg-gradient-to-tr from-[#ff2b4a] to-[#a3001c] flex items-center justify-center font-display text-4xl text-white shadow-inner mb-4">
                {initials}
              </div>
            )}
          </div>

          {/* Player Name and Header Details */}
          <div className="flex-1 text-center md:text-left space-y-3 pb-6">
            <div className="space-y-0.5">
              <span className="block font-hud font-bold text-xl md:text-2xl text-neutral-500 tracking-wider uppercase">
                {basicInfo.firstName}
              </span>
              <h1 className="block font-display text-4xl md:text-6xl tracking-wide text-black">
                {basicInfo.lastName || basicInfo.name}
              </h1>
            </div>

            {/* Sub-meta: Country, Age, Batting/Bowling style */}
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2.5 text-xs text-neutral-800 font-hud font-semibold">
              <div className="flex items-center gap-1.5 md-tag md-tag-cyan">
                {basicInfo.primaryTeamFlag ? (
                  <Flag src={basicInfo.primaryTeamFlag} name={basicInfo.nationality} size="w-3.5 h-3.5" />
                ) : (
                  <Activity className="w-3 h-3 text-sky-600" />
                )}
                <span>
                  {basicInfo.primaryTeamCode || basicInfo.nationality}
                </span>
              </div>

              {basicInfo.age && (
                <span className="md-tag md-tag-mute font-mono">
                  AGE: {basicInfo.age}
                </span>
              )}

              <div className="md-tag md-tag-gold font-mono flex items-center gap-1">
                <Zap className="w-3 h-3 text-[#1a1200] fill-[#1a1200]" />
                <span>{basicInfo.headerRole}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Tab Navigation Bar */}
        <div className="flex items-center gap-2 px-6 md:px-10 border-t border-neutral-200 bg-black/40 overflow-x-auto scrollbar-none pt-2">
          {[
            { id: 'overview', label: 'Overview' },
            { id: 'matches', label: 'Matches' },
            { id: 'news', label: 'Photos & Media' },
          ].map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`md-tab ${active ? 'md-tab-active' : ''}`}
              >
                <span className="md-tab-inner">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ================= TAB 1: OVERVIEW ================= */}
      {activeTab === 'overview' && (
        <div className="space-y-8">
          {/* Main Title */}
          <div className="flex items-center justify-between pb-3 border-b border-neutral-200">
            <h2 className="font-display text-2xl md:text-3xl tracking-wide text-black">
              {basicInfo.name} // CAREER INTELLIGENCE & FORM
            </h2>
          </div>

          {/* Section: Recent Form */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <span className="md-dot md-dot-cyan" />
              <h3 className="font-hud font-bold text-sm tracking-wider uppercase text-black">
                Recent Form Feed
              </h3>
            </div>

            {/* Batting Recent Form */}
            {recentForm?.batting?.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-mono text-neutral-500">
                  <span className="font-bold text-neutral-800 uppercase">Batting Recent Matches</span>
                  <button
                    onClick={() => setActiveTab('matches')}
                    className="text-sky-600 hover:underline font-semibold flex items-center gap-0.5"
                  >
                    <span>View All Matches</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex items-center gap-3 overflow-x-auto pb-2 scrollbar-none">
                  {recentForm.batting.map((item, idx) => {
                    const CardComponent = item.matchKey ? Link : 'div';
                    const linkProps = item.matchKey
                      ? {
                          to: `/matches/${encodeURIComponent(item.matchKey)}`,
                          target: '_blank',
                          rel: 'noopener noreferrer',
                        }
                      : {};
                    return (
                      <CardComponent
                        key={idx}
                        {...linkProps}
                        className="md-card min-w-[130px] md:min-w-[145px] p-4 text-center flex flex-col justify-center items-center group hover:border-black"
                      >
                        <div className="text-xl font-bold font-mono text-sky-600">
                          {item.displayScore}
                        </div>
                        <div className="text-[11px] font-mono text-neutral-500 mt-1 truncate max-w-[120px]">
                          {item.subLabel}
                        </div>
                      </CardComponent>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Bowling Recent Form */}
            {recentForm?.bowling?.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-mono text-neutral-500">
                  <span className="font-bold text-neutral-800 uppercase">Bowling Recent Matches</span>
                  <button
                    onClick={() => setActiveTab('matches')}
                    className="text-sky-600 hover:underline font-semibold flex items-center gap-0.5"
                  >
                    <span>View All Matches</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex items-center gap-3 overflow-x-auto pb-2 scrollbar-none">
                  {recentForm.bowling.map((item, idx) => {
                    const CardComponent = item.matchKey ? Link : 'div';
                    const linkProps = item.matchKey
                      ? {
                          to: `/matches/${encodeURIComponent(item.matchKey)}`,
                          target: '_blank',
                          rel: 'noopener noreferrer',
                        }
                      : {};
                    return (
                      <CardComponent
                        key={idx}
                        {...linkProps}
                        className="md-card min-w-[130px] md:min-w-[145px] p-4 text-center flex flex-col justify-center items-center group hover:border-black"
                      >
                        <div className="text-xl font-bold font-mono text-amber-600">
                          {item.displayFigures}
                        </div>
                        <div className="text-[11px] font-mono text-neutral-500 mt-1 truncate max-w-[120px]">
                          {item.subLabel}
                        </div>
                      </CardComponent>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Section: Career Stats */}
          <div className="space-y-6">
            <div className="flex items-center gap-2">
              <span className="md-dot md-dot-red" />
              <h3 className="font-hud font-bold text-sm tracking-wider uppercase text-black">
                Comprehensive Career Records
              </h3>
            </div>

            {/* Batting Table */}
            {careerStats?.batting?.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-xs font-mono uppercase tracking-wider text-amber-600">Batting Records</h4>
                <div className="md-panel overflow-x-auto">
                  <table className="w-full text-left text-xs font-hud">
                    <thead className="bg-neutral-50 font-mono text-[11px] text-neutral-500 uppercase tracking-wider border-b border-neutral-200">
                      <tr>
                        <th className="p-3 text-left">Format</th>
                        <th className="p-3 text-right">Mat</th>
                        <th className="p-3 text-right">Inn</th>
                        <th className="p-3 text-right font-bold text-black">Runs</th>
                        <th className="p-3 text-right">100s</th>
                        <th className="p-3 text-right">50s</th>
                        <th className="p-3 text-right">HS</th>
                        <th className="p-3 text-right">SR</th>
                        <th className="p-3 text-right">Avg</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-200 font-mono">
                      {careerStats.batting.map((row, idx) => (
                        <tr key={idx} className="hover:bg-neutral-50 transition-colors">
                          <td className="p-3 font-hud font-bold text-sm text-black">
                            {row.format}
                          </td>
                          <td className="p-3 text-right text-neutral-800">{row.mat}</td>
                          <td className="p-3 text-right text-neutral-800">{row.inn}</td>
                          <td className="p-3 text-right font-bold text-sm text-sky-600">{row.r}</td>
                          <td className="p-3 text-right text-amber-600 font-bold">{row.hundreds}</td>
                          <td className="p-3 text-right text-neutral-800">{row.fifties}</td>
                          <td className="p-3 text-right text-neutral-800">
                            {row.hsMatchKey ? (
                              <Link
                                to={`/matches/${encodeURIComponent(row.hsMatchKey)}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-sky-600 hover:underline font-bold"
                              >
                                {row.hs}
                              </Link>
                            ) : (
                              row.hs
                            )}
                          </td>
                          <td className="p-3 text-right text-neutral-800">{row.sr}</td>
                          <td className="p-3 text-right text-neutral-800">{row.avg}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Bowling Table */}
            {careerStats?.bowling?.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-xs font-mono uppercase tracking-wider text-sky-600">Bowling Records</h4>
                <div className="md-panel overflow-x-auto">
                  <table className="w-full text-left text-xs font-hud">
                    <thead className="bg-neutral-50 font-mono text-[11px] text-neutral-500 uppercase tracking-wider border-b border-neutral-200">
                      <tr>
                        <th className="p-3 text-left">Format</th>
                        <th className="p-3 text-right">Mat</th>
                        <th className="p-3 text-right">Inn</th>
                        <th className="p-3 text-right font-bold text-black">Wkts</th>
                        <th className="p-3 text-right">Econ</th>
                        <th className="p-3 text-right">Avg</th>
                        <th className="p-3 text-right">Best</th>
                        <th className="p-3 text-right">3W</th>
                        <th className="p-3 text-right">5W</th>
                        <th className="p-3 text-right">SR</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-200 font-mono">
                      {careerStats.bowling.map((row, idx) => (
                        <tr key={idx} className="hover:bg-neutral-50 transition-colors">
                          <td className="p-3 font-hud font-bold text-sm text-black">
                            {row.format}
                          </td>
                          <td className="p-3 text-right text-neutral-800">{row.mat}</td>
                          <td className="p-3 text-right text-neutral-800">{row.inn}</td>
                          <td className="p-3 text-right font-bold text-sm text-red-600">{row.w}</td>
                          <td className="p-3 text-right text-neutral-800">{row.econ}</td>
                          <td className="p-3 text-right text-neutral-800">{row.avg}</td>
                          <td className="p-3 text-right text-amber-600 font-bold">{row.best}</td>
                          <td className="p-3 text-right text-neutral-800">{row.w3}</td>
                          <td className="p-3 text-right text-red-600 font-bold">{row.w5}</td>
                          <td className="p-3 text-right text-neutral-800">{row.sr}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

          {/* Section: Career Debut Information */}
          {debuts?.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <span className="md-dot md-dot-cyan" />
                <h3 className="font-hud font-bold text-sm tracking-wider uppercase text-black">
                  Career Debut Information
                </h3>
              </div>

              <div className="md-panel p-2 divide-y divide-neutral-200">
                {debuts.map((deb, idx) => (
                  <div key={idx} className="p-3.5 grid grid-cols-1 sm:grid-cols-12 gap-2 items-center text-xs font-hud">
                    <span className="sm:col-span-3 font-mono text-neutral-500 uppercase tracking-wider">
                      {deb.label}
                    </span>
                    {deb.matchKey ? (
                      <Link
                        to={`/matches/${encodeURIComponent(deb.matchKey)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="sm:col-span-9 font-bold text-sky-600 hover:underline cursor-pointer inline-flex items-center gap-1.5 group"
                      >
                        <span>{deb.matchDesc}</span>
                        <ExternalLink className="w-3.5 h-3.5 opacity-70 group-hover:opacity-100 transition-opacity" />
                      </Link>
                    ) : (
                      <span className="sm:col-span-9 font-medium text-neutral-800">
                        {deb.matchDesc}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Section: About Player */}
          <div className="space-y-5">
            <div className="flex items-center gap-2">
              <span className="md-dot md-dot-gold" />
              <h3 className="font-hud font-bold text-sm tracking-wider uppercase text-black">
                Player Attributes & Biography
              </h3>
            </div>

            {/* Profile Attributes Grid */}
            <div className="md-card p-2 divide-y divide-neutral-200 text-xs font-hud">
              {[
                { label: 'Name', value: basicInfo.name },
                { label: 'Gender', value: basicInfo.gender },
                { label: 'Birth', value: basicInfo.birthDate },
                { label: 'Birth Place', value: basicInfo.birthPlace },
                { label: 'Height', value: basicInfo.height },
                { label: 'Role', value: basicInfo.role },
                { label: 'Batting Style', value: basicInfo.battingStyle },
                { label: 'Bowling Style', value: basicInfo.bowlingStyle },
                { label: 'Teams', value: basicInfo.teams },
              ].map((row, idx) => (
                <div key={idx} className="p-3 grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                  <span className="sm:col-span-3 text-neutral-500 font-mono uppercase tracking-wider">{row.label}</span>
                  <span className="sm:col-span-9 font-bold text-black">
                    {row.value}
                  </span>
                </div>
              ))}
            </div>

            {/* Bio Narrative / Summary */}
            {basicInfo.bioParagraphs?.length > 0 && (
              <div className="md-panel p-6 space-y-3">
                <h4 className="text-xs font-mono uppercase tracking-wider text-amber-600">
                  Biography Narrative
                </h4>
                <div className="space-y-3 text-xs md:text-sm text-neutral-800 leading-relaxed font-hud">
                  {basicInfo.bioParagraphs.map((p, idx) => (
                    <p key={idx}>{p}</p>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= TAB 2: MATCHES ================= */}
      {activeTab === 'matches' && (
        <div className="space-y-5">
          <div className="pb-3 border-b border-neutral-200">
            <h3 className="font-display text-2xl tracking-wide text-black">
              Matches Played by {basicInfo.name}
            </h3>
            <p className="text-xs font-mono text-neutral-500 mt-1">
              Recent international and domestic matches with recorded figures.
            </p>
          </div>

          {matchesList.length === 0 ? (
            <div className="p-12 text-center text-xs font-mono text-neutral-500 md-card">
              No recent matches found for this player.
            </div>
          ) : (
            <div className="md-panel overflow-x-auto">
              <table className="w-full text-left text-xs font-hud">
                <thead className="bg-neutral-50 font-mono text-[11px] text-neutral-500 uppercase tracking-wider border-b border-neutral-200">
                  <tr>
                    <th className="p-3 text-left">Opponent</th>
                    <th className="p-3 text-left">Format</th>
                    <th className="p-3 text-right">Batting</th>
                    <th className="p-3 text-right">Bowling</th>
                    <th className="p-3 text-right">Match</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200">
                  {matchesList.map((m, idx) => (
                    <tr key={idx} className="hover:bg-neutral-50 transition-colors">
                      <td className="p-3 font-bold text-sm text-black">
                        vs {m.vs}
                      </td>
                      <td className="p-3 font-mono text-neutral-500">{m.format}</td>
                      <td className="p-3 text-right font-mono font-bold text-sm text-sky-600">
                        {m.batting}
                      </td>
                      <td className="p-3 text-right font-mono font-bold text-sm text-amber-600">
                        {m.bowling}
                      </td>
                      <td className="p-3 text-right">
                        {m.matchKey ? (
                          <Link
                            to={`/matches/${encodeURIComponent(m.matchKey)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-sky-600 hover:underline font-bold text-xs uppercase"
                          >
                            <span>Scorecard</span>
                            <ExternalLink className="w-3 h-3" />
                          </Link>
                        ) : (
                          <span className="text-neutral-500 font-mono">–</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ================= TAB 3: NEWS & MEDIA ================= */}
      {activeTab === 'news' && (
        <div className="space-y-5">
          <div className="pb-3 border-b border-neutral-200">
            <h3 className="font-display text-2xl tracking-wide text-black">
              {basicInfo.name} Photos & Media
            </h3>
            <p className="text-xs font-mono text-neutral-500 mt-1">
              Curated match photography and player captures.
            </p>
          </div>

          {media.length === 0 ? (
            <div className="p-12 text-center text-xs font-mono text-neutral-500 md-card">
              No media images available for this player.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {media.map((item, idx) => (
                <div
                  key={idx}
                  onClick={() => setSelectedMedia(item)}
                  className="md-card group relative aspect-square overflow-hidden cursor-pointer"
                >
                  <img
                    src={item.url}
                    alt=""
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  {item.isVideo && (
                    <div className="absolute top-2 right-2 px-2 py-0.5 rounded md-tag md-tag-red text-[10px]">
                      <span>VIDEO</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Media Zoom Modal */}
      {selectedMedia && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setSelectedMedia(null)}
        >
          <div
            className="max-w-3xl w-full md-panel space-y-3 p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center text-xs font-mono text-neutral-500">
              <span>{basicInfo.name} Media Capture</span>
              <button
                onClick={() => setSelectedMedia(null)}
                className="p-1 rounded bg-white/10 hover:bg-white/20 text-white font-bold cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <img
              src={selectedMedia.url2 || selectedMedia.url}
              alt=""
              className="w-full max-h-[70vh] object-contain rounded-lg"
            />
          </div>
        </div>
      )}
    </div>
  );
}
