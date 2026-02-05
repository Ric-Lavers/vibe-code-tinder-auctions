
import React, { useEffect, useState } from 'react';
import { UserPreferences, Vector } from '../types';
import { analyzePreferences } from '../services/geminiService';

interface StatsProps {
  preferences: UserPreferences;
}

const Stats: React.FC<StatsProps> = ({ preferences }) => {
  const [analysis, setAnalysis] = useState<string>("Analyzing your bidding patterns...");
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    const fetchAnalysis = async () => {
      setIsRefreshing(true);
      const result = await analyzePreferences(preferences);
      setAnalysis(result);
      setIsRefreshing(false);
    };
    fetchAnalysis();
  }, [preferences.swipeCount]);

  // Grouping dimensions for better UI
  const groupedDimensions = [
    { title: "Practicality & Specs", keys: ['utilitarian', 'durability', 'professionalGrade', 'brandRecognition'] },
    { title: "Prestige & Investment", keys: ['statusSignaling', 'collectibility', 'novelty'] },
    { title: "Lifestyle & Fun", keys: ['playfulness', 'recreation', 'giftingPotential', 'trendiness', 'affordability'] }
  ];

  return (
    <div className="flex-1 p-4 overflow-y-auto max-w-2xl mx-auto w-full pb-24">
      <div className="bg-slate-800/80 rounded-3xl p-6 border border-slate-700/50 mb-6 shadow-2xl backdrop-blur-md">
        <h2 className="text-xl font-black mb-4 flex items-center gap-2 text-white">
          <span className="text-pink-500">⚡</span> BIDDER PROFILE
        </h2>
        <div className="relative min-h-[80px]">
          {isRefreshing && (
            <div className="absolute inset-0 flex items-center justify-center bg-slate-800/20 backdrop-blur-[1px] rounded-xl z-10">
              <div className="w-5 h-5 border-2 border-slate-600 border-t-pink-500 rounded-full animate-spin"></div>
            </div>
          )}
          <p className="text-slate-200 leading-relaxed italic font-medium">
            "{analysis}"
          </p>
        </div>
      </div>

      <div className="space-y-6 mb-8">
        {groupedDimensions.map((group, idx) => (
          <div key={idx} className="bg-slate-800/40 rounded-3xl p-6 border border-slate-700/30">
            <h3 className="text-xs font-black uppercase tracking-widest text-slate-500 mb-6">{group.title}</h3>
            <div className="grid grid-cols-1 gap-5">
              {group.keys.map(key => {
                const val = (preferences.vector as any)[key] || 0;
                return (
                  <div key={key} className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-bold capitalize text-slate-300 tracking-tight">{key.replace(/([A-Z])/g, ' $1')}</span>
                      <span className="text-[10px] font-mono font-black text-pink-500">{(val * 100).toFixed(0)}%</span>
                    </div>
                    <div className="h-1.5 w-full bg-slate-900 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-gradient-to-r from-violet-600 to-pink-500 transition-all duration-700 ease-out"
                        style={{ width: `${val * 100}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="space-y-4">
        <h3 className="text-xs font-black uppercase tracking-widest text-slate-500 px-2">Watchlist Highlights</h3>
        <div className="grid grid-cols-3 gap-3">
          {preferences.likedItems.slice(0, 15).map(item => (
            <div key={item.objectID} className="aspect-square rounded-2xl overflow-hidden group relative border border-slate-700/50 shadow-lg">
              <img src={item.ImageURLS[0]} alt={item.ObjectTitle} className="w-full h-full object-cover grayscale-[0.2] group-hover:grayscale-0 transition-all duration-500 group-hover:scale-110" />
              
              {/* External Link Overlay for Watchlist Grid */}
              <div className="absolute top-2 right-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity">
                <a 
                  href={item.url} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="bg-black/60 backdrop-blur-md p-1.5 rounded-full border border-white/20 text-white hover:bg-black/90 transition-colors"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                  </svg>
                </a>
              </div>

              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-2 pointer-events-none">
                <span className="text-[9px] font-black text-white line-clamp-1 leading-tight">{item.ObjectTitle}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Stats;
