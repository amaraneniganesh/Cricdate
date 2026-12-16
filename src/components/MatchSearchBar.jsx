import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronRight, Search, X } from 'lucide-react';
import { apiUrl } from '../config/api';

// Lightweight module cache so switching routes doesn't re-fetch constantly
let cachedFixtures = [];
let lastFetchTime = 0;

export default function MatchSearchBar({ className = '' }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [fixtures, setFixtures] = useState(cachedFixtures);
  const [loading, setLoading] = useState(false);
  const containerRef = useRef(null);

  const loadFixtures = async (force = false) => {
    const now = Date.now();
    if (!force && cachedFixtures.length > 0 && now - lastFetchTime < 30000) {
      setFixtures(cachedFixtures);
      return;
    }
    setLoading(true);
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
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFixtures(false);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const suggestions = useMemo(() => {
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
      .slice(0, 8);
  }, [fixtures, query]);

  const handleSelect = (match) => {
    setOpen(false);
    setQuery('');
    navigate(`/matches/${encodeURIComponent(match.key)}`);
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <Search className="w-3.5 h-3.5 text-neutral-400 dark:text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
      <input
        type="text"
        value={query}
        placeholder="Search live matches, teams..."
        onFocus={() => {
          setOpen(true);
          loadFixtures(false);
        }}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        className="w-full pl-8 pr-8 py-1.5 text-xs rounded-lg border border-neutral-200 dark:border-zinc-700 bg-neutral-50 dark:bg-zinc-900 text-black dark:text-white placeholder-neutral-400 dark:placeholder-zinc-500 focus:outline-none focus:border-black dark:focus:border-zinc-400 transition-colors"
      />
      {query && (
        <button
          type="button"
          onClick={() => setQuery('')}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-black dark:hover:text-white cursor-pointer"
          aria-label="Clear search"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}

      {open && (
        <div className="absolute left-0 right-0 top-full mt-1.5 z-50 rounded-xl border border-neutral-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 shadow-xl overflow-hidden max-h-80 overflow-y-auto">
          <div className="px-3 py-1.5 bg-neutral-50 dark:bg-zinc-800/80 border-b border-neutral-200 dark:border-zinc-700 text-[10px] font-mono font-bold uppercase tracking-wider text-neutral-500 dark:text-zinc-400">
            {query.trim() ? 'Matching Matches' : 'Live Matches Suggestions'}
          </div>

          {loading && suggestions.length === 0 ? (
            <div className="px-3 py-4 text-xs text-neutral-500 dark:text-zinc-400 font-mono text-center">
              Loading matches...
            </div>
          ) : suggestions.length === 0 ? (
            <div className="px-3 py-4 text-xs text-neutral-500 dark:text-zinc-400 font-mono text-center">
              {query.trim() ? 'No matches found.' : 'No live matches right now.'}
            </div>
          ) : (
            <div className="divide-y divide-neutral-100 dark:divide-zinc-800">
              {suggestions.map((m) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => handleSelect(m)}
                  className="w-full px-3 py-2.5 text-left hover:bg-neutral-50 dark:hover:bg-zinc-800 transition-colors flex items-center justify-between gap-2 cursor-pointer"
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
          )}
        </div>
      )}
    </div>
  );
}
