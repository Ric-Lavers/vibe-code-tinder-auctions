
import React, { useState, useRef } from 'react';
import { AlgoliaHit } from '../types';

interface SwipeCardProps {
  item: AlgoliaHit;
  active: boolean;
  matchScore?: number;
  onSwipe: (direction: 'left' | 'right') => void;
}

const SwipeCard: React.FC<SwipeCardProps> = ({ item, active, matchScore, onSwipe }) => {
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [rotation, setRotation] = useState(0);
  const startPos = useRef({ x: 0, y: 0 });
  const SWIPE_THRESHOLD = 120;

  const handleStart = (clientX: number, clientY: number) => {
    if (!active) return;
    setIsDragging(true);
    startPos.current = { x: clientX, y: clientY };
  };

  const handleMove = (clientX: number, clientY: number) => {
    if (!isDragging || !active) return;
    const deltaX = clientX - startPos.current.x;
    const deltaY = clientY - startPos.current.y;
    setPosition({ x: deltaX, y: deltaY });
    setRotation(deltaX * 0.05);
  };

  const handleEnd = () => {
    if (!isDragging || !active) return;
    setIsDragging(false);

    if (Math.abs(position.x) > SWIPE_THRESHOLD) {
      const direction = position.x > 0 ? 'right' : 'left';
      onSwipe(direction);
    } else {
      setPosition({ x: 0, y: 0 });
      setRotation(0);
    }
  };

  const onTouchStart = (e: React.TouchEvent) => handleStart(e.touches[0].clientX, e.touches[0].clientY);
  const onTouchMove = (e: React.TouchEvent) => handleMove(e.touches[0].clientX, e.touches[0].clientY);
  const onTouchEnd = handleEnd;

  const onMouseDown = (e: React.MouseEvent) => handleStart(e.clientX, e.clientY);
  const onMouseMove = (e: React.MouseEvent) => handleMove(e.clientX, e.clientY);
  const onMouseUp = handleEnd;

  const opacity = active ? 1 : 0.4;
  const scale = active ? 1 : 0.92;
  const transition = isDragging ? 'none' : 'transform 0.6s cubic-bezier(0.175, 0.885, 0.32, 1.275), opacity 0.3s ease';

  const imageSrc = (item.ImageURLS && item.ImageURLS.length > 0) 
    ? item.ImageURLS[0] 
    : `https://via.placeholder.com/600x800?text=${encodeURIComponent(item.ObjectTitle)}`;

  const scorePercentage = Math.round((matchScore ?? 0.5) * 100);
  const isHighMatch = scorePercentage >= 85;

  return (
    <div
      className="absolute inset-0 select-none cursor-grab active:cursor-grabbing touch-none"
      style={{
        transform: `translate(${position.x}px, ${position.y}px) rotate(${rotation}deg) scale(${scale})`,
        transition,
        zIndex: active ? 10 : 0,
        opacity,
      }}
      onMouseDown={onMouseDown}
      onMouseMove={onMouseMove}
      onMouseUp={onMouseUp}
      onMouseLeave={onMouseUp}
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
    >
      <div className="w-full h-full bg-slate-800 rounded-3xl overflow-hidden shadow-2xl border border-slate-700/50 flex flex-col group">
        <div className="relative flex-1 bg-slate-900">
          <img 
            src={imageSrc} 
            alt={item.ObjectTitle} 
            className="w-full h-full object-cover pointer-events-none"
            loading="eager"
            onError={(e) => {
              (e.target as HTMLImageElement).src = `https://via.placeholder.com/600x800?text=Image+Load+Error`;
            }}
          />
          
          <div 
            className="absolute top-10 right-10 border-4 border-emerald-500 rounded-xl px-4 py-2 text-emerald-500 font-black text-3xl rotate-12 transition-opacity pointer-events-none bg-black/10 backdrop-blur-sm"
            style={{ opacity: Math.max(0, Math.min(1, (position.x - 30) / 120)) }}
          >
            LIKE
          </div>
          <div 
            className="absolute top-10 left-10 border-4 border-rose-500 rounded-xl px-4 py-2 text-rose-500 font-black text-3xl -rotate-12 transition-opacity pointer-events-none bg-black/10 backdrop-blur-sm"
            style={{ opacity: Math.max(0, Math.min(1, (-position.x - 30) / 120)) }}
          >
            NOPE
          </div>

          <div className="absolute top-4 left-4 flex flex-col gap-2">
            <div className="bg-black/60 backdrop-blur-lg px-3 py-1.5 rounded-full border border-white/10 text-xs font-bold text-white shadow-lg w-fit">
              ${item.ObjectPrice > 0 ? item.ObjectPrice.toLocaleString() : 'Auction'}
            </div>
            {matchScore !== undefined && (
              <div className={`
                backdrop-blur-lg px-3 py-1.5 rounded-full border text-[10px] font-black text-white shadow-lg flex items-center gap-1.5 w-fit transition-all duration-500
                ${isHighMatch ? 'bg-pink-600 border-pink-400 scale-110 shadow-pink-500/40 ring-2 ring-pink-500/20' : 'bg-slate-800/80 border-slate-600'}
              `}>
                <span className={`w-1.5 h-1.5 rounded-full animate-pulse ${isHighMatch ? 'bg-white' : 'bg-pink-500'}`}></span>
                {scorePercentage}% MATCH
              </div>
            )}
          </div>

          <div className="absolute top-4 right-4 z-20">
            <a 
              href={item.url} 
              target="_blank" 
              rel="noopener noreferrer" 
              onClick={(e) => e.stopPropagation()}
              className="bg-slate-950/40 hover:bg-slate-950/80 backdrop-blur-md p-2.5 rounded-full border border-white/20 text-white transition-all shadow-xl active:scale-90 flex items-center justify-center"
              title="View on Grays"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
              </svg>
            </a>
          </div>

          <div className="absolute bottom-0 left-0 right-0 p-8 bg-gradient-to-t from-slate-950 via-slate-950/80 to-transparent">
            <div className="flex items-center gap-2 mb-2">
              <span className="bg-pink-500 w-2 h-2 rounded-full animate-pulse"></span>
              <span className="text-pink-400 text-[10px] uppercase tracking-[0.2em] font-black">
                {item.Category}
              </span>
            </div>
            <h3 className="text-2xl font-black text-white mb-2 leading-tight line-clamp-2 drop-shadow-md">
              {item.ObjectTitle}
            </h3>
            <p className="text-slate-300 text-sm line-clamp-2 leading-relaxed font-medium">
              {item.SALE_SHRT_DESC}
            </p>
          </div>
        </div>
        
        <div className="p-4 bg-slate-900/40 backdrop-blur-md flex flex-wrap gap-2 border-t border-slate-800/50 min-h-[52px]">
           {Object.entries(item.vector).map(([key, val]) => (
             (val as number) > 0.7 && (
               <span key={key} className="text-[9px] uppercase tracking-wider font-black px-2.5 py-1 rounded-md bg-slate-800 text-slate-400 border border-slate-700/50">
                 #{key}
               </span>
             )
           ))}
        </div>
      </div>
    </div>
  );
};

export default SwipeCard;
