import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import Badge from '../components/Badge';

export default function Series() {
  const [series, setSeries] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetch('`https://cricdate-bnd.onrender.com/api/series/upcoming')
      .then((res) => res.json())
      .then((d) => {
        setSeries(d.series || []);
        setLoading(false);
      });
  }, []);

  if (loading) return <div className="text-xs text-neutral-500">Loading series…</div>;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
      {series.map((s) => (
        <div
          key={s.sf}
          onClick={() => navigate(`/series/${s.sf}`)}
          className="p-4 rounded-lg border border-neutral-200 dark:border-neutral-800 hover:border-neutral-400 dark:hover:border-neutral-600 bg-white dark:bg-black cursor-pointer transition-all flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between mb-2">
              <Badge status={s.status} />
              <span className="text-[11px] font-mono text-neutral-400">{(s.formats || []).join(', ')}</span>
            </div>
            <h3 className="font-semibold text-sm mb-1">{s.title}</h3>
            <p className="text-xs font-mono text-neutral-500">{s.startDate?.slice(0, 10)} → {s.endDate?.slice(0, 10)}</p>
          </div>
          <span className="text-xs font-medium text-neutral-900 dark:text-neutral-100 mt-4 flex items-center gap-1">
            View standings & matches <ChevronRight className="w-3 h-3" />
          </span>
        </div>
      ))}
    </div>
  );
}