import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  ChevronLeft,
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
  BarChart3,
} from 'lucide-react';
import Flag from '../components/Flag';
import PlayerHeroBackdrop from '../components/PlayerHeroBackdrop';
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
  const [selectedMediaIndex, setSelectedMediaIndex] = useState(null);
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

  const mediaItems = data?.media || [];
  const selectedMedia =
    selectedMediaIndex !== null && mediaItems[selectedMediaIndex]
      ? mediaItems[selectedMediaIndex]
      : null;

  useEffect(() => {
    if (selectedMediaIndex === null) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setSelectedMediaIndex(null);
      } else if (e.key === 'ArrowRight' && mediaItems.length > 1) {
        setSelectedMediaIndex((prev) => (prev + 1) % mediaItems.length);
      } else if (e.key === 'ArrowLeft' && mediaItems.length > 1) {
        setSelectedMediaIndex((prev) => (prev - 1 + mediaItems.length) % mediaItems.length);
      }
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [selectedMediaIndex, mediaItems.length]);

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

  const roleLabel = (basicInfo.role || basicInfo.headerRole || 'CRICKETER').toUpperCase();
  const countryLabel = (basicInfo.nationality || basicInfo.primaryTeamCode || 'INTERNATIONAL').toUpperCase();
  const heroMediaUrl =
    (media || []).find((m) => m && !m.isVideo && (m.url2 || m.url))?.url2 ||
    (media || []).find((m) => m && !m.isVideo && m.url)?.url ||
    media?.[0]?.url2 ||
    media?.[0]?.url ||
    '';

  return (
    <div className="space-y-6 md-rise">
      {/* Top back & refresh pills */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-neutral-200 shadow-sm text-xs font-hud font-bold text-black hover:border-neutral-300 transition-all"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back</span>
        </button>

        <button
          onClick={loadPlayer}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-neutral-200 shadow-sm text-xs font-hud font-bold text-black hover:border-neutral-300 transition-all"
        >
          <RefreshCw className="w-3.5 h-3.5 text-sky-600" />
          <span>Refresh</span>
        </button>
      </div>

      {/* ================= HERO PLAYER BANNER ================= */}
      <div className="relative rounded-3xl border border-neutral-200 bg-white shadow-sm overflow-hidden">
        {/* Dynamic country & player-specific backdrop */}
        <PlayerHeroBackdrop
          country={basicInfo.nationality}
          teamCode={basicInfo.primaryTeamCode}
          playerName={basicInfo.name}
          role={basicInfo.role || basicInfo.headerRole}
          jerseyNo={basicInfo.jerseyNo || player.jerseyNo}
          heroImageUrl={heroMediaUrl}
        />

        <div className="relative z-10 px-5 pt-7 pb-4 md:px-10 md:pt-8 md:pb-5 flex flex-col md:flex-row items-center md:items-end gap-5 md:gap-9">
          {/* Player Vector Illustration / Bust Composite */}
          <div className="relative w-48 h-52 md:w-56 md:h-60 flex-none flex items-end justify-center overflow-visible">
            {!imgError ? (
              <div className="relative w-full h-full flex items-end justify-center">
                {/* 1. Head image (z-10) */}
                <img
                  src={player.avatarOrg || player.image}
                  alt={basicInfo.name}
                  referrerPolicy="no-referrer"
                  className={`relative z-10 object-contain drop-shadow-[0_12px_22px_rgba(0,0,0,0.35)] transition-all ${
                    !jerseyFailed && basicInfo.primaryTeamKey
                      ? 'w-32 h-32 md:w-40 md:h-40 mb-8 md:mb-10'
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
                    className="absolute bottom-0 z-20 w-44 md:w-52 h-auto object-contain pointer-events-none drop-shadow-[0_14px_24px_rgba(0,0,0,0.4)]"
                    onError={() => setJerseyFailed(true)}
                  />
                )}
              </div>
            ) : (
              <div className="w-36 h-36 rounded-full bg-gradient-to-tr from-[#0284c7] to-[#0f172a] flex items-center justify-center font-display text-4xl text-white shadow-inner mb-4">
                {initials}
              </div>
            )}
          </div>

          {/* Player Name and Header Details */}
          <div className="flex-1 text-center md:text-left space-y-3 pb-3 md:pb-5">
            <div className="space-y-0.5">
              {basicInfo.firstName && (
                <span className="block font-hud font-bold text-lg md:text-2xl text-neutral-500 tracking-[0.22em] uppercase">
                  {basicInfo.firstName}
                </span>
              )}
              <h1 className="block font-display text-4xl md:text-6xl font-black tracking-tight text-black uppercase leading-[0.95]">
                {basicInfo.lastName || basicInfo.name}
              </h1>
            </div>

            <div className="font-hud font-bold text-xs md:text-sm tracking-[0.2em] uppercase text-neutral-700">
              {roleLabel} <span className="mx-1.5 text-neutral-400">•</span> {countryLabel}
            </div>

            {/* Sub-meta: Country, Age, Batting/Bowling style */}
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2.5 pt-1 text-xs font-hud font-semibold">
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/85 border border-neutral-200 shadow-xs text-black">
                {basicInfo.primaryTeamFlag ? (
                  <Flag src={basicInfo.primaryTeamFlag} name={basicInfo.nationality} size="w-4 h-4" />
                ) : (
                  <Activity className="w-3.5 h-3.5 text-sky-600" />
                )}
                <span className="font-mono font-bold tracking-wide">
                  {basicInfo.primaryTeamCode || basicInfo.nationality}
                </span>
              </div>

              {basicInfo.age && (
                <span className="inline-flex items-center px-3 py-1.5 rounded-full bg-white/85 border border-neutral-200 shadow-xs font-mono font-bold text-black">
                  AGE: {basicInfo.age}
                </span>
              )}

              {basicInfo.headerRole && (
                <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-100/90 border border-amber-300/70 text-[#451a03] font-mono font-bold">
                  <Zap className="w-3.5 h-3.5 text-amber-600 fill-amber-500" />
                  <span className="uppercase">{basicInfo.headerRole}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Clean Integrated Tab Navigation Bar */}
        <div className="relative z-10 px-4 md:px-10 pb-3 pt-1">
          <div className="inline-flex items-center gap-1.5 p-1.5 rounded-2xl bg-white/85 border border-neutral-200/80 shadow-xs overflow-x-auto max-w-full scrollbar-none">
            {[
              { id: 'overview', label: 'Overview', icon: BarChart3 },
              { id: 'matches', label: 'Matches', icon: Award },
              { id: 'news', label: 'Photos & Media', icon: Camera },
            ].map((tab) => {
              const active = activeTab === tab.id;
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-hud font-bold uppercase tracking-wider whitespace-nowrap transition-all ${
                    active
                      ? 'bg-[#0f172a] text-white shadow-sm'
                      : 'text-neutral-600 hover:text-black hover:bg-neutral-100/80'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ================= TAB 1: OVERVIEW ================= */}
      {activeTab === 'overview' && (
        <div className="space-y-8">
          {/* Main Title */}
          <div className="flex items-center justify-between pb-3 border-b border-neutral-200">
            <h2 className="font-display text-2xl md:text-3xl tracking-wide text-black">
              {basicInfo.name}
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
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
              {media.map((item, idx) => (
                <button
                  type="button"
                  key={idx}
                  onClick={() => setSelectedMediaIndex(idx)}
                  className="group relative aspect-square rounded-2xl border border-neutral-200 bg-neutral-100 overflow-hidden cursor-pointer shadow-xs hover:shadow-md hover:border-sky-400 transition-all text-left"
                >
                  <img
                    src={item.url}
                    alt={`${basicInfo.name} photo ${idx + 1}`}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                  {item.isVideo && (
                    <div className="absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-full bg-red-600 text-white font-mono font-bold text-[10px] shadow-xs">
                      <span>VIDEO</span>
                    </div>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Responsive Media Lightbox Modal (portaled to document.body so fixed inset-0 is always viewport-relative) */}
      {selectedMedia &&
        createPortal(
          <div
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-2.5 sm:p-6"
            onClick={() => setSelectedMediaIndex(null)}
          >
            <div
              className="w-full max-w-4xl rounded-2xl sm:rounded-3xl border border-neutral-200 bg-white shadow-2xl overflow-hidden flex flex-col max-h-[92dvh]"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Lightbox Header */}
              <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6 sm:py-4 border-b border-neutral-200 bg-white">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-sky-100 text-sky-700 flex-none">
                    <Camera className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <h4 className="font-hud font-bold text-xs sm:text-sm text-black truncate">
                      {basicInfo.name}
                    </h4>
                    <p className="text-[11px] font-mono text-neutral-500">
                      Photo {selectedMediaIndex + 1} of {media.length}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-none">
                  <a
                    href={selectedMedia.url2 || selectedMedia.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-neutral-200 bg-neutral-50 hover:bg-neutral-100 text-xs font-hud font-bold text-black transition-colors"
                  >
                    <span>Original</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  <button
                    type="button"
                    onClick={() => setSelectedMediaIndex(null)}
                    className="inline-flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-neutral-100 hover:bg-neutral-200 text-black transition-colors cursor-pointer"
                    aria-label="Close image preview"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Image Stage */}
              <div className="relative flex-1 bg-neutral-950 flex items-center justify-center p-2 sm:p-4 min-h-[240px] overflow-hidden">
                {media.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedMediaIndex((prev) => (prev - 1 + media.length) % media.length)
                    }
                    className="hidden sm:inline-flex items-center justify-center absolute left-3 z-10 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-black shadow-lg transition-all cursor-pointer"
                    aria-label="Previous image"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                )}

                <img
                  src={selectedMedia.url2 || selectedMedia.url}
                  alt={`${basicInfo.name} media ${selectedMediaIndex + 1}`}
                  referrerPolicy="no-referrer"
                  className="max-h-[65dvh] sm:max-h-[72dvh] w-auto max-w-full object-contain rounded-lg select-none"
                />

                {media.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedMediaIndex((prev) => (prev + 1) % media.length)
                    }
                    className="hidden sm:inline-flex items-center justify-center absolute right-3 z-10 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-black shadow-lg transition-all cursor-pointer"
                    aria-label="Next image"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                )}
              </div>

              {/* Mobile Footer Navigation */}
              {media.length > 1 && (
                <div className="flex sm:hidden items-center justify-between gap-3 px-4 py-2.5 border-t border-neutral-200 bg-white">
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedMediaIndex((prev) => (prev - 1 + media.length) % media.length)
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-neutral-200 bg-neutral-50 text-xs font-hud font-bold text-black"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Prev</span>
                  </button>
                  <span className="text-xs font-mono text-neutral-500">
                    {selectedMediaIndex + 1} / {media.length}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedMediaIndex((prev) => (prev + 1) % media.length)
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-neutral-200 bg-neutral-50 text-xs font-hud font-bold text-black"
                  >
                    <span>Next</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
