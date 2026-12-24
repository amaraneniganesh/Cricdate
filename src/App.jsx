import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import Header from './components/Header';
import Matches from './pages/Matches';
import MatchDetail from './pages/MatchDetail';
import Series from './pages/Series';
import SeriesDetail from './pages/SeriesDetail';
import Calendar from './pages/Calendar';
import Teams from './pages/Teams';
import Stats from './pages/Stats';
import Rankings from './pages/Rankings';
import PlayerDetail from './pages/PlayerDetail';
import NotFound from './pages/NotFound';

export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <div className="min-h-screen app-atmosphere text-black dark:text-zinc-100 bg-white dark:bg-zinc-950 antialiased selection:bg-black selection:text-white dark:selection:bg-white dark:selection:text-black flex flex-col transition-colors duration-200">
          <Header />
          <main className="max-w-6xl w-full mx-auto px-3 sm:px-4 py-6 md:py-8 flex-1">
            <Routes>
              <Route path="/" element={<Matches />} />
              <Route path="/matches/:matchKey" element={<MatchDetail />} />
              <Route path="/player/:playerKey" element={<PlayerDetail />} />
              <Route path="/series" element={<Series />} />
              <Route path="/series/:sf" element={<SeriesDetail />} />
              <Route path="/calendar" element={<Calendar />} />
              <Route path="/teams" element={<Teams />} />
              <Route path="/stats" element={<Stats />} />
              <Route path="/rankings" element={<Rankings />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </main>
        </div>
      </BrowserRouter>
    </ThemeProvider>
  );
}