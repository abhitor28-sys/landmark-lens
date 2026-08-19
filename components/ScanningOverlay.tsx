import React from 'react';
import { AppState } from '../types';

interface ScanningOverlayProps {
  appState: AppState;
}

const ScanningOverlay: React.FC<ScanningOverlayProps> = ({ appState }) => {
  if (appState === AppState.IDLE || appState === AppState.SHOWING_RESULT) return null;

  const getMessage = () => {
    switch (appState) {
      case AppState.ANALYZING_IMAGE: return "Identifying Landmark...";
      case AppState.FETCHING_HISTORY: return "Fetching History & Facts...";
      case AppState.GENERATING_AUDIO: return "Generating Audio Guide...";
      default: return "Processing...";
    }
  };

  return (
    <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-black/60 backdrop-blur-sm">
      {/* Scanning Reticle */}
      <div className="relative w-64 h-64 border border-blue-500/30 rounded-lg overflow-hidden">
        <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-blue-400 rounded-tl-lg"></div>
        <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-blue-400 rounded-tr-lg"></div>
        <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-blue-400 rounded-bl-lg"></div>
        <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-blue-400 rounded-br-lg"></div>
        
        {/* Scanning Line */}
        <div className="absolute w-full h-1 bg-blue-400/80 shadow-[0_0_15px_rgba(96,165,250,0.8)] animate-scan top-0"></div>
      </div>

      <div className="mt-8 flex flex-col items-center gap-3">
        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-white"></div>
        <p className="text-lg font-medium text-white tracking-wide animate-pulse">
          {getMessage()}
        </p>
      </div>

      <style>{`
        @keyframes scan {
          0% { top: 0%; opacity: 0; }
          10% { opacity: 1; }
          90% { opacity: 1; }
          100% { top: 100%; opacity: 0; }
        }
        .animate-scan {
          animation: scan 2s linear infinite;
        }
      `}</style>
    </div>
  );
};

export default ScanningOverlay;
