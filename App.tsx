
import React, { useState } from 'react';
import { ScanningHUD } from './components/ScanningHUD';
import { DiagnosticResults } from './components/DiagnosticResults';
import { ReportView } from './components/ReportView';
import { analyzeMachine } from './services/geminiService';
import { DiagnosticResult } from './types';
import { Activity, History, Settings, User, AlertTriangle } from 'lucide-react';

const App: React.FC = () => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentResult, setCurrentResult] = useState<DiagnosticResult | null>(null);
  const [history, setHistory] = useState<DiagnosticResult[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [showReportModal, setShowReportModal] = useState(false);

  const handleCapture = async (imageBase64: string, audioBase64?: string) => {
    setIsProcessing(true);
    setError(null);
    try {
      // 1. Send Base64 image (and optional audio) to Gemini
      const response = await analyzeMachine(imageBase64, audioBase64);
      
      // 2. Construct the result object
      const result: DiagnosticResult = {
        ...response,
        timestamp: Date.now(),
        snapshot: imageBase64
      };

      // 3. Update State
      setCurrentResult(result);
      setHistory(prev => [result, ...prev].slice(0, 10)); // Keep last 10 scans
      setShowReportModal(true); // Auto-open the detailed report

      // 4. Handle Voice Response (TTS)
      if (result.voice_response) {
        const utterance = new SpeechSynthesisUtterance(result.voice_response);
        utterance.rate = 1.1; // Slightly faster for efficiency
        utterance.pitch = 1.0;
        window.speechSynthesis.speak(utterance);
      }

    } catch (err: any) {
      console.error("Analysis Failed:", err);
      setError(err.message || "An unexpected error occurred during diagnosis.");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-6 bg-black text-zinc-100 font-sans">
      
      {/* 1. REPORT OVERLAY (Detailed View) */}
      {showReportModal && currentResult && (
        <ReportView result={currentResult} onBack={() => {
           setShowReportModal(false);
           window.speechSynthesis.cancel(); // Stop speaking when closing
        }} />
      )}

      {/* 2. HEADER */}
      <header className="flex items-center justify-between mb-8 border-b border-zinc-800 pb-6">
        <div className="flex items-center gap-4">
          <div className="bg-yellow-500 p-2 rounded-lg shadow-[0_0_15px_rgba(234,179,8,0.4)]">
            <Activity className="text-black" size={28} />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
              MECH-VISION <span className="text-xs font-mono font-medium text-yellow-500 bg-yellow-500/10 px-2 py-1 rounded border border-yellow-500/20">PRO v4.3</span>
            </h1>
            <p className="text-xs text-zinc-500 uppercase tracking-widest font-mono">Predictive DevOps • Voice Active</p>
          </div>
        </div>
        <div className="hidden sm:flex items-center gap-3">
          <button className="p-2 text-zinc-500 hover:text-white transition-colors"><History size={20} /></button>
          <button className="p-2 text-zinc-500 hover:text-white transition-colors"><Settings size={20} /></button>
          <div className="w-8 h-8 rounded-full bg-zinc-800 flex items-center justify-center border border-zinc-700">
            <User size={16} className="text-zinc-400" />
          </div>
        </div>
      </header>

      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* 3. MAIN HUD (Camera & Scanning) */}
        <section className="lg:col-span-7 h-[600px] lg:h-[700px] relative">
          <ScanningHUD 
            onCapture={handleCapture} 
            isProcessing={isProcessing} 
            lastSnapshot={currentResult?.snapshot || null}
          />
          
          {/* Error Toast inside the HUD area for better visibility */}
          {error && (
            <div className="absolute bottom-4 left-4 right-4 p-4 bg-red-950/90 border border-red-500/50 rounded-xl flex items-center gap-3 text-red-200 text-sm font-medium animate-in slide-in-from-bottom-2">
              <AlertTriangle size={18} className="text-red-500" />
              {error}
            </div>
          )}
        </section>

        {/* 4. SIDEBAR (Quick Summary & History) */}
        <section className="lg:col-span-5 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-widest text-zinc-400 flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-yellow-500 animate-pulse" />
              Latest Scan
            </h2>
            {currentResult && (
               <button 
                 onClick={() => setShowReportModal(true)}
                 className="text-[10px] font-mono font-bold text-blue-400 hover:text-blue-300 uppercase tracking-widest border border-blue-500/30 px-3 py-1 rounded-lg transition-colors hover:bg-blue-500/10"
               >
                 Open Report
               </button>
            )}
          </div>

          {/* Empty State */}
          {!currentResult && !isProcessing && (
            <div className="flex flex-col items-center justify-center py-20 border-2 border-dashed border-zinc-800 rounded-2xl bg-zinc-900/20">
              <Activity className="text-zinc-700 mb-4" size={48} />
              <p className="text-sm text-zinc-500 text-center px-12 italic">
                System Ready. Awaiting visual input.
                <br/>
                <span className="text-xs text-zinc-600 mt-2 block">Hold Mic for Voice Mode</span>
              </p>
            </div>
          )}

          {/* Loading Skeleton */}
          {isProcessing && (
            <div className="space-y-4">
              <div className="h-24 bg-zinc-900/50 rounded-xl animate-pulse border border-zinc-800" />
              <div className="h-48 bg-zinc-900/50 rounded-xl animate-pulse border border-zinc-800" />
            </div>
          )}

          {/* Summary Card (Inline Result) */}
          {currentResult && !isProcessing && (
            <DiagnosticResults result={currentResult} />
          )}

          {/* Recent History Strip */}
          {history.length > 0 && (
            <div className="pt-6 border-t border-zinc-800">
              <h3 className="text-xs font-bold uppercase tracking-widest text-zinc-500 mb-4">Session History</h3>
              <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
                {history.map((item, idx) => (
                  <button 
                    key={idx}
                    onClick={() => {
                      setCurrentResult(item);
                      setShowReportModal(true);
                    }}
                    className="flex-none w-20 aspect-square rounded-lg bg-zinc-900 border border-zinc-800 overflow-hidden hover:border-zinc-500 transition-colors group relative"
                  >
                    <img src={item.snapshot} className="w-full h-full object-cover opacity-60 group-hover:opacity-100 transition-opacity" alt="Scan" />
                    <div className={`absolute bottom-0 left-0 right-0 h-1 ${item.status === 'Critical' ? 'bg-red-500' : 'bg-yellow-500'}`} />
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
      </main>

      {/* MOBILE BOTTOM NAV */}
      <nav className="fixed bottom-0 left-0 right-0 bg-black/90 backdrop-blur-xl border-t border-zinc-800 p-4 flex justify-around items-center lg:hidden z-50 safe-area-bottom">
        <button className="flex flex-col items-center gap-1 text-yellow-500">
          <Activity size={20} />
          <span className="text-[10px] font-bold uppercase">Scan</span>
        </button>
        <button className="flex flex-col items-center gap-1 text-zinc-500 hover:text-zinc-300">
          <History size={20} />
          <span className="text-[10px] font-bold uppercase">Log</span>
        </button>
        <button className="flex flex-col items-center gap-1 text-zinc-500 hover:text-zinc-300">
          <Settings size={20} />
          <span className="text-[10px] font-bold uppercase">Cfg</span>
        </button>
      </nav>
    </div>
  );
};

export default App;
