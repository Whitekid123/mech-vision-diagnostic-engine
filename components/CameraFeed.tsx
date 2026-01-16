
import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Camera, RefreshCw, Upload, Play, Image as ImageIcon, Video as VideoIcon, X } from 'lucide-react';

interface CameraFeedProps {
  onCapture: (base64Image: string) => void;
  isProcessing: boolean;
}

type InputMode = 'live' | 'upload';

export const CameraFeed: React.FC<CameraFeedProps> = ({ onCapture, isProcessing }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const uploadVideoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [mode, setMode] = useState<InputMode>('live');
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [uploadedUrl, setUploadedUrl] = useState<string | null>(null);
  const [isImage, setIsImage] = useState(false);

  const startCamera = useCallback(async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false
      });
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
      setError(null);
    } catch (err) {
      setError("Camera access denied. Please enable camera permissions or use Upload mode.");
    }
  }, []);

  useEffect(() => {
    if (mode === 'live') {
      startCamera();
    } else {
      stream?.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    return () => {
      stream?.getTracks().forEach(track => track.stop());
    };
  }, [mode]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setUploadedFile(file);
      setIsImage(file.type.startsWith('image/'));
      setUploadedUrl(URL.createObjectURL(file));
      setMode('upload');
    }
  };

  const clearUpload = () => {
    setUploadedFile(null);
    if (uploadedUrl) URL.revokeObjectURL(uploadedUrl);
    setUploadedUrl(null);
  };

  const captureFrame = () => {
    const source = mode === 'live' ? videoRef.current : (isImage ? null : uploadVideoRef.current);
    const canvas = canvasRef.current;
    
    if (canvas) {
      const context = canvas.getContext('2d');
      if (context) {
        // If it's a static image in upload mode
        if (mode === 'upload' && isImage && uploadedUrl) {
          const img = new Image();
          img.onload = () => {
            canvas.width = img.width;
            canvas.height = img.height;
            context.drawImage(img, 0, 0);
            onCapture(canvas.toDataURL('image/jpeg', 0.8));
          };
          img.src = uploadedUrl;
          return;
        }

        // If it's a video source (live or uploaded)
        if (source && source.readyState >= 2) {
          canvas.width = source.videoWidth;
          canvas.height = source.videoHeight;
          context.drawImage(source, 0, 0);
          onCapture(canvas.toDataURL('image/jpeg', 0.8));
        }
      }
    }
  };

  return (
    <div className="relative group rounded-xl overflow-hidden bg-zinc-900 border border-zinc-800 shadow-2xl flex flex-col">
      {/* Mode Toggle Header */}
      <div className="flex bg-zinc-950 border-b border-zinc-800 p-1">
        <button 
          onClick={() => setMode('live')}
          className={`flex-1 flex items-center justify-center gap-2 py-2 text-[10px] font-mono uppercase tracking-widest transition-all ${mode === 'live' ? 'bg-zinc-800 text-yellow-500 shadow-inner' : 'text-zinc-600 hover:text-zinc-400'}`}
        >
          <Camera size={12} /> Live Terminal
        </button>
        <button 
          onClick={() => setMode('upload')}
          className={`flex-1 flex items-center justify-center gap-2 py-2 text-[10px] font-mono uppercase tracking-widest transition-all ${mode === 'upload' ? 'bg-zinc-800 text-yellow-500 shadow-inner' : 'text-zinc-600 hover:text-zinc-400'}`}
        >
          <Upload size={12} /> External Media
        </button>
      </div>

      <div className="relative aspect-video bg-black flex items-center justify-center">
        {mode === 'live' ? (
          error ? (
            <div className="flex flex-col items-center justify-center text-zinc-500 p-8 text-center">
              <Camera size={48} className="mb-4 opacity-20" />
              <p className="text-sm max-w-xs">{error}</p>
              <button onClick={startCamera} className="mt-4 flex items-center gap-2 px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded-lg transition-colors">
                <RefreshCw size={16} /> Retry Camera
              </button>
            </div>
          ) : (
            <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
          )
        ) : (
          <div className="w-full h-full relative">
            {!uploadedUrl ? (
              <div 
                onClick={() => fileInputRef.current?.click()}
                className="w-full h-full border-2 border-dashed border-zinc-800 flex flex-col items-center justify-center cursor-pointer hover:bg-zinc-900/50 transition-colors group/upload"
              >
                <div className="p-4 rounded-full bg-zinc-900 border border-zinc-800 mb-4 group-hover/upload:scale-110 transition-transform">
                  <Upload size={32} className="text-zinc-500" />
                </div>
                <p className="text-xs font-mono text-zinc-400 uppercase tracking-widest">Select Image or Video</p>
                <p className="text-[10px] text-zinc-600 mt-2">MP4, MOV, JPG, PNG supported</p>
              </div>
            ) : (
              <div className="w-full h-full bg-zinc-950 flex items-center justify-center">
                {isImage ? (
                  <img src={uploadedUrl} className="max-w-full max-h-full object-contain" alt="Preview" />
                ) : (
                  <video ref={uploadVideoRef} src={uploadedUrl} controls className="max-w-full max-h-full object-contain" />
                )}
                <button 
                  onClick={clearUpload}
                  className="absolute top-4 right-4 p-2 bg-black/50 hover:bg-black/80 text-white rounded-full transition-colors z-10"
                >
                  <X size={16} />
                </button>
              </div>
            )}
          </div>
        )}

        {/* Overlay Labels */}
        <div className="absolute top-4 left-4 flex flex-col gap-2 pointer-events-none">
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${mode === 'live' ? 'bg-red-500 animate-pulse shadow-[0_0_8px_rgba(239,68,68,0.8)]' : 'bg-blue-500'}`} />
            <span className="text-[10px] font-mono text-zinc-400 uppercase tracking-widest bg-black/40 px-2 py-0.5 rounded backdrop-blur-sm">
              {mode === 'live' ? 'Signal: Active' : 'Source: File'}
            </span>
          </div>
          {mode === 'upload' && uploadedFile && (
            <div className="text-[9px] font-mono text-zinc-500 uppercase tracking-tight bg-black/40 px-2 py-0.5 rounded backdrop-blur-sm truncate max-w-[200px]">
              {uploadedFile.name} ({(uploadedFile.size / 1024 / 1024).toFixed(1)}MB)
            </div>
          )}
        </div>

        {/* Capture Trigger */}
        <div className="absolute bottom-4 left-0 right-0 flex justify-center px-4">
          <button
            onClick={captureFrame}
            disabled={isProcessing || (mode === 'upload' && !uploadedUrl)}
            className={`
              flex items-center gap-2 px-8 py-3 rounded-full font-bold uppercase tracking-wider transition-all shadow-lg
              ${(isProcessing || (mode === 'upload' && !uploadedUrl)) 
                ? 'bg-zinc-700 text-zinc-500 cursor-not-allowed opacity-50' 
                : 'bg-yellow-500 hover:bg-yellow-400 text-black active:scale-95'}
            `}
          >
            {isProcessing ? (
              <>
                <RefreshCw className="animate-spin" size={20} />
                Analyzing...
              </>
            ) : (
              <>
                {mode === 'live' ? <Camera size={20} /> : (isImage ? <ImageIcon size={20} /> : <VideoIcon size={20} />)}
                {mode === 'live' ? 'Capture & Scan' : 'Analyze Current Frame'}
              </>
            )}
          </button>
        </div>
      </div>

      <input 
        ref={fileInputRef}
        type="file" 
        accept="image/*,video/*" 
        onChange={handleFileChange} 
        className="hidden" 
      />
      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
};
