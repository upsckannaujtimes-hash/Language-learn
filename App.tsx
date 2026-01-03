import React, { useState, useEffect } from 'react';
import SetupScreen from './components/SetupScreen';
import Visualizer from './components/Visualizer';
import Transcript from './components/Transcript';
import { useLiveSession } from './hooks/useLiveSession';
import { SessionConfig } from './types';
import { Mic, MicOff, PhoneOff, Settings, AlertCircle } from 'lucide-react';

const App: React.FC = () => {
  const [config, setConfig] = useState<SessionConfig | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  
  const { 
    connect, 
    disconnect, 
    isConnected, 
    isError, 
    messages, 
    volume 
  } = useLiveSession(config);

  // Auto-connect when config is set
  useEffect(() => {
    if (config) {
      connect();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config]);

  const handleEndSession = () => {
    disconnect();
    setConfig(null);
  };

  if (!config) {
    return <SetupScreen onStart={setConfig} />;
  }

  if (isError) {
     return (
        <div className="flex flex-col items-center justify-center h-screen bg-red-50 p-6 text-center">
            <div className="bg-white p-8 rounded-2xl shadow-lg max-w-sm">
                <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
                <h2 className="text-xl font-bold text-slate-800 mb-2">Connection Error</h2>
                <p className="text-slate-600 mb-6">Failed to connect to the Gemini Live API. Please check your API key and internet connection.</p>
                <button 
                    onClick={handleEndSession}
                    className="px-6 py-3 bg-red-500 text-white rounded-lg font-medium hover:bg-red-600 transition-colors"
                >
                    Return to Setup
                </button>
            </div>
        </div>
     )
  }

  return (
    <div className="h-screen flex flex-col bg-slate-50 relative overflow-hidden">
      
      {/* Top Bar */}
      <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between shrink-0 z-10">
        <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold">
                {config.language.substring(0, 2).toUpperCase()}
            </div>
            <div>
                <h1 className="font-semibold text-slate-800">{config.language} Practice</h1>
                <p className="text-xs text-slate-500">{config.proficiency} Level</p>
            </div>
        </div>
        <button 
            onClick={handleEndSession} 
            className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
        >
            <Settings size={20} />
        </button>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col relative max-w-3xl mx-auto w-full bg-white shadow-xl my-4 rounded-2xl overflow-hidden border border-slate-100">
        
        {/* Transcript Overlay/Container */}
        <div className="flex-1 relative flex flex-col">
            <Transcript messages={messages} />
            
            {/* Visualizer Floating at Bottom */}
            <div className="h-48 bg-gradient-to-t from-white via-white to-transparent shrink-0 flex flex-col justify-end pb-6 relative">
                 <Visualizer volume={volume} isActive={isConnected} />
                 {!isConnected && (
                     <div className="absolute inset-0 flex items-center justify-center bg-white/50 backdrop-blur-[1px]">
                         <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
                     </div>
                 )}
            </div>
        </div>

        {/* Control Bar */}
        <div className="bg-slate-50 border-t border-slate-200 p-6 flex items-center justify-center gap-6">
            <button 
                onClick={() => setIsMuted(!isMuted)}
                className={`w-14 h-14 rounded-full flex items-center justify-center transition-all ${
                    isMuted 
                        ? 'bg-red-100 text-red-600 hover:bg-red-200' 
                        : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 shadow-sm'
                }`}
                title={isMuted ? "Unmute Microphone" : "Mute Microphone"}
            >
                {isMuted ? <MicOff size={24} /> : <Mic size={24} />}
            </button>

            <button 
                onClick={handleEndSession}
                className="w-20 h-20 bg-red-500 hover:bg-red-600 text-white rounded-full flex items-center justify-center shadow-lg hover:shadow-red-500/30 transition-all transform hover:scale-105"
                title="End Conversation"
            >
                <PhoneOff size={32} />
            </button>
        </div>
      </main>
      
      <div className="text-center pb-4 text-xs text-slate-400">
        Powered by Gemini 2.5 Live API
      </div>

    </div>
  );
};

export default App;
