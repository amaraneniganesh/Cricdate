import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar as CalendarIcon, MapPin, Clock, ChevronRight } from 'lucide-react';
import SegmentControl from '../components/SegmentControl';

export default function Calendar() {
  const [calendar, setCalendar] = useState({});
  const [type, setType] = useState('all');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    setLoading(true);
    fetch(`https://cricdate-bnd.onrender.com/api/series/fixtures?type=${type}`)
      .then((res) => res.json())
      .then((d) => {
        setCalendar(d.calendar || {});
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [type]);

  return (
    <div className="space-y-7 md-rise">
      {/* Title & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/[0.08]">
        <div>
          <span className="md-label">SEASON SCHEDULE</span>
          <h1 className="font-display text-3xl sm:text-4xl tracking-wide text-[#f5f6ff] flex items-center gap-2.5">
            <CalendarIcon className="w-6 h-6 text-[#1fe0ff]" />
            <span>CRICKET FIXTURES CALENDAR</span>
          </h1>
        </div>
        <div>
          <SegmentControl
            value={type}
            onChange={setType}
            options={[
              { label: 'All Fixtures', value: 'all' },
              { label: 'International', value: 'international' },
              { label: 'Domestic', value: 'domestic' },
            ]}
          />
        </div>
      </div>

      {loading ? (
        <div className="space-y-6">
          <div className="h-6 w-32 md-skel rounded" />
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-28 md-skel" />
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-8">
          {Object.entries(calendar).map(([month, fixtures]) => (
            <section key={month} className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="md-dot md-dot-cyan" />
                <h3 className="font-display text-xl tracking-wider uppercase text-[#f5f6ff] flex items-center gap-2">
                  <span>{month}</span>
                  <span className="text-xs font-mono text-[#7d8099] font-normal">
                    ({fixtures?.length || 0} Events)
                  </span>
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
                {fixtures.map((f) => (
                  <div
                    key={f.id}
                    onClick={() => navigate(`/series/${f.sf}`)}
                    className="md-card p-4 cursor-pointer flex flex-col justify-between group hover:border-[#1fe0ff]/50 transition-all"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="md-tag md-tag-gold font-mono text-[9px]">
                          {f.hostTeam ? `HOST: ${f.hostTeam}` : 'FIXTURE'}
                        </span>
                        <span className="text-[10px] font-mono text-[#7d8099] flex items-center gap-1">
                          <Clock className="w-3 h-3 text-[#ffc23d]" />
                          <span>{f.timePeriod}</span>
                        </span>
                      </div>
                      <p className="font-hud font-bold text-sm text-[#f5f6ff] group-hover:text-[#1fe0ff] transition-colors line-clamp-2">
                        {f.seriesName}
                      </p>
                    </div>

                    <div className="pt-3 mt-3 border-t border-white/[0.06] flex items-center justify-between text-[11px] font-hud font-bold tracking-wider uppercase text-[#7d8099] group-hover:text-[#1fe0ff]">
                      <span>View Fixture</span>
                      <ChevronRight className="w-3.5 h-3.5 transform group-hover:translate-x-1 transition-transform text-[#1fe0ff]" />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}