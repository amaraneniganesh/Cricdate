import React from 'react';

export default function SegmentControl({ options, value, onChange }) {
  return (
    <div className="inline-flex items-center gap-1.5 p-1 bg-white/[0.03] border border-white/[0.08] rounded-xl backdrop-blur-md overflow-x-auto scrollbar-none max-w-full">
      {options.map((opt) => {
        const active = value === opt.value;
        return (
          <button
            key={String(opt.value)}
            onClick={() => onChange(opt.value)}
            className={`px-3.5 py-1.5 text-xs font-hud font-bold tracking-wider uppercase rounded-lg transition-all cursor-pointer whitespace-nowrap ${
              active
                ? 'bg-gradient-to-r from-[#ff2b4a] to-[#a3001c] text-white shadow-[0_4px_15px_-4px_rgba(255,43,74,0.7)]'
                : 'text-[#7d8099] hover:text-[#f5f6ff] hover:bg-white/[0.04]'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}