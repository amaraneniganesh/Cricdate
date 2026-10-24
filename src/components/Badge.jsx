import React from 'react';

export function formatLiveAction(str) {
  if (!str || typeof str !== 'string') return '';
  const trimmed = str.replace(/^\^+/, '').trim();
  const lower = trimmed.toLowerCase();

  const ACTION_MAP = {
    b: 'Ball',
    ball: 'Ball',
    bia: 'Ball in air',
    air: 'Ball in air',
    'ball in air': 'Ball in air',
    'in the air': 'Ball in air',
    o: 'Over',
    ov: 'Over',
    over: 'Over',
    w: 'Wicket',
    wkt: 'Wicket',
    wicket: 'Wicket',
    '1': '1 run',
    '2': '2 runs',
    '3': '3 runs',
    '4': 'Four',
    '6': 'Six',
    nb: 'No Ball',
    wd: 'Wide',
    cd: 'Catch Drop',
    lb: 'Lunch Break',
    tb: 'Tea Break',
    st: 'Stumps',
    rain: 'Rain Delay',
    db: 'Drinks Break',
    ib: 'Innings Break',
    e: 'Players Entering',
    wmo: 'Wicket Maiden Over',
    int: 'Interrupted',
  };

  if (ACTION_MAP[lower]) return ACTION_MAP[lower];

  if (/^\d+$/.test(trimmed)) {
    const num = parseInt(trimmed, 10);
    if (num === 0) return 'Dot Ball';
    if (num === 1) return '1 run';
    if (num === 4) return 'Four';
    if (num === 6) return 'Six';
    return `${num} runs`;
  }

  return trimmed;
}

export default function Badge({ status, text }) {
  const formatted = formatLiveAction(text);

  if (status === 'live') {
    const isSpecialAction = /air|over|wicket|run|ball|four|six|no ball|wide/i.test(formatted);
    return (
      <span className={`md-tag md-tag-red ${isSpecialAction ? 'animate-pulse' : ''} shadow-[0_0_14px_rgba(255,43,74,0.6)]`}>
        <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
        <span className="font-bold tracking-wider uppercase">{formatted || 'LIVE'}</span>
      </span>
    );
  }

  if (status === 'completed') {
    return (
      <span className="md-tag bg-[#1fe0ff]/15 text-[#1fe0ff] border border-[#1fe0ff]/30 shadow-[0_0_10px_rgba(31,224,255,0.2)]">
        <span>{formatted || 'RESULT'}</span>
      </span>
    );
  }

  return (
    <span className="md-tag md-tag-mute border border-white/10">
      <span>{formatted || 'UPCOMING'}</span>
    </span>
  );
}