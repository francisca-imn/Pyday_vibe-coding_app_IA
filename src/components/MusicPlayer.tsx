import { useState, useEffect, ChangeEvent } from 'react';
import { Track } from '../types';
import { DUMMY_TRACKS, SynthAudio } from '../audio/synth';
import NeonVisualizer from './NeonVisualizer';
import { Play, Pause, SkipForward, SkipBack, Music, Volume2, Info, Headphones, Radio } from 'lucide-react';

interface MusicPlayerProps {
  activeTrack: Track;
  isPlaying: boolean;
  onTrackChange: (track: Track) => void;
  onPlayToggle: (playing: boolean) => void;
}

export default function MusicPlayer({ activeTrack, isPlaying, onTrackChange, onPlayToggle }: MusicPlayerProps) {
  const [volume, setVolume] = useState<number>(0.4);
  const [currentStep, setCurrentStep] = useState<number>(0);
  const [showMetadata, setShowMetadata] = useState<boolean>(false);

  // Sync initial volumes on mount
  useEffect(() => {
    SynthAudio.init();
    SynthAudio.setMusicVolume(volume);

    // Register dynamic step progression for progress bar & visual effect syncs
    SynthAudio.registerOnStep((step: number) => {
      setCurrentStep(step);
    });

    return () => {
      SynthAudio.registerOnStep(() => {});
    };
  }, []);

  // Track skipped handler
  const handleNextTrack = () => {
    const currentIndex = DUMMY_TRACKS.findIndex((t) => t.id === activeTrack.id);
    const nextIndex = (currentIndex + 1) % DUMMY_TRACKS.length;
    const nextTrack = DUMMY_TRACKS[nextIndex];
    onTrackChange(nextTrack);
    if (isPlaying) {
      SynthAudio.playTrack(nextTrack);
    }
  };

  const handlePrevTrack = () => {
    const currentIndex = DUMMY_TRACKS.findIndex((t) => t.id === activeTrack.id);
    const prevIndex = (currentIndex - 1 + DUMMY_TRACKS.length) % DUMMY_TRACKS.length;
    const prevTrack = DUMMY_TRACKS[prevIndex];
    onTrackChange(prevTrack);
    if (isPlaying) {
      SynthAudio.playTrack(prevTrack);
    }
  };

  const togglePlay = () => {
    const nextPlayState = !isPlaying;
    onPlayToggle(nextPlayState);
    if (nextPlayState) {
      SynthAudio.playTrack(activeTrack);
    } else {
      SynthAudio.pauseMusic();
    }
  };

  const handleVolumeChange = (e: ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setVolume(val);
    SynthAudio.setMusicVolume(val);
  };

  return (
    <div id="retro-player-deck" className="bg-transparent flex flex-col justify-between">
      
      {/* Cyberdeck Header */}
      <div className="flex justify-between items-center mb-4 border-b border-white/5 pb-3">
        <div id="deck-tag" className="flex items-center gap-2">
          <Headphones className="w-4 h-4 text-[#e0e0e0]/40" />
          <span className="font-mono text-[10px] uppercase font-bold text-white/40 tracking-[0.2em]">NEON SYNTH DECK</span>
        </div>
        <div className="flex gap-2 items-center">
          <span className="relative flex h-1.5 w-1.5">
            <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${isPlaying ? 'bg-cyan-400' : 'bg-slate-500'}`}></span>
            <span className={`relative inline-flex rounded-full h-1.5 w-1.5 ${isPlaying ? 'bg-cyan-500' : 'bg-slate-600'}`}></span>
          </span>
          <span className="font-mono text-[9px] text-white/30 uppercase font-bold tracking-wider">{isPlaying ? 'STREAM' : 'STANDBY'}</span>
        </div>
      </div>

      {/* Main Track Interactive Details */}
      <div className="flex gap-4 items-center mb-4">
        {/* Cover Vinyl art */}
        <div 
          className="w-14 h-14 rounded flex items-center justify-center relative transition-shadow duration-500 shrink-0 select-none shadow-lg overflow-hidden group"
          style={{ 
            background: `radial-gradient(circle, #000 20%, #111 60%, ${activeTrack.color}20 150%)`,
            border: `1px solid ${activeTrack.color}40`
          }}
        >
          {/* Subtle spinning vinyl disc center */}
          <div 
            className={`w-10 h-10 rounded-full border border-white/5 bg-black flex items-center justify-center relative ${
              isPlaying ? 'animate-spin' : ''
            }`}
            style={{ animationDuration: '4s' }}
          >
            <div className="w-2 h-2 rounded-full" style={{ backgroundColor: activeTrack.color }} />
          </div>
          <Music className="absolute w-3 h-3 text-white/5 group-hover:text-white/10 transition-all pointer-events-none" />
        </div>

        {/* Text descriptions */}
        <div className="flex-1 min-w-0">
          <h2 className="text-white text-xs font-semibold tracking-wide truncate">{activeTrack.title}</h2>
          <p className="text-white/40 text-[10px] font-mono truncate mt-0.5">{activeTrack.genre}</p>
          
          <div className="flex gap-2 items-center mt-2">
            <span className="px-1.5 py-0.5 rounded bg-white/[0.04] border border-white/5 text-[8px] font-mono font-semibold text-white/50">
              {activeTrack.bpm} BPM
            </span>
          </div>
        </div>
      </div>

      {/* Embedded visualizer graph */}
      <div className="mb-4">
        <NeonVisualizer color={activeTrack.color} isPlaying={isPlaying} />
      </div>

      {/* Sequence grid tracker display (Step highlights) */}
      <div className="mb-4 bg-white/[0.02] p-2.5 border border-white/5 rounded">
        <div className="flex justify-between items-center text-[8px] font-mono text-white/30 uppercase tracking-widest mb-1.5">
          <span>Tracker Output</span>
          <span style={{ color: activeTrack.color }}>Step {currentStep + 1} / 32</span>
        </div>
        <div className="flex justify-between gap-0.5">
          {Array.from({ length: 32 }).map((_, i) => {
            const isCurrent = i === currentStep;
            const isQuarter = i % 4 === 0;
            return (
              <div
                key={i}
                className="h-1 flex-1 rounded-sm transition-all"
                style={{
                  backgroundColor: isCurrent 
                    ? activeTrack.color 
                    : isQuarter 
                      ? 'rgba(255, 255, 255, 0.12)' 
                      : 'rgba(255, 255, 255, 0.03)',
                  boxShadow: isCurrent ? `0 0 6px ${activeTrack.color}` : 'none'
                }}
              />
            );
          })}
        </div>
      </div>

      {/* Master Player Controllers */}
      <div className="flex items-center justify-between gap-3 mb-4">
        {/* Playback Controls */}
        <div className="flex items-center gap-2">
          <button
            onClick={handlePrevTrack}
            className="w-8 h-8 flex items-center justify-center rounded bg-white/[0.02] border border-white/5 text-white/50 hover:text-white hover:bg-white/[0.05] active:scale-95 transition cursor-pointer"
            title="Previous Track"
          >
            <SkipBack className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={togglePlay}
            className="w-10 h-10 flex items-center justify-center rounded bg-white text-black font-extrabold hover:scale-105 active:scale-95 transition shadow-lg shrink-0 cursor-pointer"
            style={{ backgroundColor: activeTrack.color }}
            title={isPlaying ? "Pause Synth" : "Play Synth"}
          >
            {isPlaying ? <Pause className="w-4 h-4 text-black fill-black" /> : <Play className="w-4 h-4 ml-0.5 text-black fill-black" />}
          </button>

          <button
            onClick={handleNextTrack}
            className="w-8 h-8 flex items-center justify-center rounded bg-white/[0.02] border border-white/5 text-white/50 hover:text-white hover:bg-white/[0.05] active:scale-95 transition cursor-pointer"
            title="Next Track"
          >
            <SkipForward className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Volume Fader */}
        <div className="flex-1 flex items-center gap-2 bg-white/[0.02] px-2.5 py-1.5 rounded border border-white/5">
          <Volume2 className="w-3.5 h-3.5 text-white/40 shrink-0" />
          <input
            id="volume-slider"
            type="range"
            min="0"
            max="0.8"
            step="0.05"
            value={volume}
            onChange={handleVolumeChange}
            className="h-1 bg-white/[0.05] rounded-lg appearance-none cursor-pointer flex-1"
            style={{
              background: `linear-gradient(to right, ${activeTrack.color} 0%, ${activeTrack.color} ${volume * 125}%, rgba(255, 255, 255, 0.05) ${volume * 125}%, rgba(255, 255, 255, 0.05) 100%)`
            }}
          />
        </div>
      </div>

      {/* Info helper toggle */}
      <div className="flex justify-between items-center bg-white/[0.01] border border-white/5 p-2.5 rounded gap-2 text-[9px] text-white/40 font-mono">
        <p className="flex items-center gap-1.5 leading-snug-normal">
          <Info className="w-3.5 h-3.5 text-white/30 shrink-0" />
          <span>Interactive audio is synthesized on browser interactions.</span>
        </p>
      </div>
    </div>
  );
}
