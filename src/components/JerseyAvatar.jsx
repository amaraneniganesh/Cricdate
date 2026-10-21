import React, { useState } from 'react';

const shirtSvg = (code) => (
  <svg viewBox="0 0 56 56" aria-hidden="true" className="w-full h-full">
    <path
      d="M18 6 6 12l5 11 6-3v31h24V20l6 3 5-11-12-6c-1 4-5 6-10 6s-9-2-10-6z"
      className="fill-neutral-200 dark:fill-neutral-800 stroke-neutral-400 dark:stroke-neutral-600"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
    <text
      x="29"
      y="40"
      textAnchor="middle"
      fontSize="9"
      fontWeight="600"
      className="fill-neutral-500 font-mono"
    >
      {code || ''}
    </text>
  </svg>
);

export function Shirt({ teamKey, code, extra = '' }) {
  const [imgLoaded, setImgLoaded] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <span className={`pj-shirt ${extra}`}>
      {(!imgLoaded || imgFailed) && shirtSvg(code)}
      {teamKey && !imgFailed && (
        <img
          src={`https://cricdate-bnd.onrender.com/api/img?jersey=${encodeURIComponent(teamKey)}`}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          className={imgLoaded ? 'block' : 'invisible'}
          onLoad={() => setImgLoaded(true)}
          onError={() => setImgFailed(true)}
        />
      )}
    </span>
  );
}

export default function PlayerJersey({ player, team }) {
  const [headLoaded, setHeadLoaded] = useState(false);
  const [headFailed, setHeadFailed] = useState(false);

  const initials = String(player?.name || player?.shortName || '?')
    .trim()
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const playerKey = player?.key || player?.id;

  return (
    <span className="pj">
      <Shirt teamKey={team?.key} code={team?.shortName} />
      <span className="pj-head">
        {(!headLoaded || headFailed) && <span>{initials}</span>}
        {playerKey && !headFailed && (
          <img
            src={`https://cricdate-bnd.onrender.com/api/img?player=${encodeURIComponent(playerKey)}`}
            alt=""
            loading="lazy"
            referrerPolicy="no-referrer"
            className={headLoaded ? 'block' : 'invisible'}
            onLoad={() => setHeadLoaded(true)}
            onError={() => setHeadFailed(true)}
          />
        )}
      </span>
    </span>
  );
}