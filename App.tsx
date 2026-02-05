
import React, { useState, useEffect, useCallback } from 'react';
import { HashRouter, Routes, Route, Link, useLocation } from 'react-router-dom';
import { UserPreferences, AlgoliaHit, Vector } from './types';
import Discovery from './components/Discovery';
import Stats from './components/Stats';
import Navbar from './components/Navbar';

const INITIAL_VECTOR: Vector = {
  utilitarian: 0.5,
  durability: 0.5,
  statusSignaling: 0.5,
  affordability: 0.5,
  novelty: 0.5,
  trendiness: 0.5,
  playfulness: 0.5,
  giftingPotential: 0.5,
  recreation: 0.5,
  brandRecognition: 0.5,
  collectibility: 0.5,
  professionalGrade: 0.5,
};

const App: React.FC = () => {
  const [prefs, setPrefs] = useState<UserPreferences>(() => {
    const saved = localStorage.getItem('vibecheck_prefs');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error("Failed to load prefs", e);
      }
    }
    return {
      vector: INITIAL_VECTOR,
      swipeCount: 0,
      likedItems: [],
      dislikedItems: [],
    };
  });

  useEffect(() => {
    localStorage.setItem('vibecheck_prefs', JSON.stringify(prefs));
  }, [prefs]);

  const handleSwipe = useCallback((item: AlgoliaHit, direction: 'left' | 'right') => {
    setPrefs(prev => {
      const isLike = direction === 'right';
      // Aggressive learning weight: 0.35 (previous was 0.15)
      // This makes the vector move much faster towards liked styles
      const weight = isLike ? 0.35 : 0.2; 
      
      const newVector = { ...prev.vector };
      Object.keys(newVector).forEach(key => {
        const k = key as keyof Vector;
        const itemVal = item.vector[k] ?? 0.5;
        
        if (isLike) {
          // Strong pull towards liked item attributes
          newVector[k] = newVector[k] * (1 - weight) + itemVal * weight;
        } else {
          // Push away from disliked item attributes
          const pushWeight = weight * 0.7;
          const diff = newVector[k] - itemVal;
          newVector[k] = newVector[k] + (diff * pushWeight);
        }
        // Clamping
        newVector[k] = Math.max(0, Math.min(1, newVector[k]));
      });

      return {
        ...prev,
        vector: newVector,
        swipeCount: prev.swipeCount + 1,
        likedItems: isLike ? [item, ...prev.likedItems].slice(0, 50) : prev.likedItems,
        dislikedItems: !isLike ? [item, ...prev.dislikedItems].slice(0, 50) : prev.dislikedItems,
      };
    });
  }, []);

  return (
    <HashRouter>
      <div className="flex flex-col min-h-screen bg-slate-900 text-slate-100 overflow-hidden">
        <Navbar />
        
        <main className="flex-1 relative overflow-hidden flex flex-col">
          <Routes>
            <Route path="/" element={<Discovery onSwipe={handleSwipe} userVector={prefs.vector} />} />
            <Route path="/preferences" element={<Stats preferences={prefs} />} />
          </Routes>
        </main>

        <footer className="h-16 border-t border-slate-800 flex items-center justify-around px-4 bg-slate-900/80 backdrop-blur-md z-50">
          <Link to="/" className="flex flex-col items-center gap-1 opacity-70 hover:opacity-100 transition-opacity">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
            </svg>
            <span className="text-[10px] font-bold uppercase tracking-tighter">Explore</span>
          </Link>
          <Link to="/preferences" className="flex flex-col items-center gap-1 opacity-70 hover:opacity-100 transition-opacity">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
            <span className="text-[10px] font-bold uppercase tracking-tighter">My Vibe</span>
          </Link>
        </footer>
      </div>
    </HashRouter>
  );
};

export default App;
