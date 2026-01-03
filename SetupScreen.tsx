import React, { useState } from 'react';
import { Language, Proficiency, SessionConfig } from '../types';
import { Globe, GraduationCap, Mic, Sparkles } from 'lucide-react';

interface SetupScreenProps {
  onStart: (config: SessionConfig) => void;
}

const SetupScreen: React.FC<SetupScreenProps> = ({ onStart }) => {
  const [language, setLanguage] = useState<Language>(Language.SPANISH);
  const [proficiency, setProficiency] = useState<Proficiency>(Proficiency.BEGINNER);
  const [selectedVoice, setSelectedVoice] = useState('Puck'); // Default voice

  const voices = ['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr'];

  const handleStart = () => {
    onStart({ language, proficiency, voiceName: selectedVoice });
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gradient-to-br from-indigo-50 to-white p-6">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-xl overflow-hidden">
        
        {/* Header */}
        <div className="bg-indigo-600 p-8 text-white text-center">
          <div className="flex justify-center mb-4">
             <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center backdrop-blur-sm">
                <Sparkles className="w-8 h-8 text-white" />
             </div>
          </div>
          <h1 className="text-2xl font-bold mb-2">LinguaFlow AI</h1>
          <p className="text-indigo-100 text-sm">Your personal language conversation partner</p>
        </div>

        {/* Form */}
        <div className="p-8 space-y-6">
          
          {/* Language Selection */}
          <div className="space-y-3">
            <label className="text-sm font-semibold text-slate-700 flex items-center gap-2">
              <Globe size={16} /> Target Language
            </label>
            <div className="grid grid-cols-2 gap-2">
              {Object.values(Language).map((lang) => (
                <button
                  key={lang}
                  onClick={() => setLanguage(lang)}
                  className={`p-3 text-sm rounded-xl border transition-all ${
                    language === lang
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-700 font-medium'
                      : 'border-slate-200 hover:border-indigo-300 text-slate-600'
                  }`}
                >
                  {lang}
                </button>
              ))}
            </div>
          </div>

          {/* Proficiency Selection */}
          <div className="space-y-3">
            <label className="text-sm font-semibold text-slate-700 flex items-center gap-2">
              <GraduationCap size={16} /> Current Level
            </label>
            <div className="flex gap-2">
              {Object.values(Proficiency).map((level) => (
                <button
                  key={level}
                  onClick={() => setProficiency(level)}
                  className={`flex-1 p-3 text-sm rounded-xl border transition-all ${
                    proficiency === level
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-700 font-medium'
                      : 'border-slate-200 hover:border-emerald-300 text-slate-600'
                  }`}
                >
                  {level}
                </button>
              ))}
            </div>
          </div>

           {/* Voice Selection */}
           <div className="space-y-3">
            <label className="text-sm font-semibold text-slate-700 flex items-center gap-2">
              <Mic size={16} /> AI Voice
            </label>
            <div className="flex gap-2 flex-wrap">
              {voices.map((voice) => (
                <button
                  key={voice}
                  onClick={() => setSelectedVoice(voice)}
                  className={`px-4 py-2 text-xs rounded-full border transition-all ${
                    selectedVoice === voice
                      ? 'border-indigo-600 bg-indigo-600 text-white'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {voice}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={handleStart}
            className="w-full py-4 bg-slate-900 text-white rounded-xl font-semibold shadow-lg hover:bg-slate-800 transition-colors flex items-center justify-center gap-2 mt-4"
          >
            Start Conversation
          </button>

        </div>
      </div>
    </div>
  );
};

export default SetupScreen;
