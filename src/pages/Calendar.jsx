import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import SegmentControl from '../components/SegmentControl';

export default function Calendar() {
  const [calendar, setCalendar] = useState({});
  const [type, setType] = useState('all');
  const navigate = useNavigate();

  useEffect(() => {
    fetch(`https://cricdate-bnd.onrender.com/api/series/fixtures?type=${type}`)
      .then((res) => res.json())
      .then((d) => setCalendar(d.calendar || {}));
  }, [type]);

  return (
    <div className="space-y-6">
      <SegmentControl
        value={type}
        onChange={setType}
        options={[
          { label: 'All', value: 'all' },
          { label: 'International', value: 'international' },
          { label: 'Domestic', value: 'domestic' },
        ]}
      />

      <div className="space-y-6">
        {Object.entries(calendar).map(([month, fixtures]) => (
          <section key={month}>
            <h3 className="text-xs font-semibold text-neutral-400 uppercase tracking-wider mb-2.5">{month}</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
              {fixtures.map((f) => (
                <div
                  key={f.id}
                  onClick={() => navigate(`/series/${f.sf}`)}
                  className="p-3 border border-neutral-200 dark:border-neutral-800 rounded-lg hover:border-neutral-400 dark:hover:border-neutral-600 bg-white dark:bg-black cursor-pointer transition-colors"
                >
                  <p className="font-medium text-xs truncate">{f.seriesName}</p>
                  <div className="flex justify-between items-center text-[11px] text-neutral-500 mt-2">
                    <span>Host: {f.hostTeam}</span>
                    <span className="font-mono">{f.timePeriod}</span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}