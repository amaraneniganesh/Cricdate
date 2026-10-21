import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Header from './components/Header';
import Matches from './pages/Matches';
import MatchDetail from './pages/MatchDetail';
import Series from './pages/Series';
import SeriesDetail from './pages/SeriesDetail';
import Calendar from './pages/Calendar';
import Teams from './pages/Teams';
import Stats from './pages/Stats';
import Rankings from './pages/Rankings';

export default function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-neutral-50 dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100 transition-colors antialiased">
        <Header />
        <main className="max-w-6xl mx-auto px-4 py-8">
          <Routes>
            <Route path="/" element={<Matches />} />
            <Route path="/matches/:matchKey" element={<MatchDetail />} />
            <Route path="/series" element={<Series />} />
            <Route path="/series/:sf" element={<SeriesDetail />} />
            <Route path="/calendar" element={<Calendar />} />
            <Route path="/teams" element={<Teams />} />
            <Route path="/stats" element={<Stats />} />
            <Route path="/rankings" element={<Rankings />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}