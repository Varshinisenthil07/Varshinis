
import React, { useState, useEffect } from 'react';
import { ScreeningResult, RiskLevel, AuthUser } from '../types';
import { generateSpeech, findNearbyHospitals } from '../services/geminiService';
import { storageService } from '../services/storageService';

interface SpecialistCardProps {
  result: Partial<ScreeningResult> & { logicInsight?: string };
  language: string;
  user: AuthUser;
  onFeedbackSaved?: () => void;
}

function decode(base64: string) {
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) bytes[i] = binaryString.charCodeAt(i);
  return bytes;
}

async function decodeAudioData(data: Uint8Array, ctx: AudioContext, sampleRate: number): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const buffer = ctx.createBuffer(1, dataInt16.length, sampleRate);
  const channelData = buffer.getChannelData(0);
  for (let i = 0; i < dataInt16.length; i++) channelData[i] = dataInt16[i] / 32768.0;
  return buffer;
}

const SpecialistCard: React.FC<SpecialistCardProps> = ({ result, language, user, onFeedbackSaved }) => {
  const [isPlaying, setIsPlaying] = useState<string | null>(null);
  const [audioContext, setAudioContext] = useState<AudioContext | null>(null);
  const [showSavedToast, setShowSavedToast] = useState(false);
  const [isCorrecting, setIsCorrecting] = useState(false);
  const [workerNotes, setWorkerNotes] = useState('');
  const [feedbackSuccess, setFeedbackSuccess] = useState(false);
  const [nearbyHospitals, setNearbyHospitals] = useState<{ text: string, links: any[] } | null>(null);
  const [isLoadingHospitals, setIsLoadingHospitals] = useState(false);

  useEffect(() => {
    if (result.id) {
      setShowSavedToast(true);
      const timer = setTimeout(() => setShowSavedToast(false), 5000);
      return () => clearTimeout(timer);
    }
  }, [result.id]);

  useEffect(() => {
    // Only fetch hospitals if we are online and have a specialist identified
    if (result.recommendedSpecialist && result.recommendedSpecialist !== "Preliminary Assessment" && user.location && navigator.onLine) {
      fetchHospitals();
    }
  }, [result.recommendedSpecialist, user.location]);

  const fetchHospitals = async () => {
    if (!result.recommendedSpecialist || !user.location) return;
    setIsLoadingHospitals(true);
    try {
      const data = await findNearbyHospitals(result.recommendedSpecialist, user.location, language);
      setNearbyHospitals(data);
    } catch (e) {
      console.error("Failed to find hospitals", e);
    } finally {
      setIsLoadingHospitals(false);
    }
  };

  const getRiskColor = (level?: RiskLevel) => {
    if (!result.isSynced) return 'bg-orange-500 text-white'; // Pending Sync state
    switch (level) {
      case RiskLevel.EMERGENCY: return 'bg-red-600 text-white';
      case RiskLevel.HIGH: return 'bg-orange-500 text-white';
      case RiskLevel.MEDIUM: return 'bg-yellow-400 text-slate-800';
      case RiskLevel.LOW: return 'bg-emerald-500 text-white';
      default: return 'bg-slate-200 text-slate-600';
    }
  };

  const handlePrint = () => window.print();

  const handlePlayVoice = async (type: 'summary' | 'diet' | 'hospitals') => {
    let textToSpeak = "";
    if (type === 'summary') textToSpeak = result.localLanguageSummary || "";
    else if (type === 'diet') textToSpeak = result.dietaryAdvice || "";
    else if (type === 'hospitals') textToSpeak = nearbyHospitals?.text || "";
    
    if (!textToSpeak) return;

    setIsPlaying(type);
    try {
      let ctx = audioContext;
      if (!ctx) {
        ctx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
        setAudioContext(ctx);
      }
      if (ctx.state === 'suspended') await ctx.resume();

      const base64Audio = await generateSpeech(textToSpeak);
      if (base64Audio) {
        const audioBuffer = await decodeAudioData(decode(base64Audio), ctx, 24000);
        const source = ctx.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(ctx.destination);
        source.start(0);
        source.onended = () => setIsPlaying(null);
      } else {
        setIsPlaying(null);
      }
    } catch (err) {
      console.error("Audio playback error", err);
      setIsPlaying(null);
    }
  };

  const submitFeedback = (isCorrect: boolean) => {
    if (!result.id) return;
    storageService.updateScreeningFeedback(result.id, {
      isCorrect,
      workerNotes: isCorrect ? 'Verified by professional' : workerNotes,
    });
    setFeedbackSuccess(true);
    setIsCorrecting(false);
    setTimeout(() => {
      setFeedbackSuccess(false);
      onFeedbackSaved?.();
    }, 2000);
  };

  const isPendingSync = !result.isSynced;

  return (
    <>
      {showSavedToast && (
        <div className="fixed bottom-10 right-10 bg-[#004d55] text-white px-8 py-5 rounded-[24px] font-black text-xs uppercase tracking-widest shadow-2xl border border-cyan-400 animate-[slideUp_0.4s_ease-out] z-[100] flex items-center gap-4 no-print">
          <div className="w-8 h-8 bg-cyan-400 rounded-full flex items-center justify-center text-[#004d55]">
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
          </div>
          <div><p className="font-black text-[10px] tracking-widest">{isPendingSync ? 'SAVED TO LOCAL NOTEBOOK' : 'DIAGNOSTIC ARCHIVED'}</p></div>
        </div>
      )}

      <div className="glass-panel rounded-[48px] shadow-2xl overflow-hidden border border-white no-print">
        <div className={`px-10 py-6 flex justify-between items-center ${getRiskColor(result.riskLevel)}`}>
          <div className="flex flex-col gap-1">
            <span className="font-black text-xl uppercase tracking-tighter leading-none">
              {isPendingSync ? 'Diagnostic In Buffer' : `Status: ${result.riskLevel}`}
            </span>
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${isPendingSync ? 'bg-white animate-bounce' : 'bg-cyan-400 animate-pulse'}`}></div>
              <span className="text-[9px] font-black uppercase tracking-widest opacity-80">
                {isPendingSync ? 'Local Safety Assessment' : `AI Precision: ${result.confidenceScore}%`}
              </span>
            </div>
          </div>
          {!isPendingSync && (
            <button onClick={handlePrint} className="bg-white/20 hover:bg-white/30 p-3 rounded-2xl transition-all shadow-sm flex items-center gap-2">
              <span className="text-[10px] font-black uppercase">PDF</span>
              <svg className="w-5 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" /></svg>
            </button>
          )}
        </div>
        
        <div className="p-12 space-y-10">
          {isPendingSync && (
            <div className="bg-orange-50 text-orange-800 p-8 rounded-[40px] border-2 border-orange-200 border-dashed text-center space-y-4">
               <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mx-auto shadow-sm">
                  <svg className="w-8 h-8 text-orange-500 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
               </div>
               <h4 className="text-xl font-black uppercase tracking-tight">Offline Persistence Active</h4>
               <p className="text-sm font-bold opacity-70 max-w-sm mx-auto">This report is stored securely on your device. Once MedGo detects internet, the full Gemini AI analysis and specialist routing will be automatically generated.</p>
            </div>
          )}

          <div className="bg-slate-50 p-8 rounded-[40px] border border-slate-100 flex flex-col md:flex-row justify-between items-center gap-8">
            <div className="space-y-3 text-center md:text-left">
              <div className="inline-flex items-center gap-2 bg-cyan-100 text-[#004d55] px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest">
                {isPendingSync ? 'Awaiting Expert Sync' : 'Recommended Referral'}
              </div>
              <h3 className="text-4xl font-black text-slate-900 leading-none uppercase">{result.recommendedSpecialist}</h3>
              {!isPendingSync && result.suggestedDoctorName && (
                <div className="flex items-center gap-2 justify-center md:justify-start">
                  <svg className="w-4 h-4 text-cyan-600" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" /></svg>
                  <span className="text-sm font-bold text-slate-600 uppercase tracking-tight">Consult with {result.suggestedDoctorName}</span>
                </div>
              )}
            </div>
            <div className="w-32 h-32 bg-white rounded-[40px] flex items-center justify-center text-[#004d55] shadow-xl border border-cyan-50 shrink-0 overflow-hidden">
               {result.image ? (
                 <img src={`data:image/jpeg;base64,${result.image}`} className="w-full h-full object-cover" />
               ) : (
                 <svg viewBox="0 0 100 100" className="w-16 h-16" fill="none"><path d="M50 20V80M20 50H80" stroke="currentColor" strokeWidth="10" strokeLinecap="round"/><circle cx="50" cy="50" r="40" stroke="currentColor" strokeWidth="4" strokeDasharray="6 6"/></svg>
               )}
            </div>
          </div>
          
          <div className="grid md:grid-cols-2 gap-8">
            <div className="bg-[#004d55] p-10 rounded-[40px] text-white">
               <div className="flex justify-between items-center mb-6">
                 <h5 className="text-[10px] font-black uppercase tracking-widest opacity-70">
                   {isPendingSync ? 'Local Safety Scan' : `Diagnostic Result (${language})`}
                 </h5>
                 {navigator.onLine && (
                   <button onClick={() => handlePlayVoice('summary')} className={`p-4 rounded-2xl transition-all ${isPlaying === 'summary' ? 'bg-cyan-400 text-[#004d55]' : 'bg-white/10 hover:bg-white/20'}`}>
                     <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20"><path d="M11 5a1 1 0 011 1v8a1 1 0 01-1 1l-3.5-3.5H4a1 1 0 01-1-1v-2a1 1 0 011-1h2.5L11 5z"/></svg>
                   </button>
                 )}
               </div>
               <p className="text-2xl font-medium leading-relaxed italic">"{result.localLanguageSummary}"</p>
            </div>
            <div className="bg-cyan-50/40 p-10 rounded-[40px] border border-cyan-100">
               <div className="flex justify-between items-center mb-6">
                  <h5 className="text-[10px] font-black text-cyan-800 uppercase tracking-widest">
                    {isPendingSync ? 'Instructions While Offline' : 'Patient Support Advice'}
                  </h5>
               </div>
               <p className="text-cyan-950 text-base font-bold leading-loose whitespace-pre-line">{result.dietaryAdvice}</p>
            </div>
          </div>

          {/* Enhanced Hospitals section with distance and time */}
          {!isPendingSync && nearbyHospitals && (
            <div className="bg-white border-2 border-slate-100 p-10 rounded-[48px] shadow-sm">
               <div className="flex items-center justify-between mb-8">
                 <div>
                   <h4 className="text-lg font-black text-slate-800 uppercase tracking-tight">Clinical Facilities Map</h4>
                   <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">Showing paths and travel times from you</p>
                 </div>
                 {navigator.onLine && (
                   <button onClick={() => handlePlayVoice('hospitals')} className={`p-3 rounded-xl transition-all ${isPlaying === 'hospitals' ? 'bg-[#004d55] text-white' : 'text-slate-400 hover:text-[#004d55]'}`}>
                      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path d="M11 5a1 1 0 011 1v8a1 1 0 01-1 1l-3.5-3.5H4a1 1 0 01-1-1v-2a1 1 0 011-1h2.5L11 5z"/></svg>
                   </button>
                 )}
               </div>

               <div className="bg-slate-50 rounded-[32px] p-6 mb-8 border border-slate-100">
                  <p className="text-sm font-medium text-slate-600 leading-relaxed italic">
                    {nearbyHospitals.text}
                  </p>
               </div>

               <div className="flex flex-col gap-6">
                 {nearbyHospitals.links.map((link, idx) => (
                   <div key={idx} className="flex flex-col md:flex-row items-center gap-6 bg-white border border-slate-100 p-6 rounded-[32px] hover:border-cyan-200 transition-all shadow-sm group">
                      <div className="w-14 h-14 bg-cyan-50 rounded-2xl flex items-center justify-center text-cyan-600 shrink-0">
                         <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
                      </div>
                      <div className="flex-1 text-center md:text-left">
                        <h5 className="text-lg font-black text-slate-800 uppercase tracking-tight leading-tight">{link.title}</h5>
                        <div className="flex flex-wrap justify-center md:justify-start gap-3 mt-2">
                           <span className="bg-emerald-50 text-emerald-700 px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest border border-emerald-100">Path Available</span>
                           <span className="bg-blue-50 text-blue-700 px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest border border-blue-100">Live Traffic Aware</span>
                        </div>
                      </div>
                      <a 
                        href={link.uri} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="w-full md:w-auto px-10 py-5 bg-[#004d55] text-white rounded-[20px] font-black text-[11px] uppercase tracking-widest shadow-xl shadow-cyan-900/10 hover:bg-[#003840] transition-all flex items-center justify-center gap-3"
                      >
                        <span>Start Navigation</span>
                        <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 7l5 5m0 0l-5 5m5-5H6"/></svg>
                      </a>
                   </div>
                 ))}
               </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default SpecialistCard;
