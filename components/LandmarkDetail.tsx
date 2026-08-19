import React from 'react';
import { LandmarkData } from '../types';
import AudioPlayer from './AudioPlayer';
import { SparkleIcon, ChevronDownIcon, TrashIcon } from './Icons';

interface LandmarkDetailProps {
  data: LandmarkData;
  onClose: () => void;
  onDelete?: (id: string) => void;
  isHistoryView?: boolean;
}

const LandmarkDetail: React.FC<LandmarkDetailProps> = ({ data, onClose, onDelete, isHistoryView = false }) => {
  return (
    <div className="bg-gray-900/95 backdrop-blur-xl border-t border-white/10 rounded-t-[2.5rem] p-6 pb-10 shadow-2xl animate-slide-up h-[90vh] flex flex-col absolute bottom-0 left-0 right-0 z-40 transition-transform">
      {/* Handle / Header */}
      <div className="w-full flex justify-center mb-2" onClick={onClose}>
         <div className="w-12 h-1.5 bg-white/20 rounded-full cursor-pointer hover:bg-white/30 transition-colors"></div>
      </div>
      
      <div className="flex items-center justify-between mb-4">
        <div>
           {isHistoryView && (
             <span className="text-xs font-mono text-gray-500 mb-1 block">
               {new Date(data.timestamp).toLocaleDateString()}
             </span>
           )}
           <h2 className="text-3xl font-bold text-white leading-tight pr-4">
             {data.name}
           </h2>
        </div>
        <div className="flex gap-2">
            {onDelete && (
                <button onClick={() => onDelete(data.id)} className="p-2 bg-red-500/10 rounded-full text-red-400 hover:bg-red-500/20">
                    <TrashIcon className="w-5 h-5" />
                </button>
            )}
            <button onClick={onClose} className="p-2 bg-white/5 rounded-full text-white hover:bg-white/10">
                <ChevronDownIcon className="w-6 h-6" />
            </button>
        </div>
      </div>

      <div className="overflow-y-auto custom-scrollbar flex-1 pb-20">
        {/* Media Carousel (User Photo + Generated Visualization) */}
        <div className="flex gap-4 overflow-x-auto pb-4 mb-4 snap-x no-scrollbar">
           {/* Original */}
           {data.originalImage && (
             <div className="snap-center shrink-0 w-64 aspect-video rounded-2xl overflow-hidden border border-white/10 relative">
                <img src={data.originalImage} className="w-full h-full object-cover" alt="Original" />
                <div className="absolute bottom-2 left-2 px-2 py-1 bg-black/60 backdrop-blur rounded text-[10px] text-white font-medium uppercase tracking-wide">Original</div>
             </div>
           )}
           
           {/* Generated AI Visualization */}
           {data.generatedImage && (
              <div className="snap-center shrink-0 w-64 aspect-video rounded-2xl overflow-hidden border border-white/10 relative group">
                <img src={data.generatedImage} className="w-full h-full object-cover" alt="AI Visualization" />
                <div className="absolute bottom-2 left-2 px-2 py-1 bg-indigo-500/80 backdrop-blur rounded text-[10px] text-white flex items-center gap-1 font-medium uppercase tracking-wide">
                  <SparkleIcon className="w-3 h-3" /> AI Vision
                </div>
              </div>
           )}
        </div>
        
        <p className="text-gray-300 leading-relaxed mb-6 text-base font-light border-l-2 border-blue-500/30 pl-4">
          {data.description}
        </p>

        {data.audioBuffer ? (
             <AudioPlayer audioBuffer={data.audioBuffer} autoPlay={!isHistoryView} />
        ) : (
            <div className="p-4 bg-white/5 rounded-xl text-center text-sm text-gray-500 italic">
                Audio not available in history view
            </div>
        )}

        {data.sources.length > 0 && (
          <div className="mt-8 pt-6 border-t border-white/10">
            <p className="text-xs text-gray-500 mb-3 font-semibold uppercase tracking-wider">References</p>
            <div className="flex flex-col gap-2">
              {data.sources.map((source, idx) => (
                <a 
                  key={idx} 
                  href={source.uri}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 p-3 rounded-xl bg-white/5 hover:bg-white/10 transition-colors border border-white/5"
                >
                  <div className="w-8 h-8 rounded-full bg-blue-500/20 flex items-center justify-center text-blue-400 text-xs font-bold shrink-0">
                     {idx + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                     <p className="text-sm text-blue-300 font-medium truncate">{source.title}</p>
                     <p className="text-xs text-gray-500 truncate">{new URL(source.uri).hostname}</p>
                  </div>
                </a>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default LandmarkDetail;