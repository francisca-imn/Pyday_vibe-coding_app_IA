import { useEffect, useRef } from 'react';
import { SynthAudio } from '../audio/synth';

interface NeonVisualizerProps {
  color: string;
  isPlaying: boolean;
}

export default function NeonVisualizer({ color, isPlaying }: NeonVisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationRef = useRef<number | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Resize handler to match container
    const resizeCanvas = () => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.floor(rect.width * window.devicePixelRatio);
      canvas.height = Math.floor(rect.height * window.devicePixelRatio);
      ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // Simulated spectrum fallback for silent/paused/non-web-audio periods
    const simFreqDataArray = Array.from({ length: 32 }, () => Math.random() * 40);

    const render = () => {
      const width = canvas.width / window.devicePixelRatio;
      const height = canvas.height / window.devicePixelRatio;
      ctx.clearRect(0, 0, width, height);

      const barCount = 24;
      const barPadding = 3;
      const barWidth = (width - (barCount - 1) * barPadding) / barCount;

      let dataArray: number[] | Uint8Array = [];

      // Try to read actual frequencies from Web Audio if active
      if (isPlaying && SynthAudio.analyser && SynthAudio.ctx) {
        const bufferLength = SynthAudio.analyser.frequencyBinCount;
        const realData = new Uint8Array(bufferLength);
        SynthAudio.analyser.getByteFrequencyData(realData);
        
        // Downsample or pick relevant bars
        dataArray = Array.from({ length: barCount }, (_, i) => {
          const index = Math.floor((i / barCount) * (bufferLength * 0.7)); // Focus on low-mid ranges for nice display
          return realData[index] || 0;
        });
      } else {
        // Simulating rhythmic values
        for (let i = 0; i < barCount; i++) {
          if (isPlaying) {
            // High energy moving wave
            const target = 10 + Math.sin(Date.now() * 0.005 + i * 0.4) * 25 + Math.random() * 20;
            simFreqDataArray[i] += (target - simFreqDataArray[i]) * 0.15;
          } else {
            // Calm idle waves
            const target = 5 + Math.sin(Date.now() * 0.001 + i * 0.2) * 8;
            simFreqDataArray[i] += (target - simFreqDataArray[i]) * 0.08;
          }
        }
        dataArray = simFreqDataArray;
      }

      // Render glowing reflections
      for (let i = 0; i < barCount; i++) {
        // Scale values (byte frequency is 0-255, simulation is lower)
        const value = isPlaying && SynthAudio.analyser ? (dataArray[i] as number) / 255 : (dataArray[i] as number) / 60;
        const barHeight = Math.max(4, value * (height - 10));

        // Coordinate math
        const x = i * (barWidth + barPadding);
        const y = height - barHeight - 4;

        // Visual design: glowing neon capsule bars
        ctx.save();
        ctx.shadowBlur = 8;
        ctx.shadowColor = color;
        ctx.fillStyle = color;
        
        // Draw rounded bars
        ctx.beginPath();
        if (ctx.roundRect) {
          ctx.roundRect(x, y, barWidth, barHeight, 2);
        } else {
          ctx.rect(x, y, barWidth, barHeight);
        }
        ctx.fill();
        ctx.restore();

        // Draw a tiny mirrored particle reflection on top of the bars
        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = 0.4;
        ctx.fillRect(x, Math.max(0, y - 3), barWidth, 1.5);
        ctx.globalAlpha = 1.0;
      }

      animationRef.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [color, isPlaying]);

  return (
    <div id="neon-visualizer-container" className="w-full h-16 bg-slate-950/60 rounded-lg p-2 border border-slate-800/80 overflow-hidden relative">
      {/* Grid Pattern overlay for tech aesthetics */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:8px_8px] pointer-events-none" />
      <canvas id="neon-visualizer-canvas" ref={canvasRef} className="w-full h-full block" />
    </div>
  );
}
