
import React, { useState } from 'react';
import { ChevronLeft, ShieldAlert, Tag, Info, CheckCircle, ChevronRight, Check, Zap, DollarSign, TrendingUp, AlertTriangle } from 'lucide-react';
import { DiagnosticResult } from '../types';

interface ReportViewProps {
  result: DiagnosticResult;
  onBack: () => void;
}

export const ReportView: React.FC<ReportViewProps> = ({ result, onBack }) => {
  const [checkedItems, setCheckedItems] = useState<Record<number, boolean>>({});

  const toggleCheck = (idx: number) => {
    setCheckedItems(prev => ({ ...prev, [idx]: !prev[idx] }));
  };

  const { financial_analysis } = result;

  return (
    <div className="fixed inset-0 bg-[#0c1117] z-50 flex flex-col overflow-y-auto">
      {/* Header */}
      <div className="sticky top-0 bg-[#0c1117] border-b border-white/5 p-4 flex items-center justify-between z-30">
        <button onClick={onBack} className="p-2 text-zinc-400 hover:text-white transition-colors">
          <ChevronLeft size={24} />
        </button>
        <h2 className="text-sm font-bold uppercase tracking-widest text-white">Diagnostic Report</h2>
        <div className="w-8" />
      </div>

      <div className="p-6 space-y-6 pb-32 max-w-lg mx-auto w-full">
        {/* Critical Alert */}
        <div className={`p-6 rounded-2xl border ${result.status === 'Critical' ? 'bg-red-500/10 border-red-500/30' : 'bg-yellow-500/10 border-yellow-500/30'} text-center space-y-3`}>
          <div className={`mx-auto w-12 h-12 rounded-xl flex items-center justify-center ${result.status === 'Critical' ? 'bg-red-500 text-white' : 'bg-yellow-500 text-black'}`}>
             <ShieldAlert size={28} />
          </div>
          <h3 className={`text-2xl font-bold uppercase tracking-tight ${result.status === 'Critical' ? 'text-red-500' : 'text-yellow-500'}`}>
            {result.status} Fault
          </h3>
          <p className="text-xs font-medium text-zinc-400 uppercase tracking-widest">Immediate Action Required</p>
        </div>

        {/* Asset Identity Card */}
        <div className="bg-zinc-900/50 border border-white/5 rounded-2xl overflow-hidden">
          <div className="aspect-video relative">
            {result.snapshot && (
              <img src={result.snapshot} className="w-full h-full object-cover" alt="Captured diagnostic target" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
            <div className="absolute bottom-4 left-4 right-4">
              <h4 className="text-xl font-bold text-white mb-1 shadow-black drop-shadow-md">{result.identified_component}</h4>
              <p className="text-xs text-zinc-300 font-medium shadow-black drop-shadow-md">
                 {result.make_model || 'Unknown Model'} • Sector 4
              </p>
            </div>
          </div>
        </div>

        {/* Financial Hook (ROI Calculator) */}
        {financial_analysis && (
          <div className="space-y-3 animate-in slide-in-from-bottom-8 duration-700">
            <div className="flex items-center gap-2 text-green-400">
              <DollarSign size={18} fill="currentColor" />
              <span className="text-xs font-bold uppercase tracking-widest">Repair ROI Calculator</span>
            </div>
            
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 space-y-5">
              {/* Verdict Badge */}
              <div className="flex justify-between items-start">
                 <div>
                   <p className="text-[10px] uppercase tracking-widest text-zinc-500 font-bold mb-1">Financial Verdict</p>
                   <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-lg border ${financial_analysis.verdict === 'Repair' ? 'bg-green-500/20 border-green-500/40 text-green-400' : 'bg-red-500/20 border-red-500/40 text-red-400'}`}>
                     {financial_analysis.verdict === 'Repair' ? <CheckCircle size={14} /> : <AlertTriangle size={14} />}
                     <span className="font-bold uppercase text-sm">{financial_analysis.verdict} Recommended</span>
                   </div>
                 </div>
                 {financial_analysis.verdict === 'Repair' && (
                   <div className="text-right">
                     <p className="text-[10px] uppercase tracking-widest text-zinc-500 font-bold mb-1">Projected Savings</p>
                     <p className="text-xl font-bold text-green-400">${financial_analysis.savings.toLocaleString()}</p>
                   </div>
                 )}
              </div>

              {/* Comparison Visual */}
              <div className="space-y-4">
                {/* Repair Bar */}
                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-medium">
                    <span className="text-zinc-300">Repair Cost (Parts + {financial_analysis.labor_hours}h Labor)</span>
                    <span className="text-white">${financial_analysis.repair_total.toLocaleString()}</span>
                  </div>
                  <div className="h-3 bg-zinc-800 rounded-full overflow-hidden">
                    <div className="h-full bg-blue-500 rounded-full" style={{ width: `${Math.min(100, (financial_analysis.repair_total / financial_analysis.replacement_cost) * 100)}%` }} />
                  </div>
                </div>

                {/* Replace Bar */}
                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-medium">
                    <span className="text-zinc-300">Replacement Cost (New Unit)</span>
                    <span className="text-white">${financial_analysis.replacement_cost.toLocaleString()}</span>
                  </div>
                  <div className="h-3 bg-zinc-800 rounded-full overflow-hidden">
                     <div className="h-full bg-zinc-600 rounded-full" style={{ width: '100%' }} />
                  </div>
                </div>
              </div>

              {/* Detail Grid */}
              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-zinc-800">
                <div>
                   <span className="text-[10px] text-zinc-500 uppercase tracking-wider block">Part Cost</span>
                   <span className="text-sm font-mono text-zinc-300">${financial_analysis.part_cost}</span>
                </div>
                <div>
                   <span className="text-[10px] text-zinc-500 uppercase tracking-wider block">Labor ({financial_analysis.labor_hours}h)</span>
                   <span className="text-sm font-mono text-zinc-300">${financial_analysis.labor_hours * financial_analysis.labor_rate_hourly}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Anomalies */}
        <div className="space-y-4">
          <h5 className="text-xs font-bold uppercase tracking-widest text-zinc-400">Detected Anomalies</h5>
          {result.detected_anomalies?.map((anomaly, idx) => (
            <div key={idx} className="bg-zinc-900/50 border border-white/5 rounded-2xl p-4 flex gap-4 items-start relative overflow-hidden">
              <div className={`absolute left-0 top-0 bottom-0 w-1 ${idx === 0 ? 'bg-red-500' : 'bg-yellow-500'}`} />
              <div className={`p-2 rounded-xl shrink-0 ${idx === 0 ? 'bg-red-500/10 text-red-500' : 'bg-yellow-500/10 text-yellow-500'}`}>
                {idx === 0 ? <Zap size={20} /> : <Tag size={20} />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex justify-between items-start mb-1">
                  <h6 className="font-bold text-white text-sm truncate pr-2">{anomaly.description}</h6>
                  <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded ${idx === 0 ? 'bg-red-500/20 text-red-400' : 'bg-yellow-500/20 text-yellow-400'}`}>
                    {anomaly.match}% Match
                  </span>
                </div>
                <p className="text-xs text-zinc-500 leading-relaxed">System component {idx + 1} shows operational inconsistencies correlating with fault patterns.</p>
              </div>
            </div>
          ))}
        </div>

        {/* Reasoning */}
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-blue-400">
            <Info size={18} fill="currentColor" />
            <span className="text-xs font-bold uppercase tracking-widest">AI Reasoning</span>
          </div>
          <div className="bg-zinc-900/50 border border-white/5 rounded-2xl p-5">
             <p className="text-sm text-zinc-400 leading-relaxed italic">"{result.reasoning}"</p>
          </div>
        </div>

        {/* Recommendations Checklist */}
        <div className="space-y-4">
          <h5 className="text-xs font-bold uppercase tracking-widest text-zinc-400">Recommendations</h5>
          <div className="space-y-2">
            {result.recommendation?.map((step, idx) => (
              <button 
                key={idx} 
                onClick={() => toggleCheck(idx)}
                className={`w-full flex items-center gap-4 p-4 rounded-xl border transition-all text-left ${checkedItems[idx] ? 'bg-blue-500/10 border-blue-500/30' : 'bg-zinc-900/50 border-white/5 hover:border-white/10'}`}
              >
                <div className={`w-6 h-6 rounded flex items-center justify-center border ${checkedItems[idx] ? 'bg-blue-500 border-blue-500 text-white' : 'bg-transparent border-zinc-700 text-transparent'}`}>
                  <Check size={14} />
                </div>
                <span className={`text-sm ${checkedItems[idx] ? 'text-zinc-300 line-through' : 'text-zinc-300'}`}>{step}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Footer Button */}
      <div className="fixed bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-[#0c1117] via-[#0c1117]/90 to-transparent">
        <button 
          onClick={onBack}
          className="w-full h-14 rounded-2xl bg-blue-500 hover:bg-blue-400 text-white font-bold flex items-center justify-center gap-2 shadow-[0_4px_20px_rgba(59,130,246,0.3)] transition-all active:scale-[0.98]"
        >
          <CheckCircle size={20} fill="white" className="text-blue-500" />
          Mark as Resolved
        </button>
      </div>
    </div>
  );
};
