import React from 'react';

export default function Flag({ src, name, size = 'w-6 h-6', textSize = 'text-[10px]' }) {
  const initials = String(name || '?')
    .trim()
    .split(/\s+/)
    .map(w => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div
      className={`relative ${size} rounded-full flex-none overflow-hidden bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-800 flex items-center justify-center font-mono font-bold text-neutral-500 shadow-sm`}
    >
      <span className={textSize}>{initials}</span>
      {src && (
        <img
          src={src}
          alt={name || ''}
          loading="lazy"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
        />
      )}
    </div>
  );
}