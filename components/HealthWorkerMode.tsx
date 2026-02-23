
import React, { useState, useEffect } from 'react';
import { Patient, ScreeningResult, RiskLevel, LoginSession } from '../types';
import { storageService } from '../services/storageService';

interface HealthWorkerModeProps {
  onSelectPatient: (patient: Patient) => void;
  isOffline?: boolean;
}

const HealthWorkerMode: React.FC<HealthWorkerModeProps> = ({ onSelectPatient, isOffline }) => {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [screenings, setScreenings] = useState<ScreeningResult[]>([]);
  const [sessions, setSessions] = useState<LoginSession[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [view, setView] = useState<'patients' | 'sessions'>('patients');
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSync, setLastSync] = useState<number | null>(null);
  
  const [newPatient, setNewPatient] = useState({ 
    name: '', 
    age: '', 
    gender: 'Female', 
    village: '',
    surgicalHistory: '',
    chronicConditions: ''
  });

  useEffect(() => {
    refreshData();
  }, []);

  const refreshData = () => {
    setPatients(storageService.getPatients());
    setScreenings(storageService.getScreenings());
    setSessions(storageService.getSessions());
    setLastSync(storageService.getLastSync());
  };

  const addPatient = () => {
    if (!newPatient.name || !newPatient.age) return;
    const p: Patient = {
      id: `P-${Date.now()}`,
      name: newPatient.name,
      age: parseInt(newPatient.age),
      gender: newPatient.gender as any,
      village: newPatient.village || 'Primary Health Center',
      surgicalHistory: newPatient.surgicalHistory,
      chronicConditions: newPatient.chronicConditions,
      isSynced: false
    };
    storageService.savePatient(p);
    refreshData();
    setNewPatient({ name: '', age: '', gender: 'Female', village: '', surgicalHistory: '', chronicConditions: '' });
    setShowAdd(false);
  };

  const syncAllData = async () => {
    if (isOffline) return;
    setIsSyncing(true);
    const success = await storageService.syncToCloud();
    if (success) {
      setLastSync(Date.now());
      refreshData();
    }
    setIsSyncing(false);
  };

  const getRiskBadge = (item: ScreeningResult) => {
    if (!item.isSynced) return 'bg-slate-800 text-white animate-pulse';
    switch (item.riskLevel) {
      case RiskLevel.EMERGENCY: return 'bg-red-500 text-white';
      case RiskLevel.HIGH: return 'bg-orange-500 text-white';
      case RiskLevel.MEDIUM: return 'bg-yellow-400 text-slate-800';
      case RiskLevel.LOW: return 'bg-green-500 text-white';
      default: return 'bg-slate-200 text-slate-500';
    }
  };

  const pendingScreeningsCount = screenings.filter(s => !s.isSynced).length;
  const pendingPatientsCount = patients.filter(p => !p.isSynced).length;
  const totalPending = pendingScreeningsCount + pendingPatientsCount;

  return (
    <div className="space-y-6">
      {/* PROMINENT SYNC BANNER */}
      {totalPending > 0 && (
        <div className="bg-gradient-to-r from-orange-500 to-amber-600 rounded-[32px] p-1 shadow-2xl shadow-orange-200/50 animate-[slideDown_0.4s_ease-out] overflow-hidden">
          <div className="bg-white/5 backdrop-blur-sm px-8 py-5 flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-5 text-white">
              <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center relative">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                <span className="absolute -top-1 -right-1 flex h-4 w-4">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-4 w-4 bg-white text-[9px] font-black text-orange-600 items-center justify-center">!</span>
                </span>
              </div>
              <div>
                <h4 className="font-black text-lg tracking-tight uppercase leading-none">Local Data Buffer Active</h4>
                <p className="text-white/80 text-[10px] font-black uppercase tracking-widest mt-1">
                  {pendingPatientsCount} Enrollment{pendingPatientsCount !== 1 ? 's' : ''}, {pendingScreeningsCount} Report{pendingScreeningsCount !== 1 ? 's' : ''} stored locally
                </p>
              </div>
            </div>
            <button 
              onClick={syncAllData}
              disabled={isSyncing || isOffline}
              title="Pending records found. Sync to cloud."
              className={`w-full md:w-auto px-10 py-4 rounded-2xl font-black text-xs uppercase transition-all active:scale-95 flex items-center justify-center gap-3 ${
                isOffline 
                  ? 'bg-white/10 text-white/40 cursor-not-allowed' 
                  : `bg-white text-orange-600 hover:bg-orange-50 shadow-xl ${!isSyncing ? 'animate-sync-attention' : ''}`
              }`}
            >
              {isSyncing ? (
                <>
                  <svg className="w-4 h-4 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                  Syncing to Server...
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M9 19l3 3m0 0l3-3m-3 3V10" />
                  </svg>
                  Restore Cloud Data
                </>
              )}
            </button>
          </div>
        </div>
      )}

      <div className="bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-slate-200">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h2 className="text-2xl font-black text-slate-800 tracking-tight">Worker Dashboard</h2>
            <div className="flex items-center gap-2 text-[10px] text-slate-400 font-black uppercase mt-1 tracking-widest">
              <span className={`w-2.5 h-2.5 rounded-full ${isOffline ? 'bg-orange-500' : 'bg-green-500'}`}></span>
              {isOffline ? 'Offline Mode Active' : lastSync ? `Last Reconciliation: ${new Date(lastSync).toLocaleTimeString()}` : 'System Synchronized'}
            </div>
          </div>
          <div className="flex gap-3 w-full md:w-auto">
            <button 
              onClick={() => setShowAdd(true)}
              className="flex-1 md:flex-none bg-[#004d55] text-white px-8 py-4 rounded-2xl font-black text-xs uppercase hover:bg-[#003840] shadow-xl shadow-cyan-100 active:scale-95 transition-all border-2 border-transparent"
            >
              + Add New Patient
            </button>
          </div>
        </div>

        <div className="flex gap-4 mb-6 border-b border-slate-100 pb-2">
           <button 
            onClick={() => setView('patients')}
            className={`text-[10px] font-black uppercase tracking-widest pb-2 px-2 transition-all ${view === 'patients' ? 'text-[#004d55] border-b-2 border-[#004d55]' : 'text-slate-400 hover:text-slate-600'}`}
           >
             Patient Registry
           </button>
           <button 
            onClick={() => setView('sessions')}
            className={`text-[10px] font-black uppercase tracking-widest pb-2 px-2 transition-all ${view === 'sessions' ? 'text-[#004d55] border-b-2 border-[#004d55]' : 'text-slate-400 hover:text-slate-600'}`}
           >
             Access History
           </button>
        </div>

        {showAdd && view === 'patients' && (
          <div className="mb-8 p-6 border-2 border-cyan-100 rounded-3xl bg-cyan-50/50 space-y-4 animate-[slideDown_0.3s_ease-out]">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <input 
                placeholder="Name" 
                className="p-4 rounded-xl border-2 border-white bg-white focus:border-[#004d55] outline-none transition-all" 
                value={newPatient.name} 
                onChange={e => setNewPatient({...newPatient, name: e.target.value})} 
              />
              <input 
                placeholder="Age" 
                type="number" 
                className="p-4 rounded-xl border-2 border-white bg-white focus:border-[#004d55] outline-none transition-all" 
                value={newPatient.age} 
                onChange={e => setNewPatient({...newPatient, age: e.target.value})} 
              />
              <select 
                className="p-4 rounded-xl border-2 border-white bg-white focus:border-[#004d55] outline-none transition-all" 
                value={newPatient.gender} 
                onChange={e => setNewPatient({...newPatient, gender: e.target.value})}
              >
                <option>Female</option>
                <option>Male</option>
                <option>Other</option>
              </select>
              <input 
                placeholder="Village" 
                className="p-4 rounded-xl border-2 border-white bg-white focus:border-[#004d55] outline-none transition-all" 
                value={newPatient.village} 
                onChange={e => setNewPatient({...newPatient, village: e.target.value})} 
              />
            </div>
            <button onClick={addPatient} className="w-full bg-[#004d55] text-white py-4 rounded-xl font-black uppercase text-xs transition-all active:scale-[0.99]">Enroll Patient (Offline OK)</button>
          </div>
        )}

        {view === 'patients' ? (
          <div className="overflow-hidden rounded-2xl border border-slate-100">
            <table className="w-full text-left">
              <thead className="bg-slate-50 border-b border-slate-100 text-slate-400 text-[10px] uppercase font-black tracking-widest">
                <tr>
                  <th className="py-4 px-6">Patient Details</th>
                  <th className="py-4 px-6">Location</th>
                  <th className="py-4 px-6">Health Profile</th>
                  <th className="py-4 px-6 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {patients.map(p => {
                  const patientScreenings = screenings.filter(s => s.patientId === p.id).sort((a,b) => b.timestamp - a.timestamp);
                  const lastScreen = patientScreenings[0];
                  const hasUnsynced = !p.isSynced || patientScreenings.some(s => !s.isSynced);
                  
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/50 transition-colors group">
                      <td className="py-5 px-6">
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-sm border-2 ${p.isSynced ? 'bg-white text-[#004d55] border-slate-100' : 'bg-orange-50 text-orange-600 border-orange-100 animate-pulse'}`}>
                            {p.name[0]}
                          </div>
                          <div>
                            <div className="font-bold text-slate-800 text-sm flex items-center gap-2">
                              {p.name}
                              {!p.isSynced && (
                                <svg className="w-4 h-4 text-orange-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                              )}
                            </div>
                            <div className="text-[10px] text-slate-400 font-bold uppercase">{p.age}Y • {p.gender}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-5 px-6">
                        <span className="text-xs font-bold text-slate-600 bg-slate-100 px-2 py-1 rounded-md">{p.village}</span>
                      </td>
                      <td className="py-5 px-6">
                        {lastScreen ? (
                          <div className="flex items-center gap-2">
                             <span className={`px-2 py-1 rounded-md text-[10px] font-black uppercase tracking-tighter ${getRiskBadge(lastScreen)}`}>
                               {!lastScreen.isSynced ? 'Offline Wait' : lastScreen.riskLevel}
                             </span>
                          </div>
                        ) : (
                          <span className="text-[10px] text-slate-300 font-black uppercase italic tracking-widest">No Record</span>
                        )}
                      </td>
                      <td className="py-5 px-6 text-right">
                        <button 
                          onClick={() => onSelectPatient(p)}
                          className="bg-cyan-50 text-[#004d55] px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-[#004d55] hover:text-white transition-all shadow-sm"
                        >
                          Open Clinic
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="space-y-4">
             {sessions.map(s => (
               <div key={s.id} className="p-4 bg-slate-50 rounded-2xl flex justify-between items-center border border-slate-100">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center text-[#004d55] font-black text-lg border border-slate-200">
                      {s.username[0]}
                    </div>
                    <div>
                       <p className="text-xs font-black text-slate-800 uppercase tracking-tight">{s.username}</p>
                       <p className="text-[9px] text-slate-400 font-bold uppercase">Authorized Access</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] font-black text-[#004d55]">{new Date(s.timestamp).toLocaleDateString()}</p>
                  </div>
               </div>
             ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default HealthWorkerMode;
