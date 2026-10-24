import React from 'react';

export default function Badge({ status, text }) {
  const isDigitOrCode = text && (/^\d+$/.test(String(text).trim()) || /^[bow]$/i.test(String(text).trim()));
  const safeText = isDigitOrCode ? null : text;

  if (status === 'live') {
    return (
      <span className="md-tag md-tag-red shadow-[0_0_14px_rgba(255,43,74,0.6)]">
        <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
        <span>{safeText || 'LIVE'}</span>
      </span>
    );
  }

  if (status === 'completed') {
    return (
      <span className="md-tag bg-[#1fe0ff]/15 text-[#1fe0ff] border border-[#1fe0ff]/30 shadow-[0_0_10px_rgba(31,224,255,0.2)]">
        <span>{safeText || 'RESULT'}</span>
      </span>
    );
  }

  return (
    <span className="md-tag md-tag-mute border border-white/10">
      <span>{safeText || 'UPCOMING'}</span>
    </span>
  );
}