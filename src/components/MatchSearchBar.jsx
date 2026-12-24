import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronRight, Radio, Search, User, X } from 'lucide-react';
import { apiUrl } from '../config/api';

// Lightweight module cache so switching routes doesn't re-fetch constantly
let cachedFixtures = [];
let lastFetchTime = 0;

export default function MatchSearchBar({ className = '' }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [fixtures, setFixtures] = useState(cachedFixtures);
  const [players, setPlayers] = useState([]);
  const [loadingMatches, setLoadingMatches] = useState(false);
  const [loadingPlayers, setLoadingPlayers] = useState(false);
  const containerRef = useRef(null);
  const inputRef = useRef(null);

  const loadFixtures = async (force = false) => {
    const now = Date.now();
    if (!force && cachedFixtures.length > 0 && now - lastFetchTime < 30000) {
      setFixtures(cachedFixtures);
      return;
    }
    setLoadingMatches(true);
    try {
      const res = await fetch(apiUrl('/api/fixtures/live'), {
        signal: AbortSignal.timeout(15000),
      });
      if (res.ok) {
        const json = await res.json();
        if (Array.isArray(json?.fixtures)) {
          cachedFixtures = json.fixtures;
          lastFetchTime = Date.now();
          setFixtures(json.fixtures);
        }
      }
    } catch {} finally {
      setLoadingMatches(false);
    }
  };

  useEffect(() => {
    loadFixtures(false);
  }, []);

  // Keyboard shortcut: press '/' to focus search
  useEffect(() => {
    const onKeyDown = (e) => {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA' &&
        document.activeElement?.tagName !== 'SELECT'
      ) {
        e.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      } else if (e.key === 'Escape') {
        setOpen(false);
        inputRef.current?.blur();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Fetch player name suggestions when dropdown is open or query changes
  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    const timer = setTimeout(async () => {
      setLoadingPlayers(true);
      try {
        const res = await fetch(apiUrl(`/api/players/search?q=${encodeURIComponent(trimmed)}`), {
          signal: AbortSignal.timeout(10000),
        });
        if (res.ok) {
          const json = await res.json();
          if (Array.isArray(json?.players)) {
            setPlayers(json.players);
          }
        }
      } catch {} finally {
        setLoadingPlayers(false);
      }
    }, trimmed ? 160 : 0);

    return () => clearTimeout(timer);
  }, [query, open]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const matchSuggestions = useMemo(() => {
    const q = query.toLowerCase().trim();
    const pool = q
      ? fixtures.filter((m) => {
          const hay = [m.team1, m.team2, m.team1Short, m.team2Short, m.seriesName, m.venue]
            .join(' ')
            .toLowerCase();
          return hay.includes(q);
        })
      : fixtures.filter((m) => m.status === 'live');

    return [...pool]
      .sort((a, b) => {
        if (a.status === 'live' && b.status !== 'live') return -1;
        if (a.status !== 'live' && b.status === 'live') return 1;
        return 0;
      })
      .slice(0, 5);
  }, [fixtures, query]);

  const handleSelectMatch = (match) => {
    setOpen(false);
    setQuery('');
    navigate(`/matches/${encodeURIComponent(match.key)}`);
  };

  const handleSelectPlayer = (player) => {
    setOpen(false);
    setQuery('');
    navigate(`/player/${encodeURIComponent(player.key)}`);
  };

  const hasResults = players.length > 0 || matchSuggestions.length > 0;

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      {/* Redesigned Pill Search Input */}
      <div
        className={`flex items-center gap-2 px-3.5 py-1.5 rounded-full border transition-all ${
          open
            ? 'bg-white dark:bg-zinc-900 border-black dark:border-zinc-400 shadow-md ring-2 ring-black/5 dark:ring-white/10'
            : 'bg-neutral-100/90 dark:bg-zinc-900/90 border-neutral-200 dark:border-zinc-700 hover:border-neutral-300 dark:hover:border-zinc-600'
        }`}
      >
        <Search className="w-3.5 h-3.5 text-neutral-500 dark:text-zinc-400 flex-none" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          placeholder="Search players, live matches..."
          onFocus={() => {
            setOpen(true);
            loadFixtures(false);
          }}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          className="w-full bg-transparent text-xs text-black dark:text-white placeholder-neutral-500 dark:placeholder-zinc-400 focus:outline-none"
        />
        {query ? (
          <button
            type="button"
            onClick={() => setQuery('')}
            className="p-0.5 rounded-full text-neutral-400 hover:text-black dark:hover:text-white hover:bg-neutral-200/70 dark:hover:bg-zinc-800 cursor-pointer flex-none"
            aria-label="Clear search"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        ) : (
          <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono font-semibold text-neutral-400 dark:text-zinc-500 bg-white dark:bg-zinc-800 border border-neutral-200 dark:border-zinc-700 rounded">
            /
          </kbd>
        )}
      </div>

      {/* Unified Suggestions Dropdown (Players + Matches) */}
      {open && (
        <div className="absolute left-0 right-0 top-full mt-2 z-50 rounded-2xl border border-neutral-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 shadow-2xl overflow-hidden max-h-96 overflow-y-auto">
          {!hasResults && (loadingMatches || loadingPlayers) ? (
            <div className="px-4 py-5 text-xs text-neutral-500 dark:text-zinc-400 font-mono text-center">
              Searching players &amp; matches...
            </div>
          ) : !hasResults ? (
            <div className="px-4 py-5 text-xs text-neutral-500 dark:text-zinc-400 font-mono text-center">
              {query.trim() ? 'No matching players or matches found.' : 'No suggestions available.'}
            </div>
          ) : (
            <div>
              {/* Players Section */}
              {players.length > 0 && (
                <div>
                  <div className="px-3.5 py-2 bg-neutral-50 dark:bg-zinc-800/80 border-b border-neutral-200 dark:border-zinc-700 flex items-center justify-between text-[10px] font-mono font-bold uppercase tracking-wider text-neutral-500 dark:text-zinc-400">
                    <span className="inline-flex items-center gap-1.5">
                      <User className="w-3 h-3 text-sky-600 dark:text-sky-400" />
                      {query.trim() ? 'Players' : 'Featured Players'}
                    </span>
                    <span>{players.length}</span>
                  </div>
                  <div className="divide-y divide-neutral-100 dark:divide-zinc-800">
                    {players.map((p) => (
                      <button
                        key={p.key}
                        type="button"
                        onClick={() => handleSelectPlayer(p)}
                        className="w-full px-3.5 py-2.5 text-left hover:bg-neutral-50 dark:hover:bg-zinc-800 transition-colors flex items-center justify-between gap-2.5 cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-7 h-7 rounded-full bg-neutral-100 dark:bg-zinc-800 border border-neutral-200 dark:border-zinc-700 overflow-hidden flex items-center justify-center flex-none">
                            <img
                              src={apiUrl(`/api/img?player=${encodeURIComponent(p.key)}`)}
                              alt=""
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                e.currentTarget.style.display = 'none';
                              }}
                            />
                            <User className="w-3.5 h-3.5 text-neutral-400" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-black dark:text-white truncate">
                              {p.name}
                            </div>
                            {p.shortName && p.shortName !== p.name && (
                              <div className="text-[10px] text-neutral-500 dark:text-zinc-400 truncate">
                                {p.shortName}
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 flex-none">
                          <span className="text-[9px] font-mono font-bold uppercase px-1.5 py-0.5 rounded bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800">
                            Player
                          </span>
                          <ChevronRight className="w-3.5 h-3.5 text-neutral-400" />
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Matches Section */}
              {matchSuggestions.length > 0 && (
                <div>
                  <div className="px-3.5 py-2 bg-neutral-50 dark:bg-zinc-800/80 border-y border-neutral-200 dark:border-zinc-700 first:border-t-0 flex items-center justify-between text-[10px] font-mono font-bold uppercase tracking-wider text-neutral-500 dark:text-zinc-400">
                    <span className="inline-flex items-center gap-1.5">
                      <Radio className="w-3 h-3 text-red-600" />
                      {query.trim() ? 'Matches' : 'Live Matches'}
                    </span>
                    <span>{matchSuggestions.length}</span>
                  </div>
                  <div className="divide-y divide-neutral-100 dark:divide-zinc-800">
                    {matchSuggestions.map((m) => (
                      <button
                        key={m.key}
                        type="button"
                        onClick={() => handleSelectMatch(m)}
                        className="w-full px-3.5 py-2.5 text-left hover:bg-neutral-50 dark:hover:bg-zinc-800 transition-colors flex items-center justify-between gap-2 cursor-pointer"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 text-xs font-bold text-black dark:text-white truncate">
                            <span>{m.team1Short || m.team1}</span>
                            <span className="text-neutral-400 font-normal">vs</span>
                            <span>{m.team2Short || m.team2}</span>
                            {(m.score1 || m.score2) && (
                              <span className="font-mono text-[10px] font-normal text-neutral-500 dark:text-zinc-400 truncate ml-1">
                                {m.score1 || ''}{m.score1 && m.score2 ? ' · ' : ''}{m.score2 || ''}
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-neutral-500 dark:text-zinc-400 truncate mt-0.5">
                            {m.seriesName || m.format || 'Match'}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 flex-none">
                          {m.status === 'live' ? (
                            <span className="md-tag md-tag-red text-[9px] px-1.5 py-0.5">
                              LIVE
                            </span>
                          ) : (
                            <span className="text-[10px] font-mono text-neutral-500 dark:text-zinc-400 uppercase">
                              {m.status || 'View'}
                            </span>
                          )}
                          <ChevronRight className="w-3.5 h-3.5 text-neutral-400" />
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
