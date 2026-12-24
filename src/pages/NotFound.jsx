import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { applySeo } from '../utils/seo';

export default function NotFound() {
  useEffect(() => {
    applySeo({
      title: 'CricDate | Page Not Found',
      description: 'The requested cricket page could not be found on CricDate.',
      path: '/404',
      isPublic: false,
    });
  }, []);

  return (
    <div className="py-20 text-center space-y-4">
      <div className="font-display text-6xl text-black dark:text-white">404</div>
      <h1 className="text-lg font-bold text-black dark:text-white">Page Not Found</h1>
      <p className="text-xs font-mono text-neutral-500 max-w-md mx-auto">
        The match, series, or page you requested does not exist or has moved.
      </p>
      <div className="pt-2">
        <Link to="/" className="md-btn md-btn-red inline-flex items-center gap-2">
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Matches</span>
        </Link>
      </div>
    </div>
  );
}
