
import React from 'react';
import { AlertTriangle, CheckCircle, Info, Activity, Wrench, ShieldAlert, HeartPulse, Terminal, Clock } from 'lucide-react';
import { DiagnosticResult } from '../types';

interface DiagnosticResultsProps {
  result: DiagnosticResult;
}

export const DiagnosticResults: React.FC<DiagnosticResultsProps> = ({ result }) => {
  
  const statusConfig = {
    Critical: {
      color: "text-red-500",
      bg: "bg-red-500/10",
      border: "border-red-500/20",
      icon: ShieldAlert,
    },
    Warning: {
      color: "text-yellow-500",
      bg: "bg-yellow-500/10",
      border: "border-yellow-500/20",
      icon: Info,
    },
    Operational: {
      color: "text-green-500",
      bg: "bg-green-500/10",
      border: "border-green-500/20",
      icon: CheckCircle,
    },
  };

  const statusStyle = statusConfig[result.status] || statusConfig.Warning;
  const StatusIcon = statusStyle.icon;
  const health = result.health_assessment;

  return (
    <div className={`w-full rounded-xl border ${statusStyle.border} overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-500`}>
      
      {/* HEADER: Component Identity & Status */}
      <div className={`p-6 ${statusStyle.bg} flex items-start justify-between`}>
        <div>
          <h2 className={`text-xl font-bold ${statusStyle.color} flex items-center gap-2 uppercase tracking-tight`}>
            <StatusIcon className="w-6 h-6" />
            {result.status}
          </h2>
          <div className="mt-2">
            <p className="font-bold text-lg text-zinc-100">{result.identified_component}</p>
            {result.make_model && (
              <p className="text-sm text-zinc-400 font-mono">Model: {result.make_model}</p>
            )}
          </div>
        </div>
        <div className="text-right">
             <span className="text-[10px] font-mono font-bold bg-black/20 text-zinc-400 px-2 py-1 rounded uppercase tracking-widest border border-white/5">
               ID: {new Date(result.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
             </span>
        </div>
      </div>

      <div className="p-6 bg-zinc-900/50 space-y-6">
        
        {/* SECTION: DEVOPS HEALTH METRICS (NEW) */}
        {health && (
          <div className="space-y-3">
             <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-widest flex items-center gap-2">
               <HeartPulse className="w-4 h-4" /> Predictive Health
             </h3>
             <div className="bg-black/40 rounded-lg p-4 border border-zinc-800 space-y-4">
               {/* Health Score Bar */}
               <div>
                 <div className="flex justify-between items-end mb-2">
                   <span className="text-sm font-bold text-zinc-300">Reliability Score</span>
                   <span className={`text-xl font-mono font-bold ${health.score > 80 ? 'text-green-500' : health.score > 50 ? 'text-yellow-500' : 'text-red-500'}`}>
                     {health.score}%
                   </span>
                 </div>
                 <div className="h-2 w-full bg-zinc-800 rounded-full overflow-hidden">
                   <div 
                     className={`h-full rounded-full transition-all duration-1000 ${health.score > 80 ? 'bg-green-500' : health.score > 50 ? 'bg-yellow-500' : 'bg-red-500'}`} 
                     style={{ width: `${health.score}%` }} 
                   />
                 </div>
               </div>

               {/* Predictive Logs */}
               <div className="flex gap-4">
                  <div className="flex-1 bg-zinc-900/50 rounded p-2 border border-zinc-800/50">
                    <div className="flex items-center gap-2 text-zinc-500 mb-1">
                      <Clock size={12} />
                      <span className="text-[10px] uppercase font-bold">Est. Life Remaining</span>
                    </div>
                    <p className="text-lg font-mono text-white">{health.life_remaining_hours} HRS</p>
                  </div>
                  <div className="flex-1 bg-zinc-900/50 rounded p-2 border border-zinc-800/50">
                    <div className="flex items-center gap-2 text-zinc-500 mb-1">
                      <AlertTriangle size={12} />
                      <span className="text-[10px] uppercase font-bold">Maint. Urgency</span>
                    </div>
                    <p className={`text-lg font-mono uppercase ${health.maintenance_urgency === 'High' ? 'text-red-500' : 'text-zinc-300'}`}>
                      {health.maintenance_urgency}
                    </p>
                  </div>
               </div>

               {/* Terminal Output */}
               <div className="font-mono text-[10px] bg-black p-3 rounded border border-white/5 text-zinc-400 space-y-1">
                 <div className="flex items-center gap-2 text-blue-500 border-b border-zinc-800 pb-1 mb-2">
                   <Terminal size={10} />
                   <span className="font-bold uppercase">System Logs</span>
                 </div>
                 {health.predictive_logs?.map((log, i) => (
                   <p key={i} className="flex gap-2">
                     <span className="text-zinc-600">[{new Date().toLocaleTimeString()}]</span>
                     <span className="text-zinc-300">{log}</span>
                   </p>
                 ))}
               </div>
             </div>
          </div>
        )}

        {/* SECTION: DETECTED ANOMALIES */}
        <div>
          <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-3 flex items-center gap-2">
            <Activity className="w-4 h-4" /> Detected Anomalies
          </h3>
          {(!result.detected_anomalies || result.detected_anomalies.length === 0) ? (
            <p className="text-sm text-zinc-500 italic">No specific anomalies detected.</p>
          ) : (
            <ul className="space-y-3">
              {result.detected_anomalies?.map((anomaly, index) => (
                <li key={index} className="flex items-start gap-3 p-3 rounded-lg bg-zinc-900 border border-zinc-800">
                  <div className="mt-1.5 min-w-[8px]">
                    <div className={`w-2 h-2 rounded-full ${result.status === 'Critical' ? 'bg-red-500' : 'bg-yellow-500'}`} />
                  </div>
                  <div className="flex-1">
                    <p className="text-zinc-200 text-sm font-medium leading-snug">
                      {anomaly.description}
                    </p>
                    
                    {anomaly.match !== undefined && (
                      <div className="mt-1.5 flex items-center gap-2">
                        <div className="h-1 w-24 bg-zinc-800 rounded-full overflow-hidden">
                          <div className="h-full bg-zinc-600 rounded-full" style={{ width: `${anomaly.match}%` }} />
                        </div>
                        <span className="text-[10px] text-zinc-500 font-mono">
                          CONFIDENCE: {anomaly.match}%
                        </span>
                      </div>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* SECTION: AI REASONING */}
        <div className="p-4 bg-zinc-900 rounded-xl border border-zinc-800 text-sm text-zinc-400 italic leading-relaxed">
          "{result.reasoning}"
        </div>

        {/* SECTION: RECOMMENDATIONS */}
        <div>
          <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-3 flex items-center gap-2">
            <Wrench className="w-4 h-4" /> Recommended Actions
          </h3>
          <div className="space-y-2">
            {result.recommendation?.map((step, index) => (
              <div key={index} className="flex items-start gap-3 p-2 group hover:bg-zinc-900/50 rounded-lg transition-colors">
                <div className="flex-shrink-0 w-5 h-5 rounded bg-zinc-800 text-zinc-500 flex items-center justify-center text-[10px] font-bold font-mono group-hover:bg-blue-500/20 group-hover:text-blue-400 transition-colors">
                  {index + 1}
                </div>
                <p className="text-zinc-300 text-sm leading-snug pt-0.5">{step}</p>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
};
