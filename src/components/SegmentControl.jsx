import React from 'react';

export default function SegmentControl({ options, value, onChange }) {
  return (
    <div className="inline-flex items-center gap-1 p-1 bg-neutral-100 border border-neutral-200 rounded-xl overflow-x-auto scrollbar-none max-w-full">
      {options.map((opt) => {
        const active = value === opt.value;
        return (
          <button
            key={String(opt.value)}
            onClick={() => onChange(opt.value)}
            className={`px-3.5 py-1.5 text-xs font-bold tracking-wider uppercase rounded-lg transition-all cursor-pointer whitespace-nowrap ${
              active
                ? 'bg-black text-white shadow-xs'
                : 'text-neutral-600 hover:text-black hover:bg-white'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
