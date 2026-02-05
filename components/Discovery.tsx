
import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { AlgoliaHit, Vector } from '../types';
import { fetchAlgoliaHits } from '../services/algoliaMock';
import { vectorizeHits } from '../services/geminiService';
import SwipeCard from './SwipeCard';

interface DiscoveryProps {
  onSwipe: (item: AlgoliaHit, direction: 'left' | 'right') => void;
  userVector: Vector;
}

/**
 * Calculates a match score between 0 and 1 based on Euclidean distance.
 */
const calculateMatchScore = (userVec: Vector, itemVec: Vector): number => {
  let sumSquares = 0;
  const keys = Object.keys(userVec) as Array<keyof Vector>;
  keys.forEach(key => {
    const uVal = userVec[key] ?? 0.5;
    const iVal = itemVec[key] ?? 0.5;
    const diff = uVal - iVal;
    sumSquares += diff * diff;
  });
  const distance = Math.sqrt(sumSquares);
  const maxDist = Math.sqrt(keys.length);
  return Math.max(0, 1 - (distance / maxDist));
};

const Discovery: React.FC<DiscoveryProps> = ({ onSwipe, userVector }) => {
  const [items, setItems] = useState<AlgoliaHit[]>([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(0);
  const isFetchingRef = useRef(false);
  const enrichedIdsRef = useRef<Set<string>>(new Set());
  const enrichmentQueueRef = useRef<AlgoliaHit[]>([]);
  const isEnrichingRef = useRef(false);

  const sortRemainingItems = useCallback((currentItems: AlgoliaHit[], uVec: Vector) => {
    if (currentItems.length <= 1) return currentItems;
    
    // Keep the top card fixed for UI stability
    const topItem = currentItems[0];
    const rest = currentItems.slice(1);
    
    // Aggressive sorting: prioritizing the absolute best matches from the entire buffer
    const sortedRest = [...rest].sort((a, b) => {
      const scoreA = calculateMatchScore(uVec, a.vector);
      const scoreB = calculateMatchScore(uVec, b.vector);
      return scoreB - scoreA;
    });
    
    return [topItem, ...sortedRest];
  }, []);

  const loadMore = useCallback(async () => {
    if (isFetchingRef.current) return;
    isFetchingRef.current = true;
    setLoading(true);
    try {
      // Increased hitsPerPage to 40 to provide a much larger pool for aggressive re-ranking
      const nextHits = await fetchAlgoliaHits(page, 40);
      setItems(prev => {
        const combined = [...prev, ...nextHits];
        return sortRemainingItems(combined, userVector);
      });
      setPage(p => p + 1);
      
      // Add to enrichment queue
      enrichmentQueueRef.current = [...enrichmentQueueRef.current, ...nextHits];
      processEnrichmentQueue();
    } catch (err) {
      console.error("Discovery: Failed to fetch hits", err);
    } finally {
      setLoading(false);
      isFetchingRef.current = false;
    }
  }, [page, userVector, sortRemainingItems]);

  const processEnrichmentQueue = async () => {
    if (isEnrichingRef.current || enrichmentQueueRef.current.length === 0) return;
    isEnrichingRef.current = true;

    while (enrichmentQueueRef.current.length > 0) {
      const toProcess = enrichmentQueueRef.current.splice(0, 5); // Process in batches of 5
      const filtered = toProcess.filter(h => !enrichedIdsRef.current.has(h.objectID));
      
      if (filtered.length > 0) {
        try {
          const vectorsMap = await vectorizeHits(filtered);
          if (Object.keys(vectorsMap).length > 0) {
            setItems(prev => {
              const updated = prev.map(item => {
                if (vectorsMap[item.objectID]) {
                  enrichedIdsRef.current.add(item.objectID);
                  return { ...item, vector: { ...item.vector, ...vectorsMap[item.objectID] } };
                }
                return item;
              });
              return sortRemainingItems(updated, userVector);
            });
          }
        } catch (e) {
          console.error("Discovery: Enrichment failed", e);
        }
        
        // CRITICAL: 2 second cooldown between Gemini calls to prevent 429 quota errors
        await new Promise(resolve => setTimeout(resolve, 2000));
      }
    }
    
    isEnrichingRef.current = false;
  };

  useEffect(() => {
    loadMore();
  }, []);

  useEffect(() => {
    // When the user vector changes via a swipe, re-sort the entire buffer aggressively
    setItems(prev => sortRemainingItems(prev, userVector));
  }, [userVector, sortRemainingItems]);

  const handleCardSwipe = (direction: 'left' | 'right') => {
    const swipedItem = items[0];
    if (swipedItem) {
      onSwipe(swipedItem, direction);
      setItems(prev => prev.slice(1));
    }
  };

  useEffect(() => {
    // Aggressive buffer: maintain at least 15 items ready to go
    if (items.length < 15 && !loading && !isFetchingRef.current) {
      loadMore();
    }
  }, [items.length, loading, loadMore]);

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-4 relative">
      {items.length > 0 ? (
        <div className="w-full max-w-md h-[600px] relative swipe-card-container">
          {items.slice(0, 4).reverse().map((item, index) => {
            const currentSlice = items.slice(0, 4);
            const isTop = index === currentSlice.length - 1;
            const matchScore = calculateMatchScore(userVector, item.vector);
            
            return (
              <SwipeCard 
                key={item.objectID} 
                item={item} 
                active={isTop}
                matchScore={matchScore}
                onSwipe={handleCardSwipe}
              />
            );
          })}
        </div>
      ) : (
        <div className="flex flex-col items-center gap-4 text-slate-400">
          <div className="w-12 h-12 border-4 border-slate-700 border-t-pink-500 rounded-full animate-spin"></div>
          <p className="font-medium animate-pulse text-sm uppercase tracking-widest text-center">
            {loading ? "Sourcing high-match lots..." : "Refining your feed..."}
          </p>
        </div>
      )}

      <div className="mt-8 flex items-center gap-6 z-10">
        <button 
          onClick={() => handleCardSwipe('left')}
          className="w-16 h-16 rounded-full border-2 border-slate-700 flex items-center justify-center text-slate-400 hover:bg-slate-800 hover:text-red-400 hover:border-red-400/50 transition-all active:scale-90 shadow-lg"
          title="Dislike"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
        <button 
          onClick={() => handleCardSwipe('right')}
          className="w-20 h-20 rounded-full border-2 border-slate-700 bg-slate-800 flex items-center justify-center text-slate-400 hover:bg-slate-800 hover:text-emerald-400 hover:border-emerald-400/50 transition-all active:scale-95 shadow-2xl"
          title="Like"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
          </svg>
        </button>
      </div>
    </div>
  );
};

export default Discovery;
