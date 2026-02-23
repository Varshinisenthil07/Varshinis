
import React, { useState, useRef, useEffect } from 'react';
import { GoogleGenAI, Modality, LiveServerMessage } from '@google/genai';
import { Language, SUPPORTED_LANGUAGES } from '../types';

interface VoiceAssistantProps {
  language: Language;
  onTranscriptReady: (text: string) => void;
  isCompact?: boolean;
}

function encode(bytes: Uint8Array) {
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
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

const VoiceAssistant: React.FC<VoiceAssistantProps> = ({ language, onTranscriptReady, isCompact = false }) => {
  const [isActive, setIsActive] = useState(false);
  const [status, setStatus] = useState<string>('Ready');
  const [isAiProcessing, setIsAiProcessing] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [audioLevel, setAudioLevel] = useState(0);
  
  const sessionRef = useRef<any>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const analyserRef = useRef<AnalyserNode | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const transcriptEndRef = useRef<HTMLDivElement>(null);

  const currentLang = SUPPORTED_LANGUAGES.find(l => l.code === language);
  const langName = currentLang?.name || 'English';

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [transcript]);

  useEffect(() => {
    if (!isActive || !canvasRef.current || !analyserRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const analyser = analyserRef.current;
    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    const draw = () => {
      if (!isActive) return;
      requestAnimationFrame(draw);
      analyser.getByteTimeDomainData(dataArray);

      if (!ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      const gradient = ctx.createLinearGradient(0, 0, canvas.width, 0);
      gradient.addColorStop(0, '#22d3ee'); 
      gradient.addColorStop(0.5, '#004d55'); 
      gradient.addColorStop(1, '#22d3ee'); 

      ctx.lineWidth = 5;
      ctx.strokeStyle = gradient;
      ctx.lineCap = 'round';
      ctx.beginPath();

      const sliceWidth = canvas.width * 1.0 / bufferLength;
      let x = 0;

      for (let i = 0; i < bufferLength; i++) {
        const v = dataArray[i] / 128.0;
        const y = v * canvas.height / 2;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
        x += sliceWidth;
      }

      ctx.lineTo(canvas.width, canvas.height / 2);
      ctx.stroke();

      ctx.globalAlpha = 0.15;
      ctx.setTransform(1, 0, 0, -0.4, 0, canvas.height * 1.4);
      ctx.drawImage(canvas, 0, 0);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1.0;

      let sum = 0;
      for (let i = 0; i < bufferLength; i++) {
        sum += Math.abs(dataArray[i] - 128);
      }
      setAudioLevel(sum / bufferLength);
    };

    draw();
  }, [isActive]);

  const stopAllAudio = () => {
    sourcesRef.current.forEach(s => { try { s.stop(); } catch(e){} });
    sourcesRef.current.clear();
    nextStartTimeRef.current = 0;
  };

  const startSession = async () => {
    try {
      setStatus('Starting AI...');
      
      if (!outputAudioContextRef.current) {
        outputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      }
      if (outputAudioContextRef.current.state === 'suspended') {
        await outputAudioContextRef.current.resume();
      }

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const inputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      const source = inputCtx.createMediaStreamSource(stream);
      const analyser = inputCtx.createAnalyser();
      analyser.fftSize = 1024;
      source.connect(analyser);
      analyserRef.current = analyser;

      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

      const buildSystemInstruction = () => {
        const greeting = language === 'hi' ? 'नमस्ते, मैं मेडगो असिस्टेंट हूँ।' : 
                         language === 'bn' ? 'নমস্কার, আমি মেডগো অ্যাসিস্ট্যান্ট।' :
                         language === 'ta' ? 'வணக்கம், நான் மெட்கో உதவியாளர்.' :
                         language === 'te' ? 'నమస్తే, నేను మెడ్గో అసిస్టెంట్.' :
                         'Hello, I am the MedGo Assistant.';

        const scriptRule = language === 'en' 
          ? "CRITICAL: USE ONLY LATIN SCRIPT (A-Z). ABSOLUTELY NO DEVANAGARI OR HINDI SCRIPT ALLOWED." 
          : `CRITICAL: USE ONLY ${langName.toUpperCase()} SCRIPT.`;

        return `SYSTEM OVERRIDE: YOU ARE A UNILINGUAL CLINICAL SCRIBE.
        TARGET LANGUAGE: ${langName.toUpperCase()}.
        ${scriptRule}
        
        RULES:
        1. TRANSCRIPTION SCRIPT: The 'inputTranscription' MUST BE WRITTEN IN THE LATIN ALPHABET if English is selected. Do not use Hindi script to write English words.
        2. TRANSLATION: If user speaks any local dialect, convert it to ${langName} immediately for the text transcript.
        3. NO HINDI SCRIPT FOR ENGLISH: Even if the user has an Indian accent, the transcript MUST be in English text (A-Z).
        4. GREETING: "${greeting}"
        5. DO NOT HALLUCINATE: Only transcribe what is clinically relevant.
        6. NO CODE-SWITCHING: Stay strictly in ${langName}.`;
      };

      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-12-2025',
        callbacks: {
          onopen: () => {
            setIsActive(true);
            setStatus('Active Listening...');
            
            sessionPromise.then(s => {
              if (s) s.sendRealtimeInput({ media: { data: encode(new Uint8Array(new Int16Array([0]).buffer)), mimeType: 'audio/pcm;rate=16000' } });
            });

            const scriptProcessor = inputCtx.createScriptProcessor(4096, 1, 1);
            scriptProcessor.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
              const int16 = new Int16Array(inputData.length);
              for (let i = 0; i < inputData.length; i++) int16[i] = inputData[i] * 32768;
              
              sessionPromise.then(s => {
                if (s) s.sendRealtimeInput({ 
                  media: { data: encode(new Uint8Array(int16.buffer)), mimeType: 'audio/pcm;rate=16000' } 
                });
              });
            };
            source.connect(scriptProcessor);
            scriptProcessor.connect(inputCtx.destination);
          },
          onmessage: async (m: LiveServerMessage) => {
            if (m.serverContent?.inputTranscription) {
              setTranscript(prev => prev + m.serverContent!.inputTranscription!.text + ' ');
              setIsAiProcessing(true);
            }
            
            const base64Audio = m.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
            if (base64Audio && outputAudioContextRef.current) {
              setIsAiProcessing(false);
              const ctx = outputAudioContextRef.current;
              const audioBuffer = await decodeAudioData(decode(base64Audio), ctx, 24000);
              
              const s = ctx.createBufferSource();
              s.buffer = audioBuffer;
              s.connect(ctx.destination);
              
              const startTime = Math.max(ctx.currentTime, nextStartTimeRef.current);
              s.start(startTime);
              nextStartTimeRef.current = startTime + audioBuffer.duration;
              sourcesRef.current.add(s);
              s.onended = () => sourcesRef.current.delete(s);
            }

            if (m.serverContent?.interrupted) stopAllAudio();
          },
          onerror: (e) => {
            console.error('Session error', e);
            setStatus('Error');
            stopSession();
          },
          onclose: () => {
            setIsActive(false);
            setStatus('Disconnected');
          }
        },
        config: {
          responseModalities: [Modality.AUDIO],
          inputAudioTranscription: {},
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } }
          },
          systemInstruction: buildSystemInstruction()
        }
      });
      sessionRef.current = await sessionPromise;
    } catch (err) {
      console.error(err);
      setStatus('Access Blocked');
    }
  };

  const stopSession = () => {
    if (sessionRef.current) {
      sessionRef.current.close();
      sessionRef.current = null;
    }
    stopAllAudio();
    setIsActive(false);
    setStatus('Ready');
  };

  const clearTranscript = () => {
    setTranscript('');
  };

  const submitTranscript = () => {
    onTranscriptReady(transcript);
    stopSession();
  };

  return (
    <div className={`glass-panel p-6 rounded-[40px] transition-all duration-500 border-2 ${isActive ? 'border-cyan-400 shadow-[0_20px_80px_-15px_rgba(0,186,211,0.25)] bg-white' : 'border-white shadow-sm'}`}>
      <div className="flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="relative">
              <div className={`w-4 h-4 rounded-full ${isActive ? 'bg-cyan-500 animate-pulse' : 'bg-slate-300'}`}></div>
              {isActive && (
                <div className="absolute inset-0 w-4 h-4 rounded-full bg-cyan-400 animate-ping opacity-50"></div>
              )}
            </div>
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-0.5">{status}</p>
              <h3 className="text-xl font-black text-[#004d55] tracking-tight">{langName} Voice Aid</h3>
            </div>
          </div>
          
          <button 
            onClick={isActive ? stopSession : startSession}
            style={{ transform: `scale(${1 + (audioLevel / 80)})` }}
            className={`relative group flex items-center justify-center w-16 h-16 rounded-[24px] transition-all duration-300 shadow-2xl active:scale-90 z-10 ${isActive ? 'bg-red-500 hover:bg-red-600' : 'bg-[#004d55] hover:bg-[#003840]'}`}
          >
            {isActive ? (
              <div className="w-6 h-6 bg-white rounded-[4px] animate-pulse"></div>
            ) : (
              <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
              </svg>
            )}
            {isActive && <div className="absolute inset-0 rounded-[24px] border-2 border-white/20 animate-ping"></div>}
          </button>
        </div>

        <div className={`relative h-24 w-full bg-slate-50/50 rounded-[30px] overflow-hidden border border-slate-100 flex items-center justify-center transition-all duration-500 ${isActive ? 'opacity-100 ring-2 ring-cyan-50' : 'opacity-40'}`}>
          <canvas ref={canvasRef} width={500} height={80} className="w-full h-full" />
          {!isActive && (
            <div className="absolute inset-0 flex items-center justify-center">
              <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest">TAP FOR VOICE CONSULTATION</p>
            </div>
          )}
        </div>

        {transcript && (
          <div className="space-y-4 animate-[slideUp_0.4s_ease-out]">
            <div className="relative group">
              <div className="max-h-[180px] overflow-y-auto p-6 bg-cyan-50/20 rounded-[32px] border border-cyan-100/40 scrollbar-hide">
                 <p className="text-lg font-bold text-slate-700 italic leading-relaxed">
                   {isAiProcessing && <span className="inline-block w-2 h-2 bg-cyan-400 rounded-full animate-bounce mr-2"></span>}
                   "{transcript.trim()}"
                 </p>
                 <div ref={transcriptEndRef} />
              </div>
              <button 
                onClick={clearTranscript}
                className="absolute top-4 right-4 p-2 bg-white/80 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity text-slate-400 hover:text-red-500 shadow-sm"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
              </button>
            </div>
            
            <div className="flex gap-3">
              <button 
                onClick={submitTranscript}
                className="flex-[2] bg-[#004d55] text-white font-black py-5 rounded-[24px] text-xs uppercase tracking-widest hover:bg-[#003840] shadow-xl transition-all flex items-center justify-center gap-2"
              >
                <span>Process Transcript</span>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
              </button>
              <button 
                onClick={() => { clearTranscript(); stopSession(); }}
                className="flex-1 bg-white text-slate-400 font-black py-5 rounded-[24px] text-[10px] uppercase tracking-widest hover:bg-slate-50 border border-slate-100 transition-all"
              >
                Reset
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default VoiceAssistant;
