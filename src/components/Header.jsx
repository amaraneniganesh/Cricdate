import React, { useState, useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import { Activity, Moon, Sun, RefreshCw } from 'lucide-react';

export default function Header() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    setDark(document.documentElement.classList.contains('dark'));
  }, []);

  const toggleDark = () => {
    document.documentElement.classList.toggle('dark');
    setDark(!dark);
  };

  const navLinks = [
    { to: '/', label: 'Matches' },
    { to: '/series', label: 'Series' },
    { to: '/calendar', label: 'Calendar' },
    { to: '/teams', label: 'Teams' },
    { to: '/stats', label: 'Stats' },
    { to: '/rankings', label: 'Rankings' },
  ];

  return (
    <header className="sticky top-0 z-30 bg-white/80 dark:bg-black/80 backdrop-blur border-b border-neutral-200 dark:border-neutral-800 transition-colors">
      <div className="max-w-6xl mx-auto px-4">
        <div className="flex items-center justify-between h-14">
          <div className="flex items-center gap-2 font-semibold text-sm tracking-tight text-neutral-900 dark:text-neutral-100">
            <Activity className="w-4 h-4 text-black dark:text-white" />
            <span>Amaraneni</span>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={() => window.location.reload()}
              className="w-8 h-8 rounded-md flex items-center justify-center border border-neutral-200 dark:border-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-900 text-neutral-600 dark:text-neutral-300"
              title="Refresh"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={toggleDark}
              className="w-8 h-8 rounded-md flex items-center justify-center border border-neutral-200 dark:border-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-900 text-neutral-600 dark:text-neutral-300"
              title="Toggle Theme"
            >
              {dark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        <nav className="flex gap-1 overflow-x-auto scrollbar-none -mb-px">
          {navLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                `px-3 py-2 text-xs font-medium border-b-2 whitespace-nowrap transition-colors ${
                  isActive
                    ? 'border-neutral-900 dark:border-white text-neutral-900 dark:text-white'
                    : 'border-transparent text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-200'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>
      </div>
    </header>
  );
}