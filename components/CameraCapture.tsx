
import React, { useRef, useState, useEffect } from 'react';

interface CameraCaptureProps {
  onCapture: (base64: string) => void;
  label?: string;
}

const CameraCapture: React.FC<CameraCaptureProps> = ({ onCapture, label = "Take a photo of symptom" }) => {
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [isReady, setIsReady] = useState(false);

  const startCamera = async () => {
    try {
      // Try environment first, then fallback to any available camera
      let mediaStream: MediaStream;
      try {
        mediaStream = await navigator.mediaDevices.getUserMedia({ 
          video: { facingMode: 'environment' } 
        });
      } catch (e) {
        mediaStream = await navigator.mediaDevices.getUserMedia({ 
          video: true 
        });
      }
      
      setStream(mediaStream);
      setIsCameraOpen(true);
      setIsReady(false);
    } catch (err) {
      console.error("Camera access denied", err);
      alert("Please allow camera permissions in your browser settings.");
    }
  };

  // Sync stream with video element whenever it appears in the DOM
  useEffect(() => {
    if (isCameraOpen && stream && videoRef.current) {
      videoRef.current.srcObject = stream;
    }
  }, [isCameraOpen, stream]);

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    setIsCameraOpen(false);
    setIsReady(false);
  };

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current && isReady) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      // Use actual video dimensions
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const base64 = canvas.toDataURL('image/jpeg', 0.8).split(',')[1];
        onCapture(base64);
        stopCamera();
      }
    }
  };

  return (
    <div className="w-full">
      {!isCameraOpen ? (
        <button 
          onClick={startCamera}
          className="w-full flex items-center justify-center gap-2 bg-blue-50 text-blue-600 border-2 border-blue-100 py-4 rounded-2xl font-black uppercase text-[10px] tracking-widest hover:bg-blue-100 transition-all active:scale-95"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
          {label}
        </button>
      ) : (
        <div className="relative rounded-3xl overflow-hidden bg-slate-900 border-4 border-white shadow-2xl min-h-[300px] flex items-center justify-center">
          <video 
            ref={videoRef} 
            autoPlay 
            playsInline 
            muted
            onLoadedMetadata={() => setIsReady(true)}
            className="w-full h-full object-cover" 
          />
          
          {!isReady && (
            <div className="absolute inset-0 flex items-center justify-center bg-slate-900/50">
              <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
          )}

          <div className="absolute bottom-6 left-0 right-0 flex justify-center gap-4 px-6">
            <button 
              onClick={stopCamera}
              className="bg-white/20 hover:bg-white/40 backdrop-blur-md text-white p-4 rounded-2xl transition-all"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
            <button 
              onClick={capturePhoto}
              disabled={!isReady}
              className={`w-16 h-16 rounded-full flex items-center justify-center shadow-xl transition-all ${isReady ? 'bg-white text-blue-600 hover:scale-105 active:scale-90' : 'bg-slate-300 cursor-not-allowed'}`}
            >
              <div className={`w-12 h-12 rounded-full border-4 ${isReady ? 'border-blue-100' : 'border-slate-400'}`}></div>
            </button>
          </div>
        </div>
      )}
      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
};

export default CameraCapture;
