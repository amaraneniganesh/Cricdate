import React, { useState } from 'react';
import { NavLink, Link } from 'react-router-dom';
import { Moon, RefreshCw, Sun } from 'lucide-react';
import { BrandBanner } from './BrandLogo';
import MatchSearchBar from './MatchSearchBar';
import { useTheme } from '../context/ThemeContext';

export default function Header() {
  const [refreshing, setRefreshing] = useState(false);
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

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
    <header className="sticky top-0 z-40 bg-white/95 dark:bg-zinc-950/95 backdrop-blur-md border-b border-neutral-200 dark:border-zinc-800 transition-colors">
      <div className="max-w-6xl mx-auto px-4">
        {/* Top Brand, Search, Theme Toggle & Sync Row */}
        <div className="flex items-center justify-between gap-3 h-14">
          <Link to="/" className="flex items-center gap-2.5 group cursor-pointer select-none flex-none">
            <BrandBanner theme={theme} />
          </Link>

          {/* Desktop Global Match Search Bar */}
          <div className="hidden md:block flex-1 max-w-sm mx-2">
            <MatchSearchBar />
          </div>

          {/* Right Theme Toggle & Sync */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-lg bg-white dark:bg-zinc-900 hover:bg-neutral-100 dark:hover:bg-zinc-800 border border-neutral-200 dark:border-zinc-700 text-black dark:text-zinc-100 transition-colors cursor-pointer"
              title={isDark ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
              aria-label={isDark ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
            >
              {isDark ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-neutral-700" />
              )}
            </button>

            <button
              onClick={handleRefresh}
              className="px-3 py-1.5 rounded-lg bg-white dark:bg-zinc-900 hover:bg-neutral-100 dark:hover:bg-zinc-800 border border-neutral-200 dark:border-zinc-700 hover:border-neutral-400 dark:hover:border-zinc-500 text-black dark:text-zinc-100 transition-all cursor-pointer flex items-center gap-1.5 text-xs font-mono font-semibold"
              title="Refresh match data"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-sky-600 dark:text-sky-400 ${refreshing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline text-[11px] tracking-wider uppercase">SYNC</span>
            </button>
          </div>
        </div>

        {/* Mobile Global Match Search Bar */}
        <div className="md:hidden pb-2">
          <MatchSearchBar />
        </div>

        {/* Navigation Strip */}
        <nav className="flex gap-1.5 overflow-x-auto scrollbar-none pb-2 pt-0.5 -mx-1 px-1">
          {navLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/'}
              className={({ isActive }) =>
                `px-3.5 py-1.5 text-xs font-bold tracking-wider uppercase transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer rounded-lg ${
                  isActive
                    ? 'text-white bg-black dark:bg-white dark:text-black'
                    : 'text-neutral-600 dark:text-zinc-400 hover:text-black dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-zinc-800'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span>{link.label}</span>
                  {link.count && (
                    <span
                      className={`text-[9px] font-mono font-extrabold px-1.5 py-0.5 rounded ${
                        isActive
                          ? 'bg-red-600 text-white'
                          : 'bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800/60'
                      }`}
                    >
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
