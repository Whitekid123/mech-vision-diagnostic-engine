
import React, { useRef, useState, useEffect } from 'react';
import { Camera, Settings, Zap, Upload, RefreshCw, AlertTriangle, Layers, X, Image as ImageIcon, Mic } from 'lucide-react';

interface ScanningHUDProps {
  onCapture: (base64: string, audioBase64?: string) => void;
  isProcessing: boolean;
  lastSnapshot: string | null;
}

export const ScanningHUD: React.FC<ScanningHUDProps> = ({ onCapture, isProcessing, lastSnapshot }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animationRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Voice Recording Refs
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  const [stream, setStream] = useState<MediaStream | null>(null);
  const [audioData, setAudioData] = useState<Uint8Array>(new Uint8Array(40).fill(0));
  const [permissionError, setPermissionError] = useState<string | null>(null);
  const [arMode, setArMode] = useState(false);
  const [uploadMode, setUploadMode] = useState(false);
  
  // Upload State
  const [uploadedFile, setUploadedFile] = useState<string | null>(null);
  const [isVideoUpload, setIsVideoUpload] = useState(false);

  // Voice State
  const [isRecording, setIsRecording] = useState(false);

  const initHardware = async () => {
    if (uploadMode) return;

    try {
      setPermissionError(null);
      let s: MediaStream;
      
      try {
        s = await navigator.mediaDevices.getUserMedia({ 
          video: { facingMode: 'environment' },
          audio: true 
        });
      } catch (err) {
        console.warn("Audio access failed, falling back to video only", err);
        try {
          s = await navigator.mediaDevices.getUserMedia({ 
            video: { facingMode: 'environment' },
            audio: false 
          });
        } catch (videoErr) {
            throw videoErr;
        }
      }
      
      setStream(s);
      if (videoRef.current && !uploadedFile) {
        videoRef.current.srcObject = s;
      }

      if (s.getAudioTracks().length > 0) {
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        const audioCtx = new AudioContextClass();
        const analyser = audioCtx.createAnalyser();
        const source = audioCtx.createMediaStreamSource(s);
        
        analyser.fftSize = 128;
        source.connect(analyser);
        
        audioContextRef.current = audioCtx;
        analyserRef.current = analyser;

        const bufferLength = analyser.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);

        const updateVisualizer = () => {
          if (analyserRef.current) {
            analyserRef.current.getByteFrequencyData(dataArray);
            const condensedData = new Uint8Array(40);
            const step = Math.floor(dataArray.length / 40);
            for (let i = 0; i < 40; i++) {
              condensedData[i] = dataArray[i * step] || 0;
            }
            setAudioData(new Uint8Array(condensedData));
          }
          animationRef.current = requestAnimationFrame(updateVisualizer);
        };
        updateVisualizer();

        // Init Media Recorder for Voice Mode
        const mediaRecorder = new MediaRecorder(s);
        mediaRecorderRef.current = mediaRecorder;

        mediaRecorder.ondataavailable = (event) => {
          if (event.data.size > 0) {
            audioChunksRef.current.push(event.data);
          }
        };

        mediaRecorder.onstop = async () => {
          const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/wav' });
          const reader = new FileReader();
          reader.readAsDataURL(audioBlob);
          reader.onloadend = () => {
             const audioBase64 = reader.result as string;
             // Trigger capture immediately after recording stops
             triggerCapture(audioBase64);
          };
          audioChunksRef.current = [];
        };
      }
    } catch (err: any) {
      console.error("Hardware initialization failed:", err);
      const msg = err.message || err.toString();
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError' || msg.includes('Permission denied')) {
        setPermissionError("Camera access denied. Enable permissions or use upload mode.");
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        setPermissionError("No camera found.");
      } else {
        setPermissionError("Camera initialization failed.");
      }
    }
  };

  useEffect(() => {
    initHardware();
    return () => {
      stream?.getTracks().forEach(t => t.stop());
      if (audioContextRef.current) audioContextRef.current.close();
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, []); 

  useEffect(() => {
    if (uploadedFile && videoRef.current) {
      videoRef.current.srcObject = null;
      videoRef.current.src = uploadedFile;
      videoRef.current.load();
      if (isVideoUpload) {
        videoRef.current.play().catch(e => console.log("Autoplay blocked", e));
      }
    } else if (!uploadedFile && videoRef.current && stream) {
      videoRef.current.src = "";
      videoRef.current.srcObject = stream;
    }
  }, [uploadedFile, stream, isVideoUpload]);

  const triggerCapture = (audioBase64?: string) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    if (uploadedFile && !isVideoUpload && imageRef.current) {
        const img = imageRef.current;
        const width = img.naturalWidth || 1280;
        const height = img.naturalHeight || 720;
        canvas.width = width;
        canvas.height = height;
        ctx.drawImage(img, 0, 0, width, height);
        onCapture(canvas.toDataURL('image/jpeg', 0.8), audioBase64);
    } else if (videoRef.current) {
        const video = videoRef.current;
        const width = video.videoWidth || 1280;
        const height = video.videoHeight || 720;
        canvas.width = width;
        canvas.height = height;
        ctx.drawImage(video, 0, 0, width, height);
        onCapture(canvas.toDataURL('image/jpeg', 0.8), audioBase64);
    }
  };

  const handleScan = () => {
     triggerCapture(undefined);
  };

  const startVoiceCommand = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'inactive') {
      audioChunksRef.current = [];
      mediaRecorderRef.current.start();
      setIsRecording(true);
    }
  };

  const stopVoiceCommand = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setUploadedFile(url);
      setIsVideoUpload(file.type.startsWith('video/'));
      setArMode(false);
      setUploadMode(true);
      setPermissionError(null);
    }
  };

  const clearUpload = () => {
    setUploadedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const enableUploadMode = () => {
    setPermissionError(null);
    setUploadMode(true);
    fileInputRef.current?.click();
  };

  const canScan = !isProcessing && (!!stream || !!uploadedFile);

  return (
    <div className="relative w-full h-full bg-black overflow-hidden flex flex-col rounded-xl border border-zinc-800 shadow-2xl">
      {/* Background Video/Image Layer */}
      <div className="absolute inset-0 bg-zinc-900 flex items-center justify-center">
         {!stream && !uploadedFile && (
           <div className="text-zinc-700 flex flex-col items-center">
             <Camera size={48} className="mb-2 opacity-20" />
             <p className="text-xs font-mono uppercase tracking-widest">No Signal</p>
           </div>
         )}
      </div>

      {(stream || uploadedFile) && (
        <>
          {uploadedFile && !isVideoUpload ? (
             <img ref={imageRef} src={uploadedFile} className="absolute inset-0 w-full h-full object-cover opacity-80" alt="Upload" />
          ) : (
             <video 
               ref={videoRef} 
               autoPlay 
               playsInline 
               muted={!isRecording} // Unmute if recording to prevent feedback loop issues (though typically should mute local)
               loop
               className="absolute inset-0 w-full h-full object-cover opacity-80" 
             />
          )}
        </>
      )}
      
      {arMode && !permissionError && !uploadedFile && stream && (
        <div className="absolute inset-0 z-10 pointer-events-none opacity-60 mix-blend-screen animate-pulse">
           <svg width="100%" height="100%" viewBox="0 0 400 600" preserveAspectRatio="none">
             <defs>
               <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                 <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(59, 130, 246, 0.3)" strokeWidth="0.5"/>
               </pattern>
             </defs>
             <rect width="100%" height="100%" fill="url(#grid)" />
             {/* Reticle Graphics Omitted for brevity, kept structure */}
           </svg>
        </div>
      )}
      
      <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-transparent to-black/80 pointer-events-none" />
      <div className="scanline" />

      {permissionError && !uploadedFile && (
        <div className="absolute inset-0 z-[100] bg-black/90 flex items-center justify-center p-8 backdrop-blur-md">
          <div className="max-w-xs text-center space-y-6">
            <div className="w-16 h-16 bg-red-500/10 border border-red-500/30 rounded-full flex items-center justify-center mx-auto text-red-500">
              <AlertTriangle size={32} />
            </div>
            <p className="text-sm text-zinc-400 font-medium leading-relaxed">{permissionError}</p>
            <div className="space-y-3">
                <button 
                  onClick={() => {
                    setPermissionError(null);
                    initHardware();
                  }}
                  className="w-full h-12 rounded-xl bg-zinc-900 border border-zinc-800 text-white font-mono text-xs uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-zinc-800 transition-colors"
                >
                  <RefreshCw size={14} /> Retry Camera
                </button>
                <button 
                  onClick={enableUploadMode}
                  className="w-full h-12 rounded-xl bg-blue-500/10 border border-blue-500/30 text-blue-400 font-mono text-xs uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-blue-500/20 transition-colors"
                >
                  <ImageIcon size={14} /> Upload Image
                </button>
            </div>
          </div>
        </div>
      )}

      {/* Top Header */}
      <div className="relative z-20 p-6 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <button className="w-10 h-10 rounded-full bg-zinc-900/80 border border-zinc-800 flex items-center justify-center text-zinc-300">
            <Zap size={18} fill="currentColor" />
          </button>
          <div className="bg-blue-500/10 border border-blue-500/30 rounded-full px-4 py-1.5 flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${uploadedFile ? 'bg-yellow-500' : (stream ? 'bg-blue-500' : 'bg-red-500')} animate-pulse`} />
            <span className="text-[10px] font-mono font-bold text-blue-400 uppercase tracking-widest">
              {uploadedFile ? 'OFFLINE MEDIA' : (stream ? 'SYSTEM READY' : 'NO SIGNAL')}
            </span>
          </div>
          <button className="w-10 h-10 rounded-full bg-zinc-900/80 border border-zinc-800 flex items-center justify-center text-zinc-300">
            <Settings size={18} />
          </button>
        </div>
      </div>

      {!uploadedFile && stream && (
        <div className="absolute top-24 right-6 z-30">
          <button 
            onClick={() => setArMode(!arMode)}
            className={`
              flex flex-col items-center gap-2 p-3 rounded-xl border backdrop-blur-md transition-all
              ${arMode 
                ? 'bg-cyan-500/20 border-cyan-500 text-cyan-400 shadow-[0_0_20px_rgba(6,182,212,0.4)]' 
                : 'bg-zinc-900/50 border-white/10 text-zinc-400 hover:bg-zinc-800/80'}
            `}
          >
            <Layers size={24} />
            <span className="text-[9px] font-mono font-bold uppercase tracking-widest">AR X-Ray</span>
          </button>
        </div>
      )}

      {uploadedFile && (
        <div className="absolute top-24 right-6 z-30">
          <button 
            onClick={clearUpload}
            className="flex flex-col items-center gap-2 p-3 rounded-xl border border-white/10 bg-red-500/20 text-red-400 hover:bg-red-500/30 backdrop-blur-md transition-all"
          >
            <X size={24} />
            <span className="text-[9px] font-mono font-bold uppercase tracking-widest">Clear</span>
          </button>
        </div>
      )}

      {/* Lower Metrics */}
      <div className="relative z-20 px-6 pb-6 space-y-4 mt-auto">
        {/* Audio Visualizer */}
        <div className="bg-zinc-950/80 backdrop-blur-md border border-white/5 rounded-2xl p-4">
          <div className="flex justify-between items-center mb-4">
            <span className="text-[10px] font-mono text-zinc-400 uppercase tracking-widest">
              {isRecording ? "LISTENING TO TECHNICIAN..." : "Audio Frequency Analysis"}
            </span>
            {isRecording && <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />}
          </div>
          <div className="h-16 flex items-end gap-1 px-1">
            {Array.from({ length: 40 }).map((_, i) => {
              const height = Math.max(10, (audioData[i] / 255) * 100);
              return (
                <div 
                  key={i} 
                  className={`flex-1 rounded-t-sm transition-all duration-75 ${isRecording ? 'bg-red-500/60' : 'bg-blue-500/40'}`}
                  style={{ 
                    height: `${height}%`,
                    opacity: i % 2 === 0 ? 0.8 : 0.4 
                  }} 
                />
              );
            })}
          </div>
        </div>

        {/* Control Bar */}
        <div className="flex items-center justify-between gap-6 pt-4">
          <button 
            onClick={() => fileInputRef.current?.click()}
            className="w-14 h-14 rounded-xl bg-zinc-900 border border-zinc-800 overflow-hidden flex items-center justify-center group hover:bg-zinc-800 transition-colors"
          >
            {uploadedFile ? (
               <img src={uploadedFile} className="w-full h-full object-cover" />
            ) : lastSnapshot ? (
              <img src={lastSnapshot} className="w-full h-full object-cover opacity-60 group-hover:opacity-100 transition-opacity" />
            ) : (
              <Upload size={20} className="text-zinc-500 group-hover:text-white" />
            )}
          </button>
          
          <button 
            onClick={handleScan}
            disabled={!canScan}
            className={`
                relative flex-1 h-16 rounded-full flex items-center justify-center group transition-all active:scale-95 overflow-hidden
                ${canScan ? 'bg-white' : 'bg-zinc-800 opacity-50 cursor-not-allowed'}
            `}
          >
            {isProcessing ? (
              <RefreshCw className="animate-spin text-black" size={24} />
            ) : (
              <div className="w-12 h-12 rounded-full border-4 border-zinc-200" />
            )}
          </button>

          {/* Voice Command Button */}
          {stream && !uploadedFile && (
            <button
              onMouseDown={startVoiceCommand}
              onMouseUp={stopVoiceCommand}
              onTouchStart={startVoiceCommand}
              onTouchEnd={stopVoiceCommand}
              className={`
                w-16 h-16 rounded-full flex items-center justify-center border-2 transition-all active:scale-90
                ${isRecording 
                  ? 'bg-red-500 border-red-400 text-white shadow-[0_0_20px_rgba(239,68,68,0.5)]' 
                  : 'bg-zinc-900 border-zinc-700 text-zinc-400 hover:border-zinc-500 hover:text-white'}
              `}
            >
               <Mic size={24} />
            </button>
          )}

          {(!stream && !uploadedFile) && (
            <div className="w-14 text-center">
              <div className="text-[10px] font-mono font-bold text-blue-400 uppercase tracking-widest mb-0.5">Scan</div>
              <div className="text-[9px] font-mono text-zinc-600 uppercase tracking-widest">Logs</div>
            </div>
          )}
        </div>
      </div>

      <input 
        ref={fileInputRef}
        type="file"
        accept="image/*,video/*"
        onChange={handleFileSelect}
        className="hidden"
      />
      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
};
