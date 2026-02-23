
import React from 'react';
import { ScreeningResult, RiskLevel } from '../types';

interface PatientHistoryProps {
  history: ScreeningResult[];
  surgicalHistory?: string;
  chronicConditions?: string;
}

const PatientHistory: React.FC<PatientHistoryProps> = ({ history, surgicalHistory, chronicConditions }) => {
  const getRiskBadge = (item: ScreeningResult) => {
    if (!item.isSynced) return 'bg-slate-800 text-white animate-pulse';
    
    switch (item.riskLevel) {
      case RiskLevel.EMERGENCY: return 'bg-red-100 text-red-600';
      case RiskLevel.HIGH: return 'bg-orange-100 text-orange-600';
      case RiskLevel.MEDIUM: return 'bg-yellow-100 text-yellow-700';
      case RiskLevel.LOW: return 'bg-green-100 text-green-600';
      default: return 'bg-slate-100 text-slate-600';
    }
  };

  const hasBackground = surgicalHistory || chronicConditions;

  return (
    <div className="mt-8 space-y-6">
      <div className="glass-panel p-6 rounded-3xl border-2 border-slate-100 bg-white/50">
        <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest mb-4 flex items-center gap-2">
          <svg className="w-4 h-4 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
          Medical Profile
        </h3>
        
        {hasBackground ? (
          <div className="grid gap-4">
            {surgicalHistory && (
              <div className="p-3 bg-white rounded-xl border border-slate-50">
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Surgeries</p>
                <p className="text-xs font-semibold text-slate-700">{surgicalHistory}</p>
              </div>
            )}
            {chronicConditions && (
              <div className="p-3 bg-white rounded-xl border border-slate-50">
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Conditions</p>
                <p className="text-xs font-semibold text-slate-700">{chronicConditions}</p>
              </div>
            )}
          </div>
        ) : (
          <p className="text-xs text-slate-400 italic">Profile data unavailable.</p>
        )}
      </div>

      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest">Diagnostic Logs</h3>
          <span className="text-[9px] font-bold bg-slate-100 px-2 py-1 rounded text-slate-500 uppercase tracking-widest">{history.length} Visits</span>
        </div>

        {history.length === 0 ? (
          <div className="bg-white border-2 border-dashed border-slate-200 rounded-3xl p-10 text-center">
            <p className="text-slate-400 text-sm italic font-medium">No previous records.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {history.map((item) => (
              <div key={item.id} className="bg-white border border-slate-200 p-5 rounded-2xl shadow-sm group">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <div className="text-[9px] font-black text-slate-400 uppercase tracking-tighter">
                      {new Date(item.timestamp).toLocaleDateString()}
                    </div>
                    <div className="font-bold text-slate-800 text-sm">{item.recommendedSpecialist}</div>
                  </div>
                  <span className={`text-[9px] font-black px-2 py-1 rounded-lg uppercase tracking-widest ${getRiskBadge(item)}`}>
                    {!item.isSynced ? 'Offline Queue' : item.riskLevel}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 line-clamp-2 italic font-medium">"{item.localLanguageSummary || item.summary}"</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default PatientHistory;
