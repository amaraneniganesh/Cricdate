import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronRight, Trophy, Calendar } from 'lucide-react';
import Badge from '../components/Badge';
import { apiUrl } from '../config/api';
import { applySeo } from '../utils/seo';

export default function Series() {
  const [series, setSeries] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    applySeo({
      title: 'Cricdate | Series',
      description: 'Browse upcoming and ongoing international and domestic cricket series, tours, and tournaments on CricDate.',
      path: '/series',
    });
    fetch(apiUrl('/api/series/upcoming'))
      .then((res) => res.json())
      .then((d) => {
        setSeries(d.series || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-6 md-rise">
        <div className="h-8 w-60 md-skel rounded-md" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-44 md-skel" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 md-rise">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-neutral-200">
        <div>
          <span className="md-label">TOURNAMENT ARCHIVE</span>
          <h1 className="font-display text-3xl sm:text-4xl tracking-wide text-black flex items-center gap-2.5">
            <Trophy className="w-6 h-6 text-amber-600" />
            <span>FEATURED & UPCOMING SERIES</span>
          </h1>
        </div>
        <span className="md-tag md-tag-cyan">
          {series.length} TOURNAMENTS
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {series.map((s) => (
          <div
            key={s.sf}
            onClick={() => navigate(`/series/${s.sf}`)}
            className="md-card p-5 cursor-pointer flex flex-col justify-between group hover:border-black transition-all"
          >
            <div>
              <div className="flex items-center justify-between mb-3 gap-2">
                <Badge status={s.status} />
                <span className="md-tag md-tag-gold font-mono text-[10px]">
                  {(s.formats || []).join(' • ') || 'CRICKET'}
                </span>
              </div>
              <h3 className="font-hud font-bold text-lg text-black group-hover:text-sky-600 transition-colors leading-snug line-clamp-2">
                {s.title}
              </h3>
              <div className="flex items-center gap-1.5 text-xs font-mono text-neutral-500 mt-3">
                <Calendar className="w-3.5 h-3.5 text-red-600" />
                <span>
                  {s.startDate?.slice(0, 10)} → {s.endDate?.slice(0, 10)}
                </span>
              </div>
            </div>

            <div className="pt-4 mt-4 border-t border-neutral-200 flex items-center justify-between text-xs font-hud font-bold uppercase tracking-wider text-neutral-500 group-hover:text-sky-600 transition-colors">
              <span>View Standings & Matches</span>
              <ChevronRight className="w-4 h-4 transform group-hover:translate-x-1 transition-transform text-sky-600" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}