
import React from 'react';

const Navbar: React.FC = () => {
  return (
    <header className="h-16 px-6 flex items-center justify-between bg-slate-900 border-b border-slate-800 z-50">
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 bg-gradient-to-tr from-pink-500 to-violet-500 rounded-lg flex items-center justify-center shadow-lg shadow-pink-500/20">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-white" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" clipRule="evenodd" />
          </svg>
        </div>
        <h1 className="text-xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">
          VibeCheck
        </h1>
      </div>
      <button className="text-sm font-medium text-slate-400 hover:text-white transition-colors">
        Login
      </button>
    </header>
  );
};

export default Navbar;
