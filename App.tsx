import React, { useState, useRef, useEffect } from 'react';
import { CameraIcon, GalleryIcon, SparkleIcon, HomeIcon, HistoryIcon, SettingsIcon, CrownIcon } from './components/Icons';
import ScanningOverlay from './components/ScanningOverlay';
import LandmarkDetail from './components/LandmarkDetail';
import { identifyLandmark, getLandmarkHistory, generateNarration, generateLandmarkVisualization } from './services/geminiService';
import { saveLandmark, getHistory, deleteLandmark } from './services/storageService';
import { AppState, LandmarkData, Language } from './types';

type Tab = 'home' | 'history' | 'settings';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<Tab>('home');
  const [appState, setAppState] = useState<AppState>(AppState.IDLE);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [landmarkData, setLandmarkData] = useState<LandmarkData | null>(null);
  const [activeHistoryItem, setActiveHistoryItem] = useState<LandmarkData | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [historyItems, setHistoryItems] = useState<LandmarkData[]>([]);
  const [language, setLanguage] = useState<Language>('en');
  
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (activeTab === 'history') {
        setHistoryItems(getHistory());
    }
  }, [activeTab]);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Reset state
    setLandmarkData(null);
    setActiveHistoryItem(null);
    setErrorMsg(null);
    setAppState(AppState.ANALYZING_IMAGE);

    // Create preview
    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      setImagePreview(result);
      processImage(result, file.type);
    };
    reader.readAsDataURL(file);
    
    // Reset inputs
    if (cameraInputRef.current) cameraInputRef.current.value = "";
    if (galleryInputRef.current) galleryInputRef.current.value = "";
  };

  const processImage = async (base64Full: string, mimeType: string) => {
    try {
      // 1. Identify Landmark
      const base64Data = base64Full.split(',')[1];
      const name = await identifyLandmark(base64Data, mimeType);
      
      setAppState(AppState.FETCHING_HISTORY);
      
      // 2. Fetch History & Generate Visualization in parallel
      // Pass the selected language here
      const historyPromise = getLandmarkHistory(name, language);
      const visualPromise = generateLandmarkVisualization(name);

      const [historyData, generatedImage] = await Promise.all([historyPromise, visualPromise]);
      const { description, sources } = historyData;
      
      setAppState(AppState.GENERATING_AUDIO);
      
      // 3. Generate Audio
      const audioBuffer = await generateNarration(description);
      
      const newData: LandmarkData = {
        id: crypto.randomUUID(),
        timestamp: Date.now(),
        name,
        description,
        sources,
        audioBuffer,
        generatedImage,
        originalImage: base64Full,
        language
      };

      setLandmarkData(newData);
      saveLandmark(newData); // Save immediately
      setAppState(AppState.SHOWING_RESULT);
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || "Something went wrong.");
      setAppState(AppState.ERROR);
    }
  };

  const closeDetail = () => {
    setAppState(AppState.IDLE);
    setLandmarkData(null);
    setImagePreview(null);
  };

  const closeHistoryDetail = () => {
      setActiveHistoryItem(null);
  };

  const handleDeleteHistory = (id: string) => {
      deleteLandmark(id);
      setHistoryItems(getHistory());
      setActiveHistoryItem(null);
  };

  // Render Views
  const renderHome = () => (
    <div className="relative w-full h-full flex flex-col justify-center items-center">
        {imagePreview ? (
          <div className="relative w-full h-full">
             <div className="absolute inset-0 bg-black">
                <img 
                  src={imagePreview} 
                  alt="Captured" 
                  className="w-full h-full object-cover opacity-60 blur-sm scale-105"
                />
             </div>
             <img 
              src={imagePreview} 
              alt="Preview" 
              className="absolute inset-0 w-full h-full object-contain z-10"
            />
          </div>
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center animate-fade-in">
            {/* Hero Graphic */}
            <div className="w-64 h-64 rounded-full bg-gradient-to-tr from-blue-600/20 to-purple-600/20 blur-3xl absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none"></div>
            
            <div className="relative z-10">
               <div className="w-20 h-20 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-3xl flex items-center justify-center shadow-2xl shadow-blue-500/20 mx-auto mb-8 transform -rotate-6">
                    <CameraIcon className="w-10 h-10 text-white" />
               </div>
               <h2 className="text-3xl font-bold text-white mb-3 tracking-tight">Tap to Explore</h2>
               <p className="text-gray-400 max-w-xs mx-auto leading-relaxed">
                   Identify landmarks, hear their stories, and uncover hidden history in seconds.
               </p>
            </div>
          </div>
        )}
        
        <ScanningOverlay appState={appState} />

        {/* Action Buttons (Only visible in Idle Home) */}
        {appState === AppState.IDLE && (
           <div className="absolute bottom-24 w-full px-12 flex items-center justify-between z-20">
              <label className="flex flex-col items-center gap-2 group cursor-pointer">
                  <input ref={galleryInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileSelect} />
                  <div className="w-14 h-14 rounded-full bg-white/10 backdrop-blur border border-white/10 flex items-center justify-center transition-all group-hover:bg-white/20 active:scale-95">
                      <GalleryIcon className="w-6 h-6 text-white" />
                  </div>
                  <span className="text-[10px] uppercase font-bold text-gray-400 tracking-widest">Gallery</span>
              </label>

              <label className="flex flex-col items-center gap-2 group cursor-pointer -mt-8">
                  <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={handleFileSelect} />
                  <div className="w-20 h-20 rounded-full bg-white text-blue-600 flex items-center justify-center shadow-[0_0_40px_rgba(255,255,255,0.3)] transition-all group-hover:scale-105 active:scale-95">
                      <CameraIcon className="w-8 h-8" />
                  </div>
              </label>

              <div className="w-14"></div>{/* Spacer */}
           </div>
        )}

        {/* Error Modal */}
        {appState === AppState.ERROR && (
           <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-6">
               <div className="bg-gray-900 border border-red-500/30 p-6 rounded-2xl w-full max-w-sm text-center shadow-2xl">
                   <div className="w-12 h-12 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4 text-red-500">!</div>
                   <h3 className="text-xl font-bold text-white mb-2">Scan Failed</h3>
                   <p className="text-gray-400 text-sm mb-6">{errorMsg}</p>
                   <button onClick={() => setAppState(AppState.IDLE)} className="w-full py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl font-medium">Try Again</button>
               </div>
           </div>
        )}
    </div>
  );

  const renderHistory = () => (
      <div className="w-full h-full flex flex-col pt-24 px-6 pb-24 overflow-y-auto">
          <h2 className="text-2xl font-bold text-white mb-6">Your Discoveries</h2>
          {historyItems.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-gray-500 opacity-50">
                  <HistoryIcon className="w-16 h-16 mb-4" />
                  <p>No scans yet.</p>
              </div>
          ) : (
              <div className="space-y-4">
                  {historyItems.map(item => (
                      <div 
                        key={item.id} 
                        onClick={() => setActiveHistoryItem(item)}
                        className="bg-gray-800/50 border border-white/5 rounded-2xl p-4 flex gap-4 cursor-pointer hover:bg-gray-800 transition-colors"
                      >
                         <div className="w-16 h-16 bg-gray-700 rounded-xl overflow-hidden shrink-0">
                             {item.originalImage ? (
                                 <img src={item.originalImage} className="w-full h-full object-cover" alt="" />
                             ) : (
                                 <div className="w-full h-full flex items-center justify-center text-gray-500"><CameraIcon className="w-6 h-6"/></div>
                             )}
                         </div>
                         <div className="flex-1 min-w-0">
                             <h3 className="text-white font-semibold truncate">{item.name}</h3>
                             <p className="text-gray-400 text-xs truncate mt-1">{item.description}</p>
                             <div className="flex justify-between items-center mt-2">
                                <span className="text-gray-500 text-[10px] block">{new Date(item.timestamp).toLocaleDateString()}</span>
                                {item.language && <span className="text-gray-500 text-[10px] uppercase border border-gray-700 rounded px-1">{item.language}</span>}
                             </div>
                         </div>
                      </div>
                  ))}
              </div>
          )}
      </div>
  );

  const renderSettings = () => (
      <div className="w-full h-full flex flex-col pt-24 px-6 pb-24 overflow-y-auto">
          <h2 className="text-2xl font-bold text-white mb-6">Settings</h2>
          
          {/* Premium Banner */}
          <div className="bg-gradient-to-r from-amber-500 to-orange-600 rounded-2xl p-6 mb-8 relative overflow-hidden shadow-lg shadow-orange-500/20">
             <div className="relative z-10 text-white">
                 <div className="flex items-center gap-2 mb-2">
                     <CrownIcon className="w-6 h-6" />
                     <span className="font-bold text-lg">Go Pro</span>
                 </div>
                 <p className="text-orange-50 text-sm mb-4 max-w-[80%]">Unlock unlimited scans, 4K AI visualizations, and offline mode.</p>
                 <button className="bg-white text-orange-600 px-6 py-2 rounded-lg font-bold text-sm shadow-md hover:bg-orange-50 transition-colors">
                     Upgrade Now
                 </button>
             </div>
             <CrownIcon className="absolute -bottom-4 -right-4 w-32 h-32 text-white/10 rotate-12" />
          </div>

          <div className="space-y-6">
              <div className="space-y-1">
                  <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider pl-2">Preferences</h3>
                  <div className="bg-gray-800/50 rounded-2xl overflow-hidden border border-white/5">
                      <div className="p-4 flex items-center justify-between border-b border-white/5">
                          <span className="text-gray-200">Voice Narrator</span>
                          <span className="text-gray-500 text-sm">Kore (Female)</span>
                      </div>
                      <div className="p-4 flex items-center justify-between">
                          <span className="text-gray-200">Language</span>
                          <div className="relative">
                              <select 
                                value={language}
                                onChange={(e) => setLanguage(e.target.value as Language)}
                                className="bg-transparent text-blue-400 text-sm font-medium focus:outline-none text-right appearance-none cursor-pointer pr-4"
                              >
                                <option value="en" className="bg-gray-900">English</option>
                                <option value="hi" className="bg-gray-900">Hindi</option>
                                <option value="mr" className="bg-gray-900">Marathi</option>
                              </select>
                          </div>
                      </div>
                  </div>
              </div>

              <div className="space-y-1">
                  <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider pl-2">App</h3>
                  <div className="bg-gray-800/50 rounded-2xl overflow-hidden border border-white/5">
                      <div className="p-4 flex items-center justify-between border-b border-white/5 cursor-pointer hover:bg-white/5">
                          <span className="text-gray-200">About Landmark Lens</span>
                      </div>
                      <div className="p-4 flex items-center justify-between border-b border-white/5 cursor-pointer hover:bg-white/5">
                          <span className="text-gray-200">Privacy Policy</span>
                      </div>
                      <div className="p-4 flex items-center justify-between cursor-pointer hover:bg-white/5">
                          <span className="text-red-400">Clear History</span>
                      </div>
                  </div>
              </div>
          </div>
          
          <p className="text-center text-gray-600 text-xs mt-12">Version 1.1.0 (Pro)</p>
      </div>
  );

  return (
    <div className="fixed inset-0 bg-black text-white font-sans selection:bg-blue-500/30 flex flex-col">
      {/* Header */}
      <header className="absolute top-0 left-0 right-0 z-30 p-6 flex justify-between items-center pointer-events-none">
        <div className="flex items-center gap-2 pointer-events-auto">
           <div className="bg-blue-500/20 p-1.5 rounded-lg border border-blue-500/20 backdrop-blur-sm">
             <SparkleIcon className="w-5 h-5 text-blue-400" />
           </div>
           <h1 className="text-lg font-bold tracking-tight text-white drop-shadow-md">Landmark Lens</h1>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 relative overflow-hidden bg-gray-900">
         {activeTab === 'home' && renderHome()}
         {activeTab === 'history' && renderHistory()}
         {activeTab === 'settings' && renderSettings()}
      </main>

      {/* Detail Overlay for New Results */}
      {appState === AppState.SHOWING_RESULT && landmarkData && (
          <LandmarkDetail data={landmarkData} onClose={closeDetail} />
      )}

      {/* Detail Overlay for History Items */}
      {activeHistoryItem && (
          <LandmarkDetail 
            data={activeHistoryItem} 
            onClose={closeHistoryDetail} 
            isHistoryView={true}
            onDelete={handleDeleteHistory}
          />
      )}

      {/* Bottom Tab Bar */}
      <nav className="h-20 bg-black/90 backdrop-blur-xl border-t border-white/10 flex items-center justify-around px-2 z-40 pb-safe">
         <button 
           onClick={() => setActiveTab('home')}
           className={`flex flex-col items-center gap-1 p-2 rounded-xl transition-colors w-20 ${activeTab === 'home' ? 'text-blue-400' : 'text-gray-500 hover:text-gray-300'}`}
         >
           <HomeIcon className="w-6 h-6" />
           <span className="text-[10px] font-medium">Scan</span>
         </button>
         
         <button 
           onClick={() => setActiveTab('history')}
           className={`flex flex-col items-center gap-1 p-2 rounded-xl transition-colors w-20 ${activeTab === 'history' ? 'text-blue-400' : 'text-gray-500 hover:text-gray-300'}`}
         >
           <HistoryIcon className="w-6 h-6" />
           <span className="text-[10px] font-medium">History</span>
         </button>
         
         <button 
           onClick={() => setActiveTab('settings')}
           className={`flex flex-col items-center gap-1 p-2 rounded-xl transition-colors w-20 ${activeTab === 'settings' ? 'text-blue-400' : 'text-gray-500 hover:text-gray-300'}`}
         >
           <SettingsIcon className="w-6 h-6" />
           <span className="text-[10px] font-medium">Settings</span>
         </button>
      </nav>

      <style>{`
        .pb-safe {
          padding-bottom: env(safe-area-inset-bottom, 20px);
        }
        .animate-fade-in {
          animation: fadeIn 0.5s ease-out;
        }
        .animate-slide-up {
          animation: slideUp 0.5s cubic-bezier(0.19, 1, 0.22, 1);
        }
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes slideUp {
          from { transform: translateY(100%); }
          to { transform: translateY(0); }
        }
        .no-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .no-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
        /* Custom scrollbar for history/content lists */
        ::-webkit-scrollbar {
          width: 4px;
        }
        ::-webkit-scrollbar-track {
          background: transparent;
        }
        ::-webkit-scrollbar-thumb {
          background: #374151;
          border-radius: 4px;
        }
      `}</style>
    </div>
  );
};

export default App;