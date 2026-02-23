
import React, { useState, useEffect } from 'react';
import VoiceAssistant from './VoiceAssistant';
import { Language, SUPPORTED_LANGUAGES, ScreeningResult } from '../types';
import { generateNextQuestion } from '../services/geminiService';

interface FollowUpInterviewProps {
  initialSymptoms: string;
  language: Language;
  onComplete: (answers: { question: string; answer: string }[]) => void;
  pastRecords: ScreeningResult[];
  isOffline?: boolean;
}

const FollowUpInterview: React.FC<FollowUpInterviewProps> = ({ initialSymptoms, language, onComplete, pastRecords, isOffline }) => {
  const [history, setHistory] = useState<{ question: string; answer: string }[]>([]);
  const [currentQuestion, setCurrentQuestion] = useState<string>('');
  const [currentAnswer, setCurrentAnswer] = useState('');
  const [isThinking, setIsThinking] = useState(true);
  const MAX_QUESTIONS = 3; 

  // FALLBACK FIXED: Defaulted to English if current language config is missing.
  const langName = SUPPORTED_LANGUAGES.find(l => l.code === language)?.name || 'English';
  const pastSummary = pastRecords.length > 0 ? `Patient history exists. Last summary: ${pastRecords[0].summary}` : "First visit.";

  useEffect(() => {
    fetchNextQuestion([]);
  }, []);

  const fetchNextQuestion = async (updatedHistory: { question: string; answer: string }[]) => {
    if (updatedHistory.length >= MAX_QUESTIONS) {
      onComplete(updatedHistory);
      return;
    }

    setIsThinking(true);
    try {
      if (isOffline) {
        throw new Error("Offline");
      }

      const result = await generateNextQuestion(initialSymptoms, updatedHistory, langName, pastSummary);
      if (result.isComplete) {
        onComplete(updatedHistory);
      } else {
        setCurrentQuestion(result.question);
      }
    } catch (err) {
      const staticQuestions = [
        "How long have you been experiencing these symptoms?",
        "Do you have a fever or high body temperature?",
        "Are you currently taking any medications?",
      ];
      setCurrentQuestion(staticQuestions[updatedHistory.length] || "Please provide any additional details.");
    } finally {
      setIsThinking(false);
    }
  };

  const handleNext = () => {
    if (!currentAnswer.trim()) return;
    const updatedHistory = [...history, { question: currentQuestion, answer: currentAnswer }];
    setHistory(updatedHistory);
    setCurrentAnswer('');
    
    if (updatedHistory.length >= MAX_QUESTIONS) {
      onComplete(updatedHistory);
    } else {
      fetchNextQuestion(updatedHistory);
    }
  };

  const handleVoiceTranscript = (text: string) => {
    setCurrentAnswer(prev => (prev ? prev + ' ' + text : text));
  };

  const progressPercent = (history.length / MAX_QUESTIONS) * 100;

  return (
    <div className="glass-panel p-8 md:p-12 rounded-[48px] shadow-2xl border border-white/80 animate-[slideUp_0.4s_ease-out] max-w-2xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center gap-3">
          <div className="w-2.5 h-2.5 bg-[#004d55] rounded-full animate-pulse"></div>
          <h3 className="font-black text-[#004d55] uppercase tracking-widest text-[10px]">Clinical Intake</h3>
        </div>
        <div className="text-[10px] font-black text-cyan-600 uppercase bg-cyan-50 px-4 py-2 rounded-xl border border-cyan-100">
          Q {Math.min(history.length + 1, MAX_QUESTIONS)} / {MAX_QUESTIONS} {isOffline && '(Offline)'}
        </div>
      </div>

      <div className="w-full h-2 bg-slate-100 rounded-full mb-10 overflow-hidden shadow-inner">
        <div 
          className="h-full bg-gradient-to-r from-[#004d55] to-cyan-500 transition-all duration-700 ease-in-out" 
          style={{ width: `${progressPercent}%` }}
        ></div>
      </div>
      
      {isThinking ? (
        <div className="py-24 flex flex-col items-center justify-center space-y-6">
           <div className="w-12 h-12 border-4 border-[#004d55] border-t-transparent rounded-full animate-spin"></div>
           <p className="text-slate-400 font-black text-[10px] uppercase tracking-widest">Processing Clinical Context...</p>
        </div>
      ) : (
        <div className="animate-[fadeIn_0.5s_ease-out]">
          <div className="mb-8">
            <h2 className="text-3xl font-black text-slate-900 leading-tight tracking-tight">
              {currentQuestion}
            </h2>
          </div>

          <div className="space-y-6">
            <textarea 
              className="w-full p-8 bg-slate-50 border-2 border-slate-100 rounded-[32px] outline-none focus:border-[#004d55] min-h-[200px] text-xl font-medium transition-all resize-none shadow-sm"
              placeholder="Enter details..."
              value={currentAnswer}
              onChange={e => setCurrentAnswer(e.target.value)}
              autoFocus
            />

            {!isOffline && <VoiceAssistant language={language} onTranscriptReady={handleVoiceTranscript} isCompact={true} />}

            <button 
              onClick={handleNext}
              disabled={!currentAnswer.trim() || isThinking}
              className="w-full py-6 bg-[#004d55] text-white font-black rounded-[32px] shadow-2xl shadow-cyan-900/10 hover:bg-[#003840] transition-all active:scale-[0.98] flex items-center justify-center gap-3 uppercase tracking-widest text-xs disabled:bg-slate-100 disabled:text-slate-300"
            >
              {history.length + 1 === MAX_QUESTIONS ? 'Complete Assessment' : 'Next Step'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default FollowUpInterview;
