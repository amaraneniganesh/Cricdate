import React from 'react';

export default function SegmentControl({ options, value, onChange }) {
  return (
    <div className="inline-flex p-0.5 bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg">
      {options.map((opt) => {
        const active = value === opt.value;
        return (
          <button
            key={String(opt.value)}
            onClick={() => onChange(opt.value)}
            className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${
              active
                ? 'bg-white dark:bg-black text-black dark:text-white shadow-sm ring-1 ring-neutral-200 dark:ring-neutral-800'
                : 'text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-200'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}