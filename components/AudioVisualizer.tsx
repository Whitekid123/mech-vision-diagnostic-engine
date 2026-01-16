
import React, { useState, useRef, useEffect } from 'react';
import { Mic, Square, Volume2 } from 'lucide-react';

interface AudioVisualizerProps {
  onAudioCaptured: (base64Audio: string | null) => void;
}

export const AudioVisualizer: React.FC<AudioVisualizerProps> = ({ onAudioCaptured }) => {
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  const toggleRecording = async () => {
    if (isRecording) {
      mediaRecorderRef.current?.stop();
      setIsRecording(false);
    } else {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const mediaRecorder = new MediaRecorder(stream);
        mediaRecorderRef.current = mediaRecorder;
        audioChunksRef.current = [];

        mediaRecorder.ondataavailable = (event) => {
          if (event.data.size > 0) {
            audioChunksRef.current.push(event.data);
          }
        };

        mediaRecorder.onstop = () => {
          const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/wav' });
          const reader = new FileReader();
          reader.readAsDataURL(audioBlob);
          reader.onloadend = () => {
            const base64 = reader.result as string;
            onAudioCaptured(base64);
          };
          stream.getTracks().forEach(track => track.stop());
        };

        mediaRecorder.start();
        setIsRecording(true);
      } catch (err) {
        console.error("Audio recording failed", err);
      }
    }
  };

  return (
    <div className="flex items-center gap-4 bg-zinc-900/50 border border-zinc-800 p-3 rounded-xl px-5">
      <div className="flex items-center gap-2">
        <Volume2 size={16} className={isRecording ? 'text-red-500' : 'text-zinc-500'} />
        <span className="text-xs font-mono font-medium text-zinc-400 uppercase tracking-wider">
          {isRecording ? 'Recording Machine Noise...' : 'Machine Audio (Optional)'}
        </span>
      </div>
      
      <button
        onClick={toggleRecording}
        className={`
          ml-auto flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all
          ${isRecording 
            ? 'bg-red-500/20 text-red-500 border border-red-500/30' 
            : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'}
        `}
      >
        {isRecording ? <Square size={14} fill="currentColor" /> : <Mic size={14} />}
        {isRecording ? 'STOP' : 'CAPTURE SOUND'}
      </button>

      {isRecording && (
        <div className="flex gap-1">
          {[1, 2, 3, 4].map(i => (
            <div 
              key={i} 
              className="w-1 bg-red-500 rounded-full animate-pulse" 
              style={{ height: `${Math.random() * 16 + 4}px`, animationDelay: `${i * 0.1}s` }} 
            />
          ))}
        </div>
      )}
    </div>
  );
};
