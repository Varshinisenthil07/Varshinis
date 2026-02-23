
import React, { useState, useEffect } from 'react';
import { Language, ScreeningResult, RiskLevel, SUPPORTED_LANGUAGES, AuthUser, UserRole, Patient } from './types';
import LanguageSelector from './components/LanguageSelector';
import VoiceAssistant from './components/VoiceAssistant';
import SpecialistCard from './components/SpecialistCard';
import HealthWorkerMode from './components/HealthWorkerMode';
import HistoryArchive from './components/HistoryArchive';
import Login, { Logo } from './components/Login';
import ProfileSetup from './components/ProfileSetup';
import FollowUpInterview from './components/FollowUpInterview';
import PatientHistory from './components/PatientHistory';
import CameraCapture from './components/CameraCapture';
import ChatBot from './components/ChatBot';
import { analyzeSymptoms } from './services/geminiService';
import { storageService } from './services/storageService';
import { getOfflineRiskEstimate } from './services/offlineLogic';

const headerTranslations: Record<Language, any> = {
  en: { dashboard: "Dashboard", archive: "Archive", signout: "Sign Out" },
  hi: { dashboard: "डैशबोर्ड", archive: "संग्रह", signout: "लॉग आउट" },
  bn: { dashboard: "ড্যাশবোর্ড", archive: "আর্কাইভ", signout: "সাইন আউট" },
  // FIX: Fixed invalid shorthand property with spaces in Telugu translation and updated key to 'signout'
  te: { dashboard: "డాష్‌బోర్డ్", archive: "ఆర్కైవ్", signout: "సైన్ అవుట్" },
  ta: { dashboard: "டாஷ்போர்டு", archive: "காப்பகம்", signout: "வெளியேறு" }
};

const HeaderLogo = () => (
  <div className="w-10 h-10">
    <Logo className="w-full h-full" />
  </div>
);

type ViewState = 'dashboard' | 'archive';

const App: React.FC = () => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [language, setLanguage] = useState<Language>('en');
  const [symptoms, setSymptoms] = useState('');
  const [symptomImage, setSymptomImage] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [showInterview, setShowInterview] = useState(false);
  const [result, setResult] = useState<Partial<ScreeningResult> | null>(null);
  const [history, setHistory] = useState<ScreeningResult[]>([]);
  const [activePatientContext, setActivePatientContext] = useState<Patient | null>(null);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [currentView, setCurrentView] = useState<ViewState>('dashboard');

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    
    const savedUser = localStorage.getItem('gs_active_user');
    if (savedUser) {
      const u = JSON.parse(savedUser);
      setUser(u);
    }
    const savedLang = localStorage.getItem('gs_language');
    if (savedLang) setLanguage(savedLang as Language);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // AUTO-SYNC EFFECT: When internet returns, process any pending results
  useEffect(() => {
    if (isOnline && user) {
      const syncPending = async () => {
        const pending = storageService.getPendingScreenings();
        if (pending.length > 0) {
          console.log("Internet Restored: Syncing pending AI reports...");
          for (const item of pending) {
            // Re-analyze using AI
            try {
              const diagnosis = await analyzeSymptoms(
                item.symptoms.join(" "),
                user, // This might need mapping back to specific patient context
                item.followUpData,
                getLanguageName(),
                item.image
              );
              storageService.saveScreening({ ...item, ...diagnosis, isSynced: true });
            } catch (e) {
              console.error("Sync retry failed", e);
            }
          }
          const patientId = activePatientContext?.id || (user?.role === UserRole.PATIENT ? user.id : null);
          if (patientId) refreshHistory(patientId);
        }
      }; // FIX: Removed rogue </div> tag on the line above that was breaking the function scope
      syncPending();
    }
  }, [isOnline, user]);

  const refreshHistory = (patientId: string) => {
    const records = storageService.getScreenings().filter(s => s.patientId === patientId);
    setHistory(records.sort((a,b) => b.timestamp - a.timestamp));
  };

  useEffect(() => {
    const patientId = activePatientContext?.id || (user?.role === UserRole.PATIENT ? user.id : null);
    if (patientId) refreshHistory(patientId);
  }, [user, activePatientContext, result]);

  const handleLogin = (u: AuthUser, lang: Language) => {
    setUser(u);
    setLanguage(lang);
    localStorage.setItem('gs_active_user', JSON.stringify(u));
    localStorage.setItem('gs_language', lang);
  };

  const handleLogout = () => {
    setUser(null);
    setActivePatientContext(null);
    setCurrentView('dashboard');
    localStorage.removeItem('gs_active_user');
  };

  const getLanguageName = () => SUPPORTED_LANGUAGES.find(l => l.code === language)?.name || 'English';
  const ht = headerTranslations[language] || headerTranslations.en;

  const startAnalysis = (input: string) => {
    const finalInput = input.trim() || (symptomImage ? "Analysis requested via photo evidence." : "");
    if (!finalInput || !user) return;
    
    setSymptoms(finalInput);
    setShowInterview(true);
    setResult(null);
  };

  const handleFinalAnalysis = async (followUpData: { question: string; answer: string }[]) => {
    const contextPatient = activePatientContext || (user?.role === UserRole.PATIENT ? {
      id: user.id, name: user.fullName, age: user.age || 25, gender: user.gender as any || 'Female', village: 'Primary',
      surgicalHistory: user.surgicalHistory, chronicConditions: user.chronicConditions
    } as Patient : null);

    if (!contextPatient || !user) return;

    setShowInterview(false);
    setIsAnalyzing(true);
    
    const recordId = `R-${Date.now()}`;
    const offlineEstimate = getOfflineRiskEstimate(symptoms + " " + followUpData.map(f => f.answer).join(" "));

    const baseRecord: ScreeningResult = {
      id: recordId,
      patientId: contextPatient.id,
      workerId: user.role === UserRole.ASHA_WORKER ? user.id : undefined,
      timestamp: Date.now(),
      symptoms: [symptoms],
      image: symptomImage || undefined,
      followUpData,
      isSynced: false,
      riskLevel: offlineEstimate.risk,
      recommendedSpecialist: "Preliminary Assessment",
      summary: "Data saved in local notebook. Awaiting cloud synchronization for expert AI analysis.",
      localLanguageSummary: offlineEstimate.message,
      dietaryAdvice: "Keep the app open when you find internet signal to receive the final doctor recommendation."
    };

    try {
      if (!isOnline) {
        // Force immediate local save without trying AI
        storageService.saveScreening(baseRecord);
        setResult(baseRecord);
        setIsAnalyzing(false);
        return;
      }

      const patientContextForAI: AuthUser = {
        ...user, 
        id: contextPatient.id, 
        fullName: contextPatient.name, 
        age: contextPatient.age, 
        gender: contextPatient.gender,
        surgicalHistory: contextPatient.surgicalHistory,
        chronicConditions: contextPatient.chronicConditions
      };

      const diagnosis = await analyzeSymptoms(
        symptoms, 
        patientContextForAI, 
        followUpData, 
        getLanguageName(), 
        symptomImage || undefined
      );
      
      const completeResult: ScreeningResult = {
        ...baseRecord,
        ...diagnosis,
        isSynced: true
      };

      storageService.saveScreening(completeResult);
      setResult(completeResult);
    } catch (err) {
      console.error("Cloud processing skipped or failed, using local buffer:", err);
      storageService.saveScreening(baseRecord);
      setResult(baseRecord);
    } finally {
      setIsAnalyzing(false);
      refreshHistory(contextPatient.id);
      setSymptomImage(null);
    }
  };

  if (!user) return <Login onLogin={handleLogin} />;
  
  if (user.role === UserRole.PATIENT && !user.profileCompleted) {
    return <ProfileSetup user={user} onComplete={u => { setUser(u); storageService.saveUser(u); localStorage.setItem('gs_active_user', JSON.stringify(u)); }} />;
  }

  const showDiagnosticFlow = user.role === UserRole.PATIENT || activePatientContext !== null;

  return (
    <div className="min-h-screen pb-24">
      <header className="glass-panel sticky top-0 z-50 border-b border-cyan-50 no-print">
        <div className="max-w-6xl mx-auto px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <HeaderLogo />
            <div>
              <h1 className="font-black text-[#004d55] text-xl tracking-tight uppercase">MEDGO</h1>
              <div className="flex items-center gap-2">
                 <span className={`w-1.5 h-1.5 rounded-full ${isOnline ? 'bg-cyan-400 animate-pulse' : 'bg-orange-400'}`}></span>
                 <p className="text-[9px] text-slate-400 font-black uppercase tracking-widest">
                   {!isOnline ? 'Offline Mode' : `${user.role}: ${user.fullName}`}
                 </p>
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            {(user.role === UserRole.ASHA_WORKER) && (
              <>
                <button 
                  onClick={() => { setCurrentView('dashboard'); setActivePatientContext(null); }} 
                  className={`text-[10px] font-black uppercase px-5 py-2.5 rounded-xl transition-all active:scale-95 ${currentView === 'dashboard' ? 'bg-[#004d55] text-white' : 'bg-white text-[#004d55] border border-slate-100'}`}
                >
                  {ht.dashboard}
                </button>
                <button 
                  onClick={() => setCurrentView('archive')} 
                  className={`text-[10px] font-black uppercase px-5 py-2.5 rounded-xl transition-all active:scale-95 ${currentView === 'archive' ? 'bg-[#004d55] text-white' : 'bg-white text-[#004d55] border border-slate-100'}`}
                >
                  {ht.archive}
                </button>
              </>
            )}
            <button onClick={handleLogout} className="text-[10px] font-black text-slate-500 uppercase px-5 py-2.5 bg-slate-100 rounded-xl hover:bg-slate-200 transition-all active:scale-95 ml-2">{ht.signout}</button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-10">
        {currentView === 'archive' ? (
          <HistoryArchive />
        ) : !showDiagnosticFlow ? (
          <div className="no-print">
            <HealthWorkerMode onSelectPatient={setActivePatientContext} isOffline={!isOnline} />
          </div>
        ) : (
          <div className="space-y-10">
            {showInterview ? (
              <div className="no-print">
                <FollowUpInterview 
                  initialSymptoms={symptoms} 
                  language={language} 
                  onComplete={handleFinalAnalysis} 
                  pastRecords={history} 
                  isOffline={!isOnline}
                />
              </div>
            ) : (
              <div className="grid lg:grid-cols-12 gap-10">
                <div className="lg:col-span-5 space-y-8 no-print">
                  {activePatientContext && (
                    <div className="glass-panel p-6 rounded-[32px] border-2 border-cyan-50 shadow-xl bg-cyan-50/10">
                      <div className="flex items-center gap-4 mb-4">
                        <div className="w-12 h-12 bg-[#004d55] rounded-2xl flex items-center justify-center text-white font-black text-xl">
                          {activePatientContext.name[0]}
                        </div>
                        <div>
                          <h4 className="font-black text-slate-800">{activePatientContext.name}</h4>
                          <p className="text-[10px] text-slate-400 font-bold uppercase">{activePatientContext.age}Y • {activePatientContext.gender} • {activePatientContext.village}</p>
                        </div>
                      </div>
                    </div>
                  )}

                  <VoiceAssistant language={language} onTranscriptReady={setSymptoms} />
                  
                  <div className="glass-panel p-8 rounded-[36px] border border-white shadow-xl space-y-6">
                    <div>
                      <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Observation Log</h3>
                      <textarea 
                        className="w-full p-6 bg-slate-50/50 border-2 border-slate-100 rounded-[24px] min-h-[160px] text-lg font-medium focus:ring-8 focus:ring-cyan-500/5 focus:border-[#004d55] outline-none transition-all resize-none shadow-sm"
                        placeholder={`Clinical notes in ${getLanguageName()}...`}
                        value={symptoms}
                        onChange={e => setSymptoms(e.target.value)}
                      />
                    </div>

                    <div className="space-y-4">
                      <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Evidence Documentation</h3>
                      {symptomImage ? (
                        <div className="relative rounded-2xl overflow-hidden border-4 border-white shadow-lg bg-slate-900 group">
                          <img src={`data:image/jpeg;base64,${symptomImage}`} className="w-full h-auto max-h-[300px] object-contain" />
                        </div>
                      ) : (
                        <CameraCapture onCapture={setSymptomImage} />
                      )}
                    </div>

                    <button 
                      onClick={() => startAnalysis(symptoms)}
                      disabled={isAnalyzing || (!symptoms.trim() && !symptomImage)}
                      className={`w-full mt-6 text-white font-black py-5 rounded-[24px] shadow-2xl uppercase tracking-widest text-xs transition-all active:scale-95 disabled:bg-slate-100 disabled:text-slate-300 ${isOnline ? 'bg-[#004d55] shadow-cyan-900/10 hover:bg-[#003840]' : 'bg-orange-600 shadow-orange-900/10'}`}
                    >
                      {isAnalyzing ? 'Triage Engine Processing...' : isOnline ? 'Initiate AI Screening' : 'Save Locally (Offline)'}
                    </button>
                  </div>

                  <PatientHistory 
                    history={history} 
                    surgicalHistory={activePatientContext?.surgicalHistory || user.surgicalHistory}
                    chronicConditions={activePatientContext?.chronicConditions || user.chronicConditions}
                  />
                </div>
                
                <div className="lg:col-span-7">
                  {isAnalyzing && (
                    <div className="h-full flex flex-col items-center justify-center space-y-8 py-32 glass-panel rounded-[48px] border-2 border-dashed border-cyan-100 animate-pulse no-print">
                       <div className="relative">
                         <div className="w-28 h-28 border-8 border-[#004d55] border-t-transparent rounded-full animate-spin"></div>
                       </div>
                       <div className="text-center">
                          <p className="text-[#004d55] font-black text-2xl tracking-tight uppercase">Analyzing Evidence</p>
                          <p className="text-slate-400 text-[10px] font-black uppercase mt-2 tracking-[0.2em]">Checking pattern matches...</p>
                       </div>
                    </div>
                  )}
                  {result && !isAnalyzing && (
                    <div className="animate-[slideUp_0.6s_ease-out]">
                      <SpecialistCard 
                        result={result} 
                        language={getLanguageName()} 
                        user={activePatientContext ? {
                          ...user, 
                          id: activePatientContext.id, 
                          fullName: activePatientContext.name, 
                          age: activePatientContext.age, 
                          gender: activePatientContext.gender,
                          surgicalHistory: activePatientContext.surgicalHistory,
                          chronicConditions: activePatientContext.chronicConditions
                        } as AuthUser : user} 
                        onFeedbackSaved={() => activePatientContext && refreshHistory(activePatientContext.id)}
                      />
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {!isOnline && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[100] px-8 py-4 bg-orange-600 text-white rounded-full font-black text-[10px] uppercase tracking-widest shadow-2xl flex items-center gap-3 animate-bounce no-print">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
          Pending AI Sync
        </div>
      )}

      <ChatBot language={language} />
    </div>
  );
};

export default App;
