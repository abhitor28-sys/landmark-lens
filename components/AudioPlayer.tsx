import React, { useEffect, useRef, useState } from 'react';
import { PlayIcon, PauseIcon, RewindIcon, ForwardIcon } from './Icons';

interface AudioPlayerProps {
  audioBuffer: AudioBuffer | undefined;
  autoPlay?: boolean;
}

const AudioPlayer: React.FC<AudioPlayerProps> = ({ audioBuffer, autoPlay = false }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null);
  const startTimeRef = useRef<number>(0);
  const pauseTimeRef = useRef<number>(0); // Tracks where we paused
  const animationFrameRef = useRef<number>(0);
  
  const [currentTime, setCurrentTime] = useState(0);
  const duration = audioBuffer?.duration || 0;

  useEffect(() => {
    // Initialize audio context
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }

    if (audioBuffer) {
        // Reset state when new buffer arrives
        stopAudio();
        pauseTimeRef.current = 0;
        setCurrentTime(0);

        if (autoPlay) {
            playAudio(0);
        }
    }

    return () => stopAudio();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audioBuffer]);

  const updateProgress = () => {
    if (audioContextRef.current && isPlaying) {
      const elapsed = audioContextRef.current.currentTime - startTimeRef.current;
      
      if (elapsed >= duration) {
        setIsPlaying(false);
        setCurrentTime(duration);
        pauseTimeRef.current = 0;
        cancelAnimationFrame(animationFrameRef.current);
      } else {
        setCurrentTime(elapsed);
        animationFrameRef.current = requestAnimationFrame(updateProgress);
      }
    }
  };

  const playAudio = async (offset: number) => {
    if (!audioBuffer || !audioContextRef.current) return;

    // Resume context if suspended
    if (audioContextRef.current.state === 'suspended') {
      await audioContextRef.current.resume();
    }

    // Stop existing
    if (sourceNodeRef.current) {
      try { sourceNodeRef.current.stop(); } catch (e) {}
    }

    const source = audioContextRef.current.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(audioContextRef.current.destination);
    
    // Calculate exact start time
    // offset is the position in the audio file to start playing from
    startTimeRef.current = audioContextRef.current.currentTime - offset;
    
    source.start(0, offset);
    sourceNodeRef.current = source;
    setIsPlaying(true);
    
    cancelAnimationFrame(animationFrameRef.current);
    animationFrameRef.current = requestAnimationFrame(updateProgress);
  };

  const pauseAudio = () => {
    if (sourceNodeRef.current) {
      try { sourceNodeRef.current.stop(); } catch (e) {}
      sourceNodeRef.current = null;
    }
    setIsPlaying(false);
    
    // Save current time for resuming
    if (audioContextRef.current) {
      pauseTimeRef.current = audioContextRef.current.currentTime - startTimeRef.current;
      // Clamp to duration
      if (pauseTimeRef.current > duration) pauseTimeRef.current = duration;
      setCurrentTime(pauseTimeRef.current);
    }
    
    cancelAnimationFrame(animationFrameRef.current);
  };

  const stopAudio = () => {
    if (sourceNodeRef.current) {
      try { sourceNodeRef.current.stop(); } catch (e) {}
      sourceNodeRef.current = null;
    }
    setIsPlaying(false);
    pauseTimeRef.current = 0;
    setCurrentTime(0);
    cancelAnimationFrame(animationFrameRef.current);
  };

  const togglePlayback = () => {
    if (isPlaying) {
      pauseAudio();
    } else {
      playAudio(pauseTimeRef.current);
    }
  };

  const seek = (time: number) => {
    const newTime = Math.max(0, Math.min(time, duration));
    pauseTimeRef.current = newTime;
    setCurrentTime(newTime);
    if (isPlaying) {
      playAudio(newTime);
    }
  };

  const skip = (seconds: number) => {
    const target = currentTime + seconds;
    seek(target);
  };

  const formatTime = (time: number) => {
    const m = Math.floor(time / 60);
    const s = Math.floor(time % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  if (!audioBuffer) return null;

  return (
    <div className="flex flex-col gap-3 bg-gray-800/80 backdrop-blur-md p-4 rounded-3xl border border-gray-700 shadow-lg mt-4 w-full">
      {/* Controls Row */}
      <div className="flex items-center justify-center gap-6">
         <button 
           onClick={() => skip(-10)}
           className="text-gray-400 hover:text-white transition-colors"
           aria-label="Rewind 10 seconds"
         >
           <RewindIcon className="w-6 h-6" />
         </button>

         <button 
          onClick={togglePlayback}
          className="w-12 h-12 flex items-center justify-center bg-blue-500 hover:bg-blue-600 rounded-full text-white transition-colors shadow-blue-500/20 shadow-lg"
        >
          {isPlaying ? <PauseIcon className="w-6 h-6" /> : <PlayIcon className="w-6 h-6 ml-0.5" />}
        </button>

        <button 
           onClick={() => skip(10)}
           className="text-gray-400 hover:text-white transition-colors"
           aria-label="Forward 10 seconds"
         >
           <ForwardIcon className="w-6 h-6" />
         </button>
      </div>

      {/* Scrubber Row */}
      <div className="flex items-center gap-3 text-xs font-mono text-gray-400">
        <span className="w-8 text-right">{formatTime(currentTime)}</span>
        
        <div className="relative flex-1 h-6 flex items-center group">
          {/* Background Track */}
          <div className="absolute w-full h-1 bg-gray-600 rounded-full"></div>
          {/* Active Progress */}
          <div 
            className="absolute h-1 bg-blue-400 rounded-full"
            style={{ width: `${(currentTime / duration) * 100}%` }}
          ></div>
          {/* Range Input (Invisible interactive layer) */}
          <input 
            type="range"
            min={0}
            max={duration}
            step={0.1}
            value={currentTime}
            onChange={(e) => seek(parseFloat(e.target.value))}
            className="absolute w-full h-full opacity-0 cursor-pointer z-10"
          />
          {/* Thumb (Visual) */}
          <div 
            className="absolute h-3 w-3 bg-white rounded-full shadow border border-gray-300 pointer-events-none transition-transform group-hover:scale-125"
            style={{ left: `${(currentTime / duration) * 100}%`, transform: 'translateX(-50%)' }}
          ></div>
        </div>

        <span className="w-8">{formatTime(duration)}</span>
      </div>
    </div>
  );
};

export default AudioPlayer;