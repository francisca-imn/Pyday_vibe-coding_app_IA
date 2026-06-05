import { useState, useEffect, useRef, useCallback } from 'react';
import { GameStats, Position, Direction } from '../types';
import { SynthAudio } from '../audio/synth';
import { Play, RotateCcw, Trophy, Sparkles, Sliders, Volume2, SwatchBook } from 'lucide-react';

interface SnakeGameProps {
  themeColor: string; // Hex color from selected music track
  onEatApple: () => void;
  onGameOver: (finalScore: number) => void;
  activeTrackBpm: number;
}

const GRID_SIZE = 22; // 22 x 22 Grid

export default function SnakeGame({ themeColor, onEatApple, onGameOver, activeTrackBpm }: SnakeGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // States
  const [snake, setSnake] = useState<Position[]>([
    { x: 10, y: 10 },
    { x: 10, y: 11 },
    { x: 10, y: 12 },
  ]);
  const [direction, setDirection] = useState<Direction>('UP');
  const [nextDirection, setNextDirection] = useState<Direction>('UP');
  const [apple, setApple] = useState<Position>({ x: 5, y: 5 });
  const [gameLevel, setGameLevel] = useState<'easy' | 'normal' | 'hard'>('normal');
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isGameOver, setIsGameOver] = useState<boolean>(false);
  const [stats, setStats] = useState<GameStats>({
    score: 0,
    highScore: parseInt(localStorage.getItem('snake_highscore') || '0', 10),
    applesEaten: 0,
    speed: 120, // default ms interval
  });

  // Sound FX Enable toggle
  const [sfxEnabled, setSfxEnabled] = useState<boolean>(true);

  // Particle bursts effects
  const particlesRef = useRef<{ x: number; y: number; vx: number; vy: number; color: string; alpha: number; size: number }[]>([]);

  // Calculate speed dynamic based on grid level choice and current score
  const getSpeedMs = useCallback(() => {
    let baseSpeed = 130;
    if (gameLevel === 'easy') baseSpeed = 170;
    if (gameLevel === 'hard') baseSpeed = 80;

    // Speeds up slightly according to score increments
    const speedFloor = gameLevel === 'hard' ? 45 : 60;
    return Math.max(speedFloor, baseSpeed - Math.floor(stats.score / 5) * 6);
  }, [gameLevel, stats.score]);

  // Generate random apple position not containing snake body
  const generateNewApple = useCallback((currentSnake: Position[]) => {
    let attempts = 0;
    while (attempts < 200) {
      const x = Math.floor(Math.random() * GRID_SIZE);
      const y = Math.floor(Math.random() * GRID_SIZE);
      const conflict = currentSnake.some((segment) => segment.x === x && segment.y === y);
      if (!conflict) {
        return { x, y };
      }
      attempts++;
    }
    return { x: 5, y: 5 };
  }, []);

  // Soft startup trigger
  useEffect(() => {
    setApple(generateNewApple(snake));
  }, []);

  // Trigger sound effect auxiliary helper
  const triggerAudioSfx = (type: 'eat' | 'die' | 'start') => {
    if (!sfxEnabled) return;
    if (type === 'eat') SynthAudio.playEatSfx();
    if (type === 'die') SynthAudio.playGameOverSfx();
    if (type === 'start') SynthAudio.playStartSfx();
  };

  // Create sparks upon target contact
  const createSplatter = (atX: number, atY: number, size: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const cw = canvas.width / window.devicePixelRatio;
    const tileW = cw / GRID_SIZE;
    
    const centerX = (atX + 0.5) * tileW;
    const centerY = (atY + 0.5) * tileW;

    for (let i = 0; i < 15; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 2 + Math.random() * 4;
      particlesRef.current.push({
        x: centerX,
        y: centerY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color: themeColor,
        alpha: 1.0,
        size: 2 + Math.random() * 3
      });
    }
  };

  // Keyboard navigation controller
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'KeyW'].includes(e.code) && direction !== 'DOWN') {
        e.preventDefault();
        setNextDirection('UP');
      } else if (['ArrowDown', 'KeyS'].includes(e.code) && direction !== 'UP') {
        e.preventDefault();
        setNextDirection('DOWN');
      } else if (['ArrowLeft', 'KeyA'].includes(e.code) && direction !== 'RIGHT') {
        e.preventDefault();
        setNextDirection('LEFT');
      } else if (['ArrowRight', 'KeyD'].includes(e.code) && direction !== 'LEFT') {
        e.preventDefault();
        setNextDirection('RIGHT');
      } else if (e.code === 'Space' && !isPlaying) {
        e.preventDefault();
        startGame();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [direction, isPlaying]);

  // Main game tick timing loop
  useEffect(() => {
    if (!isPlaying || isGameOver) return;

    const gameTick = () => {
      setSnake((prevSnake) => {
        const head = prevSnake[0];
        const currentDir = nextDirection;
        setDirection(currentDir);

        let newHead = { ...head };
        if (currentDir === 'UP') newHead.y -= 1;
        else if (currentDir === 'DOWN') newHead.y += 1;
        else if (currentDir === 'LEFT') newHead.x -= 1;
        else if (currentDir === 'RIGHT') newHead.x += 1;

        // Collision logic: Wall triggers crash
        if (
          newHead.x < 0 ||
          newHead.y < 0 ||
          newHead.x >= GRID_SIZE ||
          newHead.y >= GRID_SIZE
        ) {
          triggerAudioSfx('die');
          setIsPlaying(false);
          setIsGameOver(true);
          onGameOver(stats.score);
          return prevSnake;
        }

        // Collision logic: Self collision
        const selfBite = prevSnake.slice(1).some(
          (segment) => segment.x === newHead.x && segment.y === newHead.y
        );
        if (selfBite) {
          triggerAudioSfx('die');
          setIsPlaying(false);
          setIsGameOver(true);
          onGameOver(stats.score);
          return prevSnake;
        }

        // Check if matching apple position
        const ateApple = newHead.x === apple.x && newHead.y === apple.y;
        const newSnake = [newHead, ...prevSnake];

        if (ateApple) {
          triggerAudioSfx('eat');
          createSplatter(apple.x, apple.y, prevSnake.length);
          
          const freshApple = generateNewApple(newSnake);
          setApple(freshApple);
          onEatApple();

          setStats((prev) => {
            const nextScore = prev.score + 10;
            const nextHighScore = Math.max(prev.highScore, nextScore);
            if (nextHighScore > prev.highScore) {
              localStorage.setItem('snake_highscore', nextHighScore.toString());
            }
            return {
              score: nextScore,
              highScore: nextHighScore,
              applesEaten: prev.applesEaten + 1,
              speed: getSpeedMs(),
            };
          });
        } else {
          // Normal step: pop the tail
          newSnake.pop();
        }

        return newSnake;
      });
    };

    const speed = getSpeedMs();
    const interval = setInterval(gameTick, speed);
    return () => clearInterval(interval);
  }, [isPlaying, isGameOver, apple, nextDirection, getSpeedMs, generateNewApple]);

  // Canvas redraw and visual particle stream loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const scaleCanvas = () => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.floor(rect.width * window.devicePixelRatio);
      canvas.height = Math.floor(rect.height * window.devicePixelRatio);
      ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    };

    scaleCanvas();

    let animationId: number;

    const draw = () => {
      const cw = canvas.width / window.devicePixelRatio;
      const tileW = cw / GRID_SIZE;

      // Dark futuristic void background
      ctx.fillStyle = '#040815';
      ctx.fillRect(0, 0, cw, cw);

      // Render glowing cyberspace matrix grid lines
      ctx.lineWidth = 0.5;
      ctx.strokeStyle = 'rgba(71, 85, 105, 0.15)';
      for (let i = 0; i <= GRID_SIZE; i++) {
        ctx.beginPath();
        ctx.moveTo(i * tileW, 0);
        ctx.lineTo(i * tileW, cw);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(0, i * tileW);
        ctx.lineTo(cw, i * tileW);
        ctx.stroke();
      }

      // Draw Apple (Glowing neon sphere with pulsing dynamic ring)
      if (!isGameOver) {
        ctx.save();
        ctx.shadowBlur = 14;
        ctx.shadowColor = '#10b981'; // Emerald Green
        ctx.fillStyle = '#10b981';
        
        const pulseRatio = 1 + Math.sin(Date.now() * 0.01) * 0.15;
        const appleX = (apple.x + 0.5) * tileW;
        const appleY = (apple.y + 0.5) * tileW;
        const appleRadius = (tileW / 2.5) * pulseRatio;

        ctx.beginPath();
        ctx.arc(appleX, appleY, appleRadius, 0, Math.PI * 2);
        ctx.fill();

        // High contrast core
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(appleX - appleRadius * 0.2, appleY - appleRadius * 0.2, appleRadius * 0.3, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();

        // Pulsing radar line ring surrounding apple
        ctx.strokeStyle = 'rgba(16, 185, 129, 0.4)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(appleX, appleY, tileW * 1.0 * (1.2 - (Date.now() % 800) / 800), 0, Math.PI * 2);
        ctx.stroke();
      }

      // Draw Snake Segment
      snake.forEach((segment, idx) => {
        const isHead = idx === 0;
        const x = segment.x * tileW;
        const y = segment.y * tileW;

        ctx.save();
        ctx.shadowBlur = isHead ? 15 : 6;
        ctx.shadowColor = themeColor;
        
        if (isHead) {
          ctx.fillStyle = '#ffffff'; // Pristine white head with custom glow
        } else {
          // Render body with cool gradient shade trailing off
          const opacity = Math.max(0.3, 1 - idx / (snake.length + 3));
          ctx.fillStyle = themeColor;
          ctx.globalAlpha = opacity;
        }

        // Draw segmented rounded blocks
        ctx.beginPath();
        const padding = 1.5;
        const size = tileW - padding * 2;
        
        if (ctx.roundRect) {
          ctx.roundRect(x + padding, y + padding, size, size, isHead ? 5 : 3);
        } else {
          ctx.rect(x + padding, y + padding, size, size);
        }
        ctx.fill();

        // Eye vectors for snake direction
        if (isHead) {
          ctx.fillStyle = '#040815';
          ctx.globalAlpha = 1;
          const eyeSize = tileW * 0.15;
          const offsetLeft = tileW * 0.3;
          const offsetRight = tileW * 0.7;
          const offsetDepth = tileW * 0.28;

          ctx.beginPath();
          if (direction === 'UP' || direction === 'DOWN') {
            ctx.arc(x + offsetLeft, y + offsetDepth, eyeSize, 0, Math.PI * 2);
            ctx.arc(x + offsetRight, y + offsetDepth, eyeSize, 0, Math.PI * 2);
          } else {
            ctx.arc(x + offsetDepth, y + offsetLeft, eyeSize, 0, Math.PI * 2);
            ctx.arc(x + offsetDepth, y + offsetRight, eyeSize, 0, Math.PI * 2);
          }
          ctx.fill();
        }

        ctx.restore();
      });

      // Update and draw floating action particles
      particlesRef.current.forEach((p, idx) => {
        p.x += p.vx;
        p.y += p.vy;
        p.alpha -= 0.04;
        p.vx *= 0.96;
        p.vy *= 0.96;

        ctx.save();
        ctx.fillStyle = p.color;
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // Clear burnt out particles
      particlesRef.current = particlesRef.current.filter((p) => p.alpha > 0);

      animationId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      cancelAnimationFrame(animationId);
    };
  }, [snake, apple, themeColor, isGameOver, direction]);

  const startGame = () => {
    triggerAudioSfx('start');
    
    // Default initial head & tail
    setSnake([
      { x: 10, y: 10 },
      { x: 10, y: 11 },
      { x: 10, y: 12 },
    ]);
    setDirection('UP');
    setNextDirection('UP');
    setIsGameOver(false);
    setIsPlaying(true);
    setStats((prev) => ({
      ...prev,
      score: 0,
      applesEaten: 0,
    }));
  };

  const handleTouchDir = (dir: Direction) => {
    if (!isPlaying) return;
    if (dir === 'UP' && direction !== 'DOWN') setNextDirection('UP');
    if (dir === 'DOWN' && direction !== 'UP') setNextDirection('DOWN');
    if (dir === 'LEFT' && direction !== 'RIGHT') setNextDirection('LEFT');
    if (dir === 'RIGHT' && direction !== 'LEFT') setNextDirection('RIGHT');
  };

  return (
    <div id="game-frame" className="flex flex-col items-center bg-black/40 border border-white/5 rounded-xl p-5 shadow-2.5xl backdrop-blur-md relative overflow-hidden">
      {/* Visual cyber glow corners */}
      <div 
        className="absolute -top-12 -left-12 w-24 h-24 rounded-full blur-3xl opacity-20 transition-colors duration-500 pointer-events-none" 
        style={{ backgroundColor: themeColor }}
      />
      <div 
        className="absolute -bottom-12 -right-12 w-24 h-24 rounded-full blur-3xl opacity-20 transition-colors duration-500 pointer-events-none" 
        style={{ backgroundColor: themeColor }}
      />

      {/* Stats row */}
      <div id="stats-header" className="grid grid-cols-3 gap-2 w-full mb-4 z-10">
        <div className="bg-white/[0.02] p-2.5 rounded-lg border border-white/5 flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
          <div>
            <span className="block text-[8px] font-mono tracking-widest text-[#e0e0e0]/40 uppercase">Score</span>
            <span className="text-sm font-bold font-mono text-emerald-400">{stats.score}</span>
          </div>
        </div>

        <div className="bg-white/[0.02] p-2.5 rounded-lg border border-white/5 flex items-center gap-2">
          <Trophy className="w-4.5 h-4.5 text-amber-400 shrink-0" />
          <div>
            <span className="block text-[8px] font-mono tracking-widest text-[#e0e0e0]/40 uppercase">Best</span>
            <span className="text-sm font-bold font-mono text-amber-400">{stats.highScore}</span>
          </div>
        </div>

        <div className="bg-white/[0.02] p-2.5 rounded-lg border border-white/5 flex items-center gap-2">
          <Volume2 className="w-4 h-4 text-white/40 shrink-0" />
          <div className="w-full">
            <span className="block text-[8px] font-mono tracking-widest text-[#e0e0e0]/40 uppercase">SFX</span>
            <button
              onClick={() => setSfxEnabled(!sfxEnabled)}
              className={`w-full text-left font-mono text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer ${
                sfxEnabled ? 'text-cyan-400 hover:text-cyan-300' : 'text-white/30 hover:text-white/40'
              }`}
            >
              {sfxEnabled ? 'ON' : 'MUTED'}
            </button>
          </div>
        </div>
      </div>

      {/* Main Arcade Canvas wrapper */}
      <div className="relative w-full aspect-square bg-black rounded-lg overflow-hidden border border-white/5 focus:outline-none">
        
        {/* Core Canvas */}
        <canvas id="snake-screen-canvas" ref={canvasRef} className="w-full h-full block" />

        {/* Screen grid scanline decoration filter for nostalgic arcade glow */}
        <div className="absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] bg-[size:100%_4px,3px_100%] pointer-events-none opacity-45" />

        {/* Start Overlay */}
        {!isPlaying && !isGameOver && (
          <div id="start-overlay" className="absolute inset-0 bg-black/85 p-6 flex flex-col items-center justify-center text-center z-25 backdrop-blur-xs">
            <div 
              className="w-12 h-12 rounded-full flex items-center justify-center mb-4 cursor-pointer scale-100 hover:scale-105 transition-transform"
              style={{ backgroundColor: `${themeColor}22`, border: `2px solid ${themeColor}` }}
              onClick={startGame}
            >
              <Play className="w-5 h-5 text-white ml-0.5" style={{ color: themeColor }} />
            </div>
            <h3 className="text-white text-base font-bold tracking-wider mb-2 uppercase">Ready, Racer?</h3>
            <p className="text-white/40 text-xs px-4 mb-3 max-w-sm">
              Press spacebar or click LAUNCH to lock into the arpeggio grid. Use A-S-D-W or arrows.
            </p>
            <button 
              id="start-overlay-btn"
              onClick={startGame}
              className="py-2 px-5 rounded font-mono text-[11px] font-bold tracking-wider text-black bg-white transition hover:bg-slate-100 active:scale-95 shadow-lg uppercase"
              style={{ backgroundColor: themeColor, color: '#000000' }}
            >
              LAUNCH SEQUENCE
            </button>
          </div>
        )}

        {/* Game Over Screen */}
        {isGameOver && (
          <div id="game-over-overlay" className="absolute inset-0 bg-black/90 p-6 flex flex-col items-center justify-center text-center z-25 backdrop-blur-xs animate-fade-in animate-once">
            <div className="w-10 h-10 rounded-full border border-rose-500/30 bg-rose-950/20 flex items-center justify-center mb-3">
              <RotateCcw className="w-4 h-4 text-rose-500" />
            </div>
            <h3 className="text-rose-500 text-lg font-black tracking-widest mb-1 uppercase">GRID OVERFLOW</h3>
            <p className="text-white/40 text-xs mb-4">You crashed into the interface firewall.</p>
            
            <div className="bg-white/[0.02] border border-white/5 px-4 py-2 rounded mb-6 flex gap-6 font-mono text-xs">
              <div>
                <span className="block text-[8px] text-white/30 uppercase tracking-widest">ScoreReached</span>
                <span className="block font-bold text-emerald-400 text-xs mt-0.5">{stats.score}</span>
              </div>
              <div className="border-r border-white/5" />
              <div>
                <span className="block text-[8px] text-white/30 uppercase tracking-widest">SpeedLevel</span>
                <span className="block font-bold text-white/70 text-xs mt-0.5 uppercase">{gameLevel}</span>
              </div>
            </div>

            <button 
              id="retry-overlay-btn"
              onClick={startGame}
              className="py-2.5 px-5 rounded font-mono text-[11px] font-bold tracking-wider text-black transition hover:brightness-110 active:scale-95 shadow-lg uppercase"
              style={{ backgroundColor: themeColor, color: '#000000' }}
            >
              RUN DIAGNOSTIC AGAIN
            </button>
          </div>
        )}
      </div>

      {/* Cyberspace speed dials */}
      <div id="difficulty-panel" className="w-full mt-4 bg-white/[0.02] p-2 rounded border border-white/5 flex items-center justify-between gap-4 z-10">
        <div className="flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-wider text-white/40">
          <Sliders className="w-3.5 h-3.5 text-indigo-400" />
          <span>Velocity</span>
        </div>
        <div className="flex gap-1.5">
          {(['easy', 'normal', 'hard'] as const).map((lvl) => (
            <button
              key={lvl}
              onClick={() => lvl !== gameLevel && setGameLevel(lvl)}
              disabled={isPlaying}
              className={`px-2.5 py-1 rounded text-[9px] font-mono tracking-widest uppercase transition-all ${
                gameLevel === lvl 
                  ? 'bg-white/10 text-white font-bold border border-white/5 shadow-inner' 
                  : 'text-white/40 hover:text-white/60 hover:bg-white/[0.02] disabled:opacity-50 cursor-pointer'
              }`}
            >
              {lvl}
            </button>
          ))}
        </div>
      </div>

      {/* Visual glowing touch-pad controller */}
      <div id="touch-controls" className="grid grid-cols-3 gap-1.5 w-48 mx-auto mt-5 z-10 max-md:flex max-md:w-full max-md:justify-center">
        <div />
        <button
          onClick={() => handleTouchDir('UP')}
          disabled={!isPlaying}
          className="h-9 border border-white/5 bg-white/[0.02] hover:bg-white/[0.05] rounded flex items-center justify-center font-bold text-white/60 active:scale-90 transition-all cursor-pointer font-mono text-xs disabled:opacity-40"
        >
          ▲
        </button>
        <div />
        <button
          onClick={() => handleTouchDir('LEFT')}
          disabled={!isPlaying}
          className="h-9 border border-white/5 bg-white/[0.02] hover:bg-white/[0.05] rounded flex items-center justify-center font-bold text-white/60 active:scale-90 transition-all cursor-pointer font-mono text-xs disabled:opacity-40"
        >
          ◀
        </button>
        <button
          onClick={() => handleTouchDir('DOWN')}
          disabled={!isPlaying}
          className="h-9 border border-white/5 bg-white/[0.02] hover:bg-white/[0.05] rounded flex items-center justify-center font-bold text-white/60 active:scale-90 transition-all cursor-pointer font-mono text-xs disabled:opacity-40"
        >
          ▼
        </button>
        <button
          onClick={() => handleTouchDir('RIGHT')}
          disabled={!isPlaying}
          className="h-9 border border-white/5 bg-white/[0.02] hover:bg-white/[0.05] rounded flex items-center justify-center font-bold text-white/60 active:scale-90 transition-all cursor-pointer font-mono text-xs disabled:opacity-40"
        >
          ▶
        </button>
      </div>

    </div>
  );
}
