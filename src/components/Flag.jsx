import React from 'react';

// src/components/Flag.jsx (or wherever Flag is defined)
const API_BASE = 'https://cricdate-bnd.onrender.com';

export default function Flag({ src, name, size = 'w-6 h-6', textSize = 'text-xs' }) {
  // If src is relative (starts with /api or /), prepend the backend origin
  const resolvedSrc = src?.startsWith('http')
    ? src
    : src?.startsWith('/')
    ? `${API_BASE}${src}`
    : src
    ? `${API_BASE}/${src}`
    : null;

  if (!resolvedSrc) {
    return (
      <div className={`${size} rounded-full bg-neutral-200 dark:bg-neutral-800 flex items-center justify-center font-bold ${textSize}`}>
        {name ? name.slice(0, 2).toUpperCase() : '?'}
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={name || 'Team flag'}
      className={`${size} object-contain rounded-full flex-none`}
      onError={(e) => {
        // Optional fallback if image fails to load
        e.currentTarget.style.display = 'none';
      }}
    />
  );
}