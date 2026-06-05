export interface Track {
  id: string;
  title: string;
  description: string;
  bpm: number;
  genre: string;
  color: string; // Tailwind color name like 'cyan', 'rose', etc.
  notes: {
    bass: string[];
    lead: string[];
  };
}

export interface GameHighScore {
  name: string;
  score: number;
  date: string;
}

export type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

export interface Position {
  x: number;
  y: number;
}

export interface GameStats {
  score: number;
  highScore: number;
  applesEaten: number;
  speed: number;
}
