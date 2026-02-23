
import React, { useState, useEffect } from 'react';
import { ScreeningResult, RiskLevel, Patient } from '../types';
import { storageService } from '../services/storageService';

const HistoryArchive: React.FC = () => {
  const [records, setRecords] = useState<ScreeningResult[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    setRecords(storageService.getScreenings().sort((a,b) => b.timestamp - a.timestamp));
    setPatients(storageService.getPatients());
  }, []);

  const getPatientName = (id: string) => patients.find(p => p.id === id)?.name || "Unknown Patient";

  const filteredRecords = records.filter(r => {
    const name = getPatientName(r.patientId).toLowerCase();
    const spec = r.recommendedSpecialist.toLowerCase();
    const query = search.toLowerCase();
    return name.includes(query) || spec.includes(query);
  });

  const getRiskBadge = (level: RiskLevel) => {
    switch (level) {
      case RiskLevel.EMERGENCY: return 'bg-red-600 text-white';
      case RiskLevel.HIGH: return 'bg-orange-500 text-white';
      case RiskLevel.MEDIUM: return 'bg-yellow-400 text-slate-800';
      case RiskLevel.LOW: return 'bg-emerald-500 text-white';
      case RiskLevel.PENDING: return 'bg-slate-800 text-white animate-pulse';
      default: return 'bg-slate-100 text-slate-500';
    }
  };

  return (
    <div className="space-y-8 animate-[fadeIn_0.5s_ease-out]">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h2 className="text-4xl font-black text-slate-800 tracking-tight uppercase">Health Archive</h2>
          <p className="text-slate-400 text-[10px] font-black uppercase tracking-[0.2em] mt-1">Complete diagnostic registry across all villages</p>
        </div>
        
        <div className="w-full md:w-96 relative">
          <input 
            type="text"
            className="w-full p-5 pl-14 bg-white border border-slate-200 rounded-3xl outline-none focus:ring-8 focus:ring-cyan-500/5 focus:border-[#004d55] transition-all font-medium shadow-sm"
            placeholder="Search patient or specialty..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          <svg className="w-6 h-6 absolute left-5 top-1/2 -translate-y-1/2 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredRecords.length === 0 ? (
          <div className="col-span-full py-20 text-center glass-panel rounded-[48px] border-2 border-dashed border-slate-200">
             <p className="text-slate-300 font-black uppercase tracking-[0.3em]">No Records Found</p>
          </div>
        ) : (
          filteredRecords.map(record => (
            <div key={record.id} className="glass-panel p-8 rounded-[40px] border border-white hover:border-cyan-200 transition-all hover:shadow-2xl hover:-translate-y-1 group">
               <div className="flex justify-between items-start mb-6">
                 <div>
                   <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{new Date(record.timestamp).toLocaleDateString()} • {new Date(record.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</p>
                   <h4 className="text-2xl font-black text-slate-800 mt-1">{getPatientName(record.patientId)}</h4>
                 </div>
                 <span className={`px-3 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-widest shadow-sm ${getRiskBadge(record.riskLevel)}`}>
                   {record.riskLevel}
                 </span>
               </div>

               <div className="space-y-4">
                 <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Recommended Action</p>
                    <p className="text-sm font-black text-[#004d55] uppercase">{record.recommendedSpecialist}</p>
                 </div>
                 
                 <div className="relative">
                   <p className="text-xs text-slate-500 font-medium line-clamp-3 leading-relaxed italic">
                     "{record.localLanguageSummary || record.summary}"
                   </p>
                   <div className="absolute inset-x-0 bottom-0 h-4 bg-gradient-to-t from-white to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
                 </div>
               </div>

               <div className="mt-8 pt-6 border-t border-slate-50 flex items-center justify-between">
                  <p className="text-[9px] font-black text-slate-300 uppercase tracking-widest">ID: {record.id.slice(0,10)}</p>
                  <button className="text-[9px] font-black text-cyan-600 uppercase tracking-widest hover:text-[#004d55] transition-colors">View Details →</button>
               </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default HistoryArchive;
