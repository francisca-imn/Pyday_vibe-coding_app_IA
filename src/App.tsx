import { useState, useEffect } from 'react';
import { Track, GameHighScore } from './types';
import { DUMMY_TRACKS, SynthAudio } from './audio/synth';
import SnakeGame from './components/SnakeGame';
import MusicPlayer from './components/MusicPlayer';
import { Gamepad2, Volume2, Sparkles, Award, Zap, RefreshCw, Layers, Terminal } from 'lucide-react';

export default function App() {
  const [activeTrack, setActiveTrack] = useState<Track>(DUMMY_TRACKS[0]);
  const [isMusicPlaying, setIsMusicPlaying] = useState<boolean>(false);
  const [totalApples, setTotalApples] = useState<number>(() => {
    return parseInt(localStorage.getItem('synth_total_apples') || '0', 10);
  });
  
  // Local leaderboard state
  const [leaderboard, setLeaderboard] = useState<GameHighScore[]>(() => {
    const saved = localStorage.getItem('synth_snake_leaderboard');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) { return []; }
    }
    // Highscore fallback list
    return [
      { name: 'ARC', score: 250, date: '2026-06-01' },
      { name: 'SYN', score: 180, date: '2026-06-03' },
      { name: 'NEO', score: 120, date: '2026-06-04' },
    ];
  });

  const [playerName, setPlayerName] = useState<string>('PLR');
  const [lastGameScore, setLastGameScore] = useState<number | null>(null);
  const [showNameModal, setShowNameModal] = useState<boolean>(false);

  // Initialize synth systems on body clicking to bypass autoplay limits
  useEffect(() => {
    const handleFirstClick = () => {
      SynthAudio.init();
      window.removeEventListener('click', handleFirstClick);
    };
    window.addEventListener('click', handleFirstClick);
    return () => window.removeEventListener('click', handleFirstClick);
  }, []);

  const handleGameEatApple = () => {
    setTotalApples((prev) => {
      const next = prev + 1;
      localStorage.setItem('synth_total_apples', next.toString());
      return next;
    });
  };

  const handleGameOver = (finalScore: number) => {
    setLastGameScore(finalScore);
    
    // Check if score qualifies for leaderboard
    const lowestLeaderboardScore = leaderboard.length < 5 ? 0 : leaderboard[leaderboard.length - 1].score;
    if (finalScore > lowestLeaderboardScore || leaderboard.length < 5) {
      setShowNameModal(true);
    }
  };

  const submitLeaderboardName = () => {
    if (lastGameScore === null) return;
    
    const newEntry: GameHighScore = {
      name: playerName.toUpperCase().slice(0, 3) || 'WAV',
      score: lastGameScore,
      date: new Date().toISOString().split('T')[0],
    };

    const nextLeaderboard = [...leaderboard, newEntry]
      .sort((a, b) => b.score - a.score)
      .slice(0, 5); // Keep top 5 scores

    setLeaderboard(nextLeaderboard);
    localStorage.setItem('synth_snake_leaderboard', JSON.stringify(nextLeaderboard));
    setShowNameModal(false);
    setLastGameScore(null);
  };

  const resetAllStats = () => {
    if (confirm('Are you sure you want to clear your local leaderboards and total apples?')) {
      localStorage.removeItem('synth_snake_leaderboard');
      localStorage.removeItem('synth_total_apples');
      localStorage.removeItem('snake_highscore');
      setTotalApples(0);
      setLeaderboard([
        { name: 'ARC', score: 250, date: '2026-06-01' },
        { name: 'SYN', score: 180, date: '2026-06-03' },
        { name: 'NEO', score: 120, date: '2026-06-04' },
      ]);
    }
  };

  return (
    <div id="cyber-arcade" className="min-h-screen bg-[#050505] text-[#e0e0e0] flex flex-col justify-between font-sans relative select-none">
      
      {/* Immersive digital space canvas line lines */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.01)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.01)_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none" />
      
      {/* Background neon dynamic glow balls */}
      <div 
        className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[550px] h-[550px] rounded-full blur-[140px] opacity-[0.04] transition-all duration-700 pointer-events-none"
        style={{ backgroundColor: activeTrack.color }}
      />

      {/* Header Navigation */}
      <header id="arcade-header" className="h-16 flex items-center justify-between px-8 border-b border-white/5 bg-black/40 z-30 shrink-0 sticky top-0 backdrop-blur-md">
        <div className="flex items-center gap-4">
          <div 
            className="w-8 h-8 rounded flex items-center justify-center transition-all duration-500 shadow-[0_0_15px_rgba(6,182,212,0.4)]"
            style={{ backgroundColor: activeTrack.color, boxShadow: `0 0 15px ${activeTrack.color}60` }}
          >
            <div className="w-4 h-4 border-2 border-black rounded-sm"></div>
          </div>
          <span className="text-base font-bold tracking-widest uppercase transition-all duration-500" style={{ color: activeTrack.color }}>
            NEON SYNTH SNAKE
          </span>
        </div>

        <div className="flex items-center gap-12">
          <div className="flex flex-col items-end">
            <span className="text-[10px] uppercase tracking-[0.2em] text-white/40">Current Score</span>
            <span className="text-2xl font-mono font-bold text-green-400">
              {totalApples * 10}
            </span>
          </div>
          <div className="flex flex-col items-end">
            <span className="text-[10px] uppercase tracking-[0.2em] text-white/40">High Score</span>
            <span className="text-2xl font-mono font-bold text-white/80">
              {leaderboard[0] ? leaderboard[0].score : 250}
            </span>
          </div>
        </div>
      </header>

      {/* Main split-screen 3-column Layout */}
      <main className="flex-1 flex flex-col lg:flex-row overflow-hidden relative z-20">
        
        {/* Sidebar Left: Playlist & Local Leaderboard */}
        <aside className="w-72 border-r border-white/5 bg-black/20 flex flex-col p-6 max-lg:w-full max-lg:border-b max-lg:border-r-0 max-lg:p-4 z-10 shrink-0 overflow-y-auto">
          <h2 className="text-[11px] uppercase tracking-[0.3em] text-white/30 mb-4 font-semibold">Neural Library</h2>
          
          <div className="space-y-3.5 mb-6">
            {DUMMY_TRACKS.map((track) => {
              const isActive = track.id === activeTrack.id;
              return (
                <div
                  key={track.id}
                  onClick={() => {
                    setActiveTrack(track);
                    if (isMusicPlaying) {
                      SynthAudio.playTrack(track);
                    }
                  }}
                  className={`p-3 rounded transition-all cursor-pointer flex flex-col gap-1 border-l-2 hover:bg-white/5 ${
                    isActive 
                      ? 'bg-white/5 shadow-[0_0_15px_rgba(255,255,255,0.02)]' 
                      : 'border-transparent'
                  }`}
                  style={{ borderLeftColor: isActive ? track.color : 'transparent' }}
                >
                  <span className={`text-xs font-semibold transition-all ${isActive ? 'text-white' : 'text-white/60'}`} style={{ color: isActive ? track.color : '' }}>
                    {track.title}
                  </span>
                  <span className="text-[10px] text-white/40 italic font-mono">{track.genre} / {track.bpm} BPM</span>
                </div>
              );
            })}
          </div>

          <h2 className="text-[11px] uppercase tracking-[0.3em] text-white/30 truncate mb-4 font-semibold">Local High Scores</h2>
          <div className="space-y-1.5 font-mono text-[11px] mb-6">
            {leaderboard.map((entry, idx) => (
              <div key={idx} className="flex justify-between items-center p-2.5 rounded bg-white/[0.02] border border-white/5">
                <span className="text-white/50 font-bold">0{idx + 1} {entry.name}</span>
                <span className="text-white/80 font-bold">{entry.score} pts</span>
              </div>
            ))}
          </div>

          <div className="mt-auto p-4 border border-white/5 rounded-lg bg-black/40">
            <div className="text-[10px] uppercase tracking-widest text-[#e0e0e0]/40 mb-2 text-center italic">System Status</div>
            <div className="flex justify-between items-center text-[11px] font-mono">
              <span className="text-emerald-400">● ACTIVE LINK</span>
              <span className="text-white/40">LATENCY: 4ms</span>
            </div>
            
            <button 
              onClick={resetAllStats} 
              className="w-full mt-3.5 text-[9px] font-mono uppercase tracking-widest text-center text-white/20 hover:text-rose-400 transition"
            >
              [ Flush High Score Cache ]
            </button>
          </div>
        </aside>

        {/* Center: Arcades Snake Screen Area */}
        <section className="flex-1 relative flex flex-col items-center justify-center p-8 bg-gradient-to-b from-black to-[#050505] overflow-y-auto max-md:p-4 shrink-0">
          <div className="relative p-1 bg-white/5 rounded shadow-2xl max-w-full">
            <SnakeGame 
              themeColor={activeTrack.color} 
              onEatApple={handleGameEatApple}
              onGameOver={handleGameOver}
              activeTrackBpm={activeTrack.bpm}
            />
          </div>
          <div className="mt-6 text-white/35 font-mono text-[11px] uppercase tracking-widest text-center">
            Use [W, A, S, D] or arrows on the neural deck
          </div>
        </section>

        {/* Sidebar Right: Visualizations & Progress integrity stats */}
        <aside className="w-72 border-l border-white/5 bg-black/20 flex flex-col p-6 max-lg:w-full max-lg:border-t max-lg:border-l-0 max-lg:p-4 z-10 shrink-0 overflow-y-auto">
          <h2 className="text-[11px] uppercase tracking-[0.3em] text-white/30 mb-4 font-semibold text-left">Synthesis Waveform</h2>
          
          <div className="flex-1 flex flex-col justify-start gap-4 mb-6">
            <MusicPlayer 
              activeTrack={activeTrack}
              isPlaying={isMusicPlaying}
              onTrackChange={setActiveTrack}
              onPlayToggle={setIsMusicPlaying}
            />
          </div>

          <div className="space-y-6 pt-4 border-t border-white/5">
            <div>
              <div className="flex justify-between text-[10px] text-white/40 mb-2 uppercase tracking-widest">
                <span>Signal Sync Rate</span>
                <span>{Math.min(100, 60 + totalApples * 4)}%</span>
              </div>
              <div className="h-1 w-full bg-white/5 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-cyan-500 transition-all duration-500 shadow-[0_0_10px_#06b2d2]"
                  style={{ 
                    width: `${Math.min(100, 60 + totalApples * 4)}%`, 
                    backgroundColor: activeTrack.color,
                    boxShadow: `0 0 10px ${activeTrack.color}`
                  }}
                />
              </div>
            </div>
            
            <div className="text-[11px] leading-relaxed text-white/45 italic font-mono p-3 border border-white/5 rounded bg-black/30">
              "The rhythm dictates the path. Avoid the perimeter wall to maintain signal integrity."
            </div>
          </div>
        </aside>

      </main>

      {/* New Leaderboard Score Name Input Modal */}
      {showNameModal && (
        <div id="name-modal" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md">
          <div className="bg-[#050505] border border-white/10 rounded-2xl p-6 max-w-sm w-full shadow-2xl relative text-center">
            <div className="w-12 h-12 rounded-full bg-amber-500/10 border border-amber-500/20 flex items-center justify-center mx-auto mb-4">
              <Award className="w-6 h-6 text-amber-400" />
            </div>
            
            <h3 className="text-white text-lg font-bold uppercase tracking-wider mb-1">SIGNAL RECOVERED</h3>
            <p className="text-white/50 text-xs mb-4">You established a score of <span className="text-amber-400 font-bold">{lastGameScore} points</span>! Track your neural initials:</p>

            <div className="mb-6">
              <input
                id="player-initials-input"
                type="text"
                maxLength={3}
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value.toUpperCase())}
                placeholder="PLR"
                className="w-24 bg-black border-2 text-center text-xl font-bold py-2 rounded-lg uppercase text-white font-mono"
                style={{ borderColor: activeTrack.color }}
              />
              <span className="block text-[9px] font-mono text-white/40 mt-2 tracking-widest uppercase">3 Characters Max</span>
            </div>

            <button
              id="submit-score-btn"
              onClick={submitLeaderboardName}
              className="w-full py-2.5 rounded font-mono text-xs font-bold text-black uppercase tracking-wider transition hover:brightness-110 active:scale-95"
              style={{ backgroundColor: activeTrack.color }}
            >
              COMMIT RECORDS
            </button>
          </div>
        </div>
      )}

      {/* Footer copyright */}
      <footer id="arcade-footer" className="h-10 border-t border-white/5 bg-black/60 flex items-center justify-between px-8 text-white/30 text-[9px] font-mono uppercase tracking-widest">
        <span>© 2026 NEON SYNTH SNAKE INC.</span>
        <span>LATENCY STATE: BALANCED</span>
      </footer>

    </div>
  );
}
