import React, { useState, useEffect } from 'react';
import { NavLink, Link } from 'react-router-dom';
import { Activity, RefreshCw, Radio, Sparkles } from 'lucide-react';

export default function Header() {
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = () => {
    setRefreshing(true);
    window.location.reload();
  };

  const navLinks = [
    { to: '/', label: 'Matches', count: 'LIVE' },
    { to: '/series', label: 'Series' },
    { to: '/calendar', label: 'Calendar' },
    { to: '/teams', label: 'Teams' },
    { to: '/stats', label: 'Stats' },
    { to: '/rankings', label: 'Rankings' },
  ];

  return (
    <header className="sticky top-0 z-40 bg-[#0a0b14]/90 backdrop-blur-xl border-b border-white/[0.08] shadow-[0_10px_30px_-15px_rgba(0,0,0,0.8)] transition-all">
      {/* Top subtle neon line */}
      <div className="h-[2px] w-full bg-gradient-to-r from-transparent via-[#ff2b4a] to-[#1fe0ff] opacity-80" />

      <div className="max-w-6xl mx-auto px-4">
        {/* Top Brand & Status Row */}
        <div className="flex items-center justify-between h-14">
          <Link to="/" className="flex items-center gap-2.5 group cursor-pointer select-none">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#ff2b4a] to-[#a3001c] flex items-center justify-center shadow-[0_0_15px_rgba(255,43,74,0.5)] transition-transform group-hover:scale-105">
              <Activity className="w-4 h-4 text-white" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-display text-2xl tracking-[0.08em] text-[#f5f6ff] group-hover:text-white transition-colors">
                CRIC<span className="text-[#1fe0ff]">DATE</span>
              </span>
              <span className="hidden sm:inline-block font-mono text-[9px] uppercase tracking-[0.25em] text-[#7d8099] font-semibold border-l border-white/10 pl-2">
                MATCH CENTER
              </span>
            </div>
          </Link>

          {/* Right Status & Refresh */}
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden md:flex items-center gap-2 px-2.5 py-1 rounded-md bg-white/[0.03] border border-white/[0.06] text-[11px] font-mono text-[#7d8099]">
              <span className="w-2 h-2 rounded-full bg-[#1fe0ff] shadow-[0_0_8px_#1fe0ff] animate-pulse" />
              <span>RADAR ONLINE</span>
            </div>

            <button
              onClick={handleRefresh}
              className="px-2.5 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] hover:border-white/[0.2] text-[#c4c6d8] hover:text-white transition-all cursor-pointer flex items-center gap-1.5 text-xs font-mono"
              title="Refresh match data"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-[#1fe0ff] ${refreshing ? 'animate-spin' : 'group-hover:rotate-180 transition-transform'}`} />
              <span className="hidden sm:inline text-[11px] tracking-wider uppercase font-semibold">SYNC</span>
            </button>
          </div>
        </div>

        {/* HUD Navigation Strip */}
        <nav className="flex gap-1.5 overflow-x-auto scrollbar-none pb-2 pt-0.5 -mx-1 px-1">
          {navLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/'}
              className={({ isActive }) =>
                `px-3.5 py-1.5 text-xs font-hud font-bold tracking-wider uppercase transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer rounded-sm ${
                  isActive
                    ? 'text-white bg-gradient-to-r from-[#ff2b4a]/25 via-[#ff2b4a]/10 to-transparent border-b-2 border-[#ff2b4a] shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]'
                    : 'text-[#7d8099] hover:text-[#f5f6ff] hover:bg-white/[0.03] border-b-2 border-transparent'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && <span className="w-1.5 h-1.5 rounded-full bg-[#ff2b4a] shadow-[0_0_8px_#ff2b4a]" />}
                  <span>{link.label}</span>
                  {link.count && (
                    <span className="text-[9px] font-mono font-extrabold px-1.5 py-0.2 rounded bg-[#ff2b4a]/20 text-[#ff2b4a] border border-[#ff2b4a]/30 animate-pulse">
                      {link.count}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>
      </div>
    </header>
  );
}