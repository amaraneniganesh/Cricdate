import React, { useState, useEffect } from 'react';

/**
 * Country visual themes:
 * - primary / secondary: soft wash & watermark tint
 * - stripes: 3 diagonal brush-stroke colors inspired by national flag / kit
 */
const COUNTRY_THEMES = {
  IND: {
    name: 'India',
    primary: '#1d4ed8',
    secondary: '#38bdf8',
    accent: '#f97316',
    stripes: ['#FF9933', '#ffffff', '#138808'],
  },
  AUS: {
    name: 'Australia',
    primary: '#047857',
    secondary: '#eab308',
    accent: '#ca8a04',
    stripes: ['#FFCD00', '#00843D', '#012169'],
  },
  ENG: {
    name: 'England',
    primary: '#1e3a8a',
    secondary: '#dc2626',
    accent: '#ef4444',
    stripes: ['#CE1124', '#ffffff', '#012169'],
  },
  NZ: {
    name: 'New Zealand',
    primary: '#0f172a',
    secondary: '#64748b',
    accent: '#38bdf8',
    stripes: ['#0f172a', '#cbd5e1', '#0284c7'],
  },
  SA: {
    name: 'South Africa',
    primary: '#007a4d',
    secondary: '#eab308',
    accent: '#dc2626',
    stripes: ['#007A4D', '#FFB612', '#DE3831'],
  },
  PAK: {
    name: 'Pakistan',
    primary: '#01411c',
    secondary: '#16a34a',
    accent: '#22c55e',
    stripes: ['#01411C', '#ffffff', '#16a34a'],
  },
  SL: {
    name: 'Sri Lanka',
    primary: '#003580',
    secondary: '#f59e0b',
    accent: '#b91c1c',
    stripes: ['#FFBE29', '#003580', '#8D153A'],
  },
  WI: {
    name: 'West Indies',
    primary: '#7b0041',
    secondary: '#f59e0b',
    accent: '#be123c',
    stripes: ['#7B0041', '#FDB913', '#009639'],
  },
  BAN: {
    name: 'Bangladesh',
    primary: '#006a4e',
    secondary: '#ef4444',
    accent: '#f42a41',
    stripes: ['#006A4E', '#F42A41', '#15803d'],
  },
  AFG: {
    name: 'Afghanistan',
    primary: '#1d4ed8',
    secondary: '#dc2626',
    accent: '#16a34a',
    stripes: ['#000000', '#BF0000', '#009900'],
  },
  IRE: {
    name: 'Ireland',
    primary: '#15803d',
    secondary: '#f97316',
    accent: '#22c55e',
    stripes: ['#169B62', '#ffffff', '#FF883E'],
  },
  ZIM: {
    name: 'Zimbabwe',
    primary: '#b91c1c',
    secondary: '#eab308',
    accent: '#15803d',
    stripes: ['#006400', '#FFD200', '#D40000'],
  },
  NED: {
    name: 'Netherlands',
    primary: '#ea580c',
    secondary: '#1d4ed8',
    accent: '#f97316',
    stripes: ['#FF6600', '#ffffff', '#21468B'],
  },
  SCO: {
    name: 'Scotland',
    primary: '#1e3a8a',
    secondary: '#0284c7',
    accent: '#38bdf8',
    stripes: ['#005EB8', '#ffffff', '#1e3a8a'],
  },
  NEP: {
    name: 'Nepal',
    primary: '#dc143c',
    secondary: '#003893',
    accent: '#ef4444',
    stripes: ['#DC143C', '#ffffff', '#003893'],
  },
  USA: {
    name: 'USA',
    primary: '#1d4ed8',
    secondary: '#dc2626',
    accent: '#3b82f6',
    stripes: ['#B22234', '#ffffff', '#3C3B6E'],
  },
  UAE: {
    name: 'UAE',
    primary: '#0f172a',
    secondary: '#16a34a',
    accent: '#dc2626',
    stripes: ['#00732F', '#ffffff', '#FF0000'],
  },
  DEFAULT: {
    name: 'International',
    primary: '#0284c7',
    secondary: '#38bdf8',
    accent: '#0ea5e9',
    stripes: ['#0284c7', '#e0f2fe', '#0369a1'],
  },
};

const COUNTRY_ALIASES = {
  india: 'IND',
  ind: 'IND',
  indian: 'IND',
  australia: 'AUS',
  aus: 'AUS',
  australian: 'AUS',
  england: 'ENG',
  eng: 'ENG',
  english: 'ENG',
  'new zealand': 'NZ',
  nz: 'NZ',
  'south africa': 'SA',
  sa: 'SA',
  rsa: 'SA',
  pakistan: 'PAK',
  pak: 'PAK',
  pakistani: 'PAK',
  'sri lanka': 'SL',
  sl: 'SL',
  'west indies': 'WI',
  wi: 'WI',
  windies: 'WI',
  bangladesh: 'BAN',
  ban: 'BAN',
  afghanistan: 'AFG',
  afg: 'AFG',
  ireland: 'IRE',
  ire: 'IRE',
  irish: 'IRE',
  zimbabwe: 'ZIM',
  zim: 'ZIM',
  netherlands: 'NED',
  ned: 'NED',
  dutch: 'NED',
  scotland: 'SCO',
  sco: 'SCO',
  scottish: 'SCO',
  nepal: 'NEP',
  nep: 'NEP',
  usa: 'USA',
  'united states': 'USA',
  uae: 'UAE',
  'united arab emirates': 'UAE',
};

const KNOWN_JERSEY_NUMBERS = {
  'virat kohli': '18',
  'rohit sharma': '45',
  'ms dhoni': '7',
  'mahendra singh dhoni': '7',
  'sachin tendulkar': '10',
  'jasprit bumrah': '93',
  'kl rahul': '1',
  'shubman gill': '77',
  'hardik pandya': '33',
  'ravindra jadeja': '8',
  'rishabh pant': '17',
  'suryakumar yadav': '63',
  'shreyas iyer': '96',
  'mohammed shami': '11',
  'mohammed siraj': '73',
  'kuldeep yadav': '23',
  'yashasvi jaiswal': '64',
  'sanju samson': '9',
  'arshdeep singh': '2',
  'axar patel': '20',
  'abhishek sharma': '4',
  'babar azam': '56',
  'shaheen afridi': '10',
  'shaheen shah afridi': '10',
  'mohammad rizwan': '16',
  'steve smith': '49',
  'pat cummins': '30',
  'mitchell starc': '56',
  'travis head': '62',
  'glenn maxwell': '32',
  'david warner': '31',
  'josh hazlewood': '38',
  'joe root': '66',
  'ben stokes': '55',
  'jos buttler': '63',
  'jofra archer': '22',
  'kane williamson': '22',
  'trent boult': '18',
  'rachin ravindra': '8',
  'rashid khan': '19',
  'kagiso rabada': '25',
  'quinton de kock': '12',
  'aiden markram': '4',
  'heinrich klaasen': '45',
  'shakib al hasan': '75',
  'nicholas pooran': '29',
  'andre russell': '12',
  'wanindu hasaranga': '49',
};

export function getCountryTheme(country, teamCode) {
  const candidates = [teamCode, country]
    .filter(Boolean)
    .map((v) => String(v).trim().toLowerCase());

  for (const key of candidates) {
    const code = COUNTRY_ALIASES[key];
    if (code && COUNTRY_THEMES[code]) {
      return COUNTRY_THEMES[code];
    }
    const upper = key.toUpperCase();
    if (COUNTRY_THEMES[upper]) {
      return COUNTRY_THEMES[upper];
    }
  }
  return COUNTRY_THEMES.DEFAULT;
}

function getWatermarkLabel(playerName, jerseyNo) {
  if (jerseyNo) return String(jerseyNo);
  const normalized = String(playerName || '').trim().toLowerCase();
  if (KNOWN_JERSEY_NUMBERS[normalized]) {
    return KNOWN_JERSEY_NUMBERS[normalized];
  }
  const parts = String(playerName || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return (parts[0] || 'CD').slice(0, 2).toUpperCase();
}

function getRoleKind(roleText) {
  const r = String(roleText || '').toLowerCase();
  if (r.includes('keeper') || r.includes('wk')) return 'keeper';
  if (r.includes('bowl') && !r.includes('all')) return 'bowler';
  if (r.includes('all')) return 'allrounder';
  return 'batter';
}

function RoleSilhouette({ kind, color }) {
  if (kind === 'bowler') {
    return (
      <svg viewBox="0 0 220 240" className="w-full h-full" fill="none" aria-hidden="true">
        <path
          d="M126 34c8 0 14 6 14 14s-6 14-14 14-14-6-14-14 6-14 14-14zm-18 36l36-18c6-3 13 0 15 6 2 5 0 11-5 14l-24 14 12 40 28 34c4 5 3 12-2 16-5 4-12 3-16-2l-26-30-16 32-10 42c-2 6-8 10-14 8-6-1-10-8-8-14l11-46c1-3 2-5 4-7l14-26-10-32-22 18c-5 4-12 3-16-2s-3-12 2-16l34-28c4-3 9-4 17-3z"
          fill={color}
        />
        <circle cx="164" cy="48" r="8" fill={color} />
      </svg>
    );
  }

  if (kind === 'keeper') {
    return (
      <svg viewBox="0 0 220 240" className="w-full h-full" fill="none" aria-hidden="true">
        <rect x="34" y="138" width="5" height="84" rx="2" fill={color} opacity="0.6" />
        <rect x="46" y="138" width="5" height="84" rx="2" fill={color} opacity="0.6" />
        <rect x="58" y="138" width="5" height="84" rx="2" fill={color} opacity="0.6" />
        <path
          d="M132 58c8 0 14 6 14 14s-6 14-14 14-14-6-14-14 6-14 14-14zm-18 38h34c9 0 17 6 19 15l7 28 18-10c6-3 13-1 16 4 3 6 1 13-4 16l-28 16c-6 3-14 1-17-5l-5-12-8 24 20 38c3 6 1 13-5 16-6 3-13 1-16-5l-22-40-18 38c-3 6-10 8-16 5-6-3-8-10-5-16l22-46-6-26-18 14c-5 4-13 3-17-2-4-5-3-13 2-17l26-21c5-4 11-5 17-5z"
          fill={color}
        />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 220 240" className="w-full h-full" fill="none" aria-hidden="true">
      <path d="M167 16l13 4-18 68-13-4 18-68z" fill={color} />
      <rect x="151" y="83" width="6" height="22" rx="2" transform="rotate(15 151 83)" fill={color} />
      <path
        d="M116 74c8 0 14 6 14 14s-6 14-14 14-14-6-14-14 6-14 14-14zm-18 34l34-4 22-20c4-4 11-4 15 0 4 4 4 11 0 15l-25 25c-3 3-7 5-11 5l-5 42 18 52c2 6-1 13-7 15-6 2-13-1-15-7l-16-44-16 44c-2 6-9 9-15 7-6-2-9-9-7-15l18-52 3-34-16 20c-4 5-11 6-16 2s-6-11-2-16l24-30c3-4 7-5 11-5z"
        fill={color}
      />
    </svg>
  );
}

export default function PlayerHeroBackdrop({
  country,
  teamCode,
  playerName,
  role,
  jerseyNo,
  heroImageUrl,
}) {
  const theme = getCountryTheme(country, teamCode);
  const watermark = getWatermarkLabel(playerName, jerseyNo);
  const roleKind = getRoleKind(role);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  useEffect(() => {
    setHeroImgFailed(false);
  }, [heroImageUrl]);

  const showPhotoBackdrop = Boolean(heroImageUrl && !heroImgFailed);

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden select-none">
      {/* Fading stadium background on the right */}
      <div
        className="absolute inset-y-0 right-0 w-full md:w-3/4 opacity-25 dark:opacity-20"
        style={{
          WebkitMaskImage:
            'linear-gradient(to left, rgba(0,0,0,0.95) 8%, rgba(0,0,0,0.45) 55%, transparent 92%)',
          maskImage:
            'linear-gradient(to left, rgba(0,0,0,0.95) 8%, rgba(0,0,0,0.45) 55%, transparent 92%)',
        }}
      >
        <img
          src="/stadium-bg.jpg"
          alt=""
          className="w-full h-full object-cover object-center"
        />
      </div>

      {/* Soft country-tinted ambient gradient wash */}
      <div
        className="absolute inset-0 opacity-25 dark:opacity-35 transition-colors duration-500"
        style={{
          background: `radial-gradient(circle at 14% 55%, ${theme.secondary}55 0%, transparent 48%), radial-gradient(circle at 86% 35%, ${theme.primary}70 0%, transparent 56%), linear-gradient(125deg, ${theme.primary}20 0%, transparent 52%, ${theme.primary}38 100%)`,
        }}
      />

      {/* Left diagonal national flag brush strokes aligned behind player cutout */}
      <svg
        viewBox="0 0 520 340"
        preserveAspectRatio="xMinYMid slice"
        className="pointer-events-none absolute left-0 top-0 h-full w-[340px] sm:w-[440px] opacity-85 dark:opacity-75"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="cd-stripe-fade" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="white" stopOpacity="0.15" />
            <stop offset="28%" stopColor="white" stopOpacity="1" />
            <stop offset="78%" stopColor="white" stopOpacity="0.9" />
            <stop offset="100%" stopColor="white" stopOpacity="0" />
          </linearGradient>
          <mask id="cd-stripe-mask">
            <rect width="520" height="340" fill="url(#cd-stripe-fade)" />
          </mask>
        </defs>

        <circle cx="145" cy="150" r="118" fill={theme.primary} fillOpacity="0.12" />

        <g mask="url(#cd-stripe-mask)">
          <path
            d="M-20 232 C 88 184, 196 130, 345 50 L 360 76 C 210 156, 100 210, -8 258 Z"
            fill={theme.stripes[0]}
            fillOpacity="0.85"
          />
          <path
            d="M-12 256 C 96 208, 206 154, 355 74 L 368 98 C 218 178, 108 232, 0 280 Z"
            fill={theme.stripes[1]}
            fillOpacity="0.78"
          />
          <path
            d="M-4 280 C 104 232, 214 178, 363 98 L 376 122 C 226 202, 116 256, 8 304 Z"
            fill={theme.stripes[2]}
            fillOpacity="0.82"
          />
        </g>
      </svg>

      {/* Right-side player-specific backdrop: real photo from Photos & Media (faded) or role silhouette */}
      <div className="hidden md:flex items-end justify-end absolute right-0 top-0 bottom-0 w-[440px] pointer-events-none">
        <span
          className="font-display font-black leading-none tracking-tighter text-[140px] lg:text-[176px] mr-44 mb-4 opacity-[0.12] dark:opacity-[0.18]"
          style={{ color: theme.primary }}
        >
          {watermark}
        </span>

        {showPhotoBackdrop ? (
          <div
            className="absolute right-0 top-0 bottom-0 w-[300px] lg:w-[340px] overflow-hidden"
            style={{
              WebkitMaskImage:
                'linear-gradient(to left, rgba(0,0,0,0.88) 28%, rgba(0,0,0,0.42) 72%, transparent 100%)',
              maskImage:
                'linear-gradient(to left, rgba(0,0,0,0.88) 28%, rgba(0,0,0,0.42) 72%, transparent 100%)',
            }}
          >
            <img
              src={heroImageUrl}
              alt=""
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="w-full h-full object-cover object-top opacity-45 dark:opacity-40 mix-blend-multiply dark:mix-blend-screen"
            />
            <div
              className="absolute inset-0 opacity-30"
              style={{
                background: `linear-gradient(to top, ${theme.primary}66 0%, transparent 65%)`,
              }}
            />
          </div>
        ) : (
          <div className="w-40 h-44 lg:w-44 lg:h-48 opacity-20 dark:opacity-28 mr-6 mb-3">
            <RoleSilhouette kind={roleKind} color={theme.primary} />
          </div>
        )}
      </div>
    </div>
  );
}
