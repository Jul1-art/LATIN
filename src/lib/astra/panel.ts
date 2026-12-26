import { sectorAt, type Flight } from './flight';
import type { Ghost } from './profile';

export interface Panel {
  phase: Flight['phase'];
  score: number;
  index: number;
  streak: number;
  sector: string;
  shield: boolean;
  aligned: boolean;
  perfect: boolean;
  portal: boolean;
  opponent?: number;
  message: string;
  paused: boolean;
  lastPass: boolean;
  limited: boolean;
}
export function snapshot(game: Flight, ghost?: Ghost, message = '', paused = false): Panel {
  return {
    phase: game.phase,
    score: game.score,
    index: game.current.index,
    streak: game.streak,
    sector: sectorAt(game.current.index),
    shield: game.shield,
    aligned: game.aligned,
    perfect: game.perfect,
    portal: game.target.portal,
    opponent: ghost?.flight.score,
    message,
    paused,
    lastPass: game.lastPass,
    limited: game.limited,
  };
}
