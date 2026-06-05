import { Track } from '../types';

// Map note names to frequencies (Hz)
export const NOTE_FREQ: Record<string, number> = {
  // Octave 2 (Bass)
  'A2': 110.00, 'B2': 123.47, 'C2': 65.41, 'D2': 73.42, 'E2': 82.41, 'F2': 87.31, 'G2': 98.00,
  // Octave 3 (Bass/Mid)
  'A3': 220.00, 'B3': 246.94, 'C3': 130.81, 'D3': 146.83, 'E3': 164.81, 'F3': 174.61, 'G3': 196.00,
  // Octave 4 (Melody)
  'A4': 440.00, 'B4': 493.88, 'C4': 261.63, 'D4': 293.66, 'E4': 329.63, 'F4': 349.23, 'G4': 392.00,
  // Octave 5 (Melody High)
  'A5': 880.00, 'B5': 987.77, 'C5': 523.25, 'D5': 587.33, 'E5': 659.25, 'F5': 698.46, 'G5': 783.99,
  // Rest
  '_': 0
};

export const DUMMY_TRACKS: Track[] = [
  {
    id: 'cyber-grid',
    title: 'Cyber Grid Outrun',
    description: 'A high-speed cybernetic drift arpeggiated in A-minor. Fast and driving pacing.',
    bpm: 128,
    genre: 'Synthwave / Retro-Future',
    color: '#06b6d4', // Cyan
    notes: {
      bass: ['A2', 'A2', 'C3', 'C3', 'G2', 'G2', 'D3', 'E3'],
      lead: [
        'A4', 'C5', 'E5', 'G5', 'E5', 'C5', 'A4', '_',
        'G4', 'B4', 'D5', 'G5', 'F5', 'E5', 'D5', '_',
        'C5', 'E5', 'G5', 'C5', 'B4', 'G4', 'E4', '_',
        'F4', 'A4', 'C5', 'E5', 'D5', 'D4', 'G4', '_'
      ]
    }
  },
  {
    id: 'neon-sunset',
    title: 'Neon Sunset Glide',
    description: 'Chilled chords with a relaxing atmospheric synth lead. Smooth and breezy.',
    bpm: 105,
    genre: 'Chillsynth / Dreamwave',
    color: '#f43f5e', // Rose
    notes: {
      bass: ['E2', 'E2', 'G2', 'G2', 'A2', 'A2', 'C3', 'B2'],
      lead: [
        'E4', 'G4', 'B4', 'C5', 'B4', 'G4', 'A4', '_',
        'C4', 'E4', 'G4', 'A4', 'G4', 'E4', 'D4', '_',
        'G4', 'B4', 'D5', 'E5', 'D5', 'B4', 'C5', '_',
        'A4', 'C5', 'E5', 'D5', 'B4', 'G4', 'A4', '_'
      ]
    }
  },
  {
    id: 'techno-core',
    title: 'Hyper Drive Grid',
    description: 'Industrial techno pulse in dark C-minor. Intense velocity and heavy beats.',
    bpm: 142,
    genre: 'Cyberpunk / EBM',
    color: '#a855f7', // Purple
    notes: {
      bass: ['C2', 'C2', 'C2', 'C2', 'F2', 'F2', 'G2', 'B2'],
      lead: [
        'C5', 'G4', 'C5', 'G4', 'D5', 'G4', 'E5', 'D5',
        'F5', 'C5', 'E5', 'D5', 'C5', 'B4', 'G4', '_',
        'C5', 'D5', 'E5', 'F5', 'G5', 'F5', 'E5', 'D5',
        'C5', 'B4', 'A4', 'G4', 'B4', 'D5', 'C5', '_'
      ]
    }
  }
];

class AudioSystem {
  public ctx: AudioContext | null = null;
  public masterGain: GainNode | null = null;
  public musicGain: GainNode | null = null;
  public sfxGain: GainNode | null = null;
  public analyser: AnalyserNode | null = null;

  // Track sequencer states
  private currentTrack: Track | null = null;
  private isPlaying: boolean = false;
  private currentStep: number = 0;
  private intervalId: any = null;
  private volume: number = 0.5;
  private sfxVolume: number = 0.6;
  private onStepCallback: ((step: number) => void) | null = null;

  constructor() {
    // Lazy initialized on first user interaction
  }

  public init() {
    if (this.ctx) return;
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContextClass) return;
      this.ctx = new AudioContextClass();
      
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(1.0, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 64; 
      this.analyser.connect(this.masterGain);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.setValueAtTime(this.volume, this.ctx.currentTime);
      this.musicGain.connect(this.analyser);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.setValueAtTime(this.sfxVolume, this.ctx.currentTime);
      this.sfxGain.connect(this.masterGain);
    } catch (e) {
      console.warn("Web Audio API not supported or blocked in this environment: ", e);
    }
  }

  public setMusicVolume(val: number) {
    this.volume = val;
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setValueAtTime(val, this.ctx.currentTime);
    }
  }

  public setSfxVolume(val: number) {
    this.sfxVolume = val;
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setValueAtTime(val, this.ctx.currentTime);
    }
  }

  public getMusicVolume() {
    return this.volume;
  }

  public getSfxVolume() {
    return this.sfxVolume;
  }

  public registerOnStep(callback: (step: number) => void) {
    this.onStepCallback = callback;
  }

  public playTrack(track: Track) {
    this.init();
    if (!this.ctx) return;

    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    if (this.isPlaying && this.currentTrack?.id === track.id) {
      return; // Already playing this track
    }

    this.stopMusic();
    this.currentTrack = track;
    this.isPlaying = true;
    this.currentStep = 0;

    const stepDuration = 60 / track.bpm / 2; // Play eighth notes (2 steps per beat)
    
    // Play the first step immediately
    this.playStep();
    this.currentStep++;

    this.intervalId = setInterval(() => {
      this.playStep();
      this.currentStep = (this.currentStep + 1) % 32; // Steps can go from 0 to 31
    }, stepDuration * 1000);
  }

  public pauseMusic() {
    this.isPlaying = false;
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  public resumeMusic() {
    if (this.currentTrack) {
      this.playTrack(this.currentTrack);
    }
  }

  public stopMusic() {
    this.isPlaying = false;
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.currentStep = 0;
  }

  public isCurrentlyPlaying() {
    return this.isPlaying;
  }

  public getCurrentTrack() {
    return this.currentTrack;
  }

  private playStep() {
    if (!this.ctx || !this.currentTrack || !this.musicGain) return;

    const bassNotes = this.currentTrack.notes.bass;
    const leadNotes = this.currentTrack.notes.lead;

    const stepDuration = 60 / this.currentTrack.bpm / 2;

    // Trigger Lead Note (Triangle synthesizer for a retro neon sound)
    const leadNoteName = leadNotes[this.currentStep % leadNotes.length];
    if (leadNoteName && leadNoteName !== '_') {
      const frequency = NOTE_FREQ[leadNoteName];
      if (frequency) {
        this.synthLead(frequency, stepDuration * 0.9);
      }
    }

    // Trigger Bass Note (Sawtooth synthesizer on step intervals)
    if (this.currentStep % 4 === 0) {
      const bassNoteName = bassNotes[(this.currentStep / 4) % bassNotes.length];
      if (bassNoteName && bassNoteName !== '_') {
        const frequency = NOTE_FREQ[bassNoteName];
        if (frequency) {
          this.synthBass(frequency, stepDuration * 3.8);
        }
      }
    }

    // Trigger a light rhythmic click/snare on even beats to keep tempo
    if (this.currentStep % 4 === 2) {
      this.synthDrums(stepDuration * 0.4);
    }

    if (this.onStepCallback) {
      this.onStepCallback(this.currentStep);
    }
  }

  // Neon sound synthesizers using oscillator and custom filter gates
  private synthLead(frequency: number, duration: number) {
    if (!this.ctx || !this.musicGain) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gainNode = this.ctx.createGain();

    // Soft cybernetic pulse
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(frequency, now);

    // Apply pitch envelope slightly for modern retro "laser" start
    osc.frequency.exponentialRampToValueAtTime(frequency * 1.02, now + 0.02);

    // Volume gate envelope
    gainNode.gain.setValueAtTime(0, now);
    gainNode.gain.linearRampToValueAtTime(0.35, now + 0.01);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gainNode);
    gainNode.connect(this.musicGain);

    osc.start(now);
    osc.stop(now + duration);
  }

  private synthBass(frequency: number, duration: number) {
    if (!this.ctx || !this.musicGain) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gainNode = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(frequency, now);

    // Dark cyberpunk drive filter envelope
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(250, now);
    filter.frequency.exponentialRampToValueAtTime(80, now + duration);

    gainNode.gain.setValueAtTime(0, now);
    gainNode.gain.linearRampToValueAtTime(0.28, now + 0.05);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(this.musicGain);

    osc.start(now);
    osc.stop(now + duration);
  }

  private synthDrums(duration: number) {
    if (!this.ctx || !this.musicGain) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gainNode = this.ctx.createGain();

    // Noise burst simulation using rapid pitch drop sine
    osc.type = 'sine';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(30, now + duration);

    gainNode.gain.setValueAtTime(0.15, now);
    gainNode.gain.linearRampToValueAtTime(0.12, now + 0.01);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gainNode);
    gainNode.connect(this.musicGain);

    osc.start(now);
    osc.stop(now + duration);
  }

  // SFX Synthesizers
  public playEatSfx() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gainNode = this.ctx.createGain();

    osc.type = 'sine';
    // Arpeggiating chime sweep
    osc.frequency.setValueAtTime(523.25, now); // C5
    osc.frequency.setValueAtTime(659.25, now + 0.07); // E5
    osc.frequency.setValueAtTime(880.00, now + 0.14); // A5

    gainNode.gain.setValueAtTime(0, now);
    gainNode.gain.linearRampToValueAtTime(0.25, now + 0.01);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    osc.connect(gainNode);
    gainNode.connect(this.sfxGain);

    osc.start(now);
    osc.stop(now + 0.3);
  }

  public playGameOverSfx() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;

    const now = this.ctx.currentTime;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gainNode = this.ctx.createGain();

    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(180, now);
    osc1.frequency.linearRampToValueAtTime(40, now + 0.6);

    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(185, now);
    osc2.frequency.linearRampToValueAtTime(35, now + 0.6);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(600, now);
    filter.frequency.exponentialRampToValueAtTime(100, now + 0.6);

    gainNode.gain.setValueAtTime(0.3, now);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.6);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(this.sfxGain);

    osc1.start(now);
    osc1.stop(now + 0.6);
    osc2.start(now);
    osc2.stop(now + 0.6);
  }

  public playStartSfx() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gainNode = this.ctx.createGain();

    osc.type = 'square';
    osc.frequency.setValueAtTime(220, now); // A3
    osc.frequency.setValueAtTime(440, now + 0.1); // A4
    osc.frequency.setValueAtTime(880, now + 0.2); // A5

    gainNode.gain.setValueAtTime(0, now);
    gainNode.gain.linearRampToValueAtTime(0.12, now + 0.02);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.4);

    osc.connect(gainNode);
    gainNode.connect(this.sfxGain);

    osc.start(now);
    osc.stop(now + 0.45);
  }
}

export const SynthAudio = new AudioSystem();
