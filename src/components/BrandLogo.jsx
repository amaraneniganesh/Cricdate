import React from 'react';

/**
 * Transparent CricDate Icon Logo (no background box)
 * Compatible with both light (white) and dark backgrounds.
 *
 * @param {{ className?: string, theme?: 'light' | 'dark' }} props
 */
export function BrandIcon({ className = 'w-9 h-9', theme = 'light' }) {
  const isDark = theme === 'dark';
  const primaryFill = isDark ? '#FFFFFF' : '#0F172A';
  const outlineStroke = isDark ? '#0F172A' : '#0F172A';

  return (
    <svg
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="CricDate Logo"
    >
      <defs>
        <radialGradient id="cdBallGrad" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#FF4D4D" />
          <stop offset="55%" stopColor="#DC2626" />
          <stop offset="100%" stopColor="#7F1D1D" />
        </radialGradient>
        <linearGradient id="cdBlueGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#0284C7" />
        </linearGradient>
        <linearGradient id="cdBatBlade" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFDF7" />
          <stop offset="100%" stopColor="#F1E6CE" />
        </linearGradient>
      </defs>

      {/* Speed lines on the left */}
      <path d="M8 46 L25 43 L23 48 Z" fill="url(#cdBlueGrad)" />
      <path d="M4 58 L23 55 L22 61 Z" fill="url(#cdBlueGrad)" />
      <path d="M9 71 L25 68 L26 73 Z" fill="url(#cdBlueGrad)" />

      {/* Bold stylized C arc */}
      <path
        d="M78 33.5 C69 24.5 55 21.5 42 26.5 C26.5 32.5 18 48.5 20.5 65.5 C23 82.5 37.5 94.5 55 94.5 C64 94.5 72.5 91 79 84.5 L68.5 73.5 C64.5 77.5 59.5 79.5 54 79.5 C43.5 79.5 35.5 71.5 35.5 60 C35.5 48.5 43.5 40.5 54 40.5 C59.5 40.5 64.5 42.5 68.5 46.5 Z"
        fill={primaryFill}
        stroke={isDark ? 'rgba(255,255,255,0.2)' : '#0F172A'}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />

      {/* Red cricket ball inside the C */}
      <circle cx="54" cy="60" r="14.5" fill="url(#cdBallGrad)" stroke="#7F1D1D" strokeWidth="1" />
      {/* Cricket ball seam */}
      <path
        d="M44 50.5 C50 56, 58 64, 64 69.5"
        stroke="#FFFFFF"
        strokeWidth="1.3"
        strokeDasharray="2.2 1.8"
        strokeLinecap="round"
        opacity="0.92"
      />
      <path
        d="M42.5 53 C48.5 58.5, 56.5 66.5, 62.5 72"
        stroke="#FFFFFF"
        strokeWidth="1.1"
        strokeDasharray="2.2 1.8"
        strokeLinecap="round"
        opacity="0.75"
      />

      {/* Tilted Cricket Bat */}
      <g transform="translate(81 60) rotate(32) translate(-81 -60)">
        {/* Bat Handle */}
        <rect
          x="77.5"
          y="16"
          width="7"
          height="22"
          rx="2.5"
          fill="#0284C7"
          stroke={outlineStroke}
          strokeWidth="1.5"
        />
        {/* Handle Grip Stripes */}
        <line x1="78" y1="21" x2="84" y2="21" stroke="#E0F2FE" strokeWidth="1.3" />
        <line x1="78" y1="26" x2="84" y2="26" stroke="#E0F2FE" strokeWidth="1.3" />
        <line x1="78" y1="31" x2="84" y2="31" stroke="#E0F2FE" strokeWidth="1.3" />
        {/* Handle Knob */}
        <rect
          x="76.5"
          y="13"
          width="9"
          height="4.5"
          rx="2"
          fill={isDark ? '#FFFFFF' : '#F8FAFC'}
          stroke={outlineStroke}
          strokeWidth="1.4"
        />
        {/* Bat Blade */}
        <path
          d="M73 38 L89 38 L90.5 84 C90.5 87 88 89 81 89 C74 89 71.5 87 71.5 84 Z"
          fill="url(#cdBatBlade)"
          stroke={outlineStroke}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        {/* Bat Spine Highlight */}
        <line x1="81" y1="41" x2="81" y2="83" stroke="#D6C6A5" strokeWidth="1.6" strokeLinecap="round" />
      </g>

      {/* Dynamic Blue Swoosh Underneath */}
      <path
        d="M20 107 C45 96 74 90 106 89 C82 95 52 101 20 107 Z"
        fill="url(#cdBlueGrad)"
      />
    </svg>
  );
}

/**
 * Transparent CricDate Banner Logo (Icon + CricDate wordmark, no background box)
 * Compatible with both light (white) and dark backgrounds.
 *
 * @param {{ className?: string, theme?: 'light' | 'dark' }} props
 */
export function BrandBanner({ className = 'h-9 w-auto', theme = 'light' }) {
  const isDark = theme === 'dark';
  const wordPrimary = isDark ? '#FFFFFF' : '#0F172A';

  return (
    <div className={`inline-flex items-center gap-2 select-none ${className}`}>
      <BrandIcon className="h-9 w-9 flex-none" theme={theme} />
      <div className="flex flex-col leading-none">
        <div className="flex items-baseline tracking-tight font-extrabold text-[24px] sm:text-[26px]" style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}>
          <span style={{ color: wordPrimary }}>Cric</span>
          <span style={{ color: '#0284C7' }}>Date</span>
        </div>
        {/* Subtle swoosh underline */}
        <svg viewBox="0 0 140 8" className="w-full h-1.5 -mt-0.5" fill="none">
          <path
            d="M2 6.5 C46 1.5, 96 1, 138 3.5 C96 3.5, 48 4.5, 2 6.5 Z"
            fill="#0284C7"
          />
        </svg>
      </div>
    </div>
  );
}

export default BrandBanner;
