export type GameScreen =
  | 'MENU'
  | 'LEVEL_SELECT'
  | 'HELP'
  | 'MATERIAL'
  | 'PLAYING'
  | 'QUESTION'
  | 'PAUSED'
  | 'RESULT';

export type DifficultyLevel = 'MUDAH' | 'SEDANG' | 'SULIT';

export interface LevelConfig {
  id: DifficultyLevel;
  title: string;
  tierLabel: string;
  stars: number;
  rangeSummary: string;
  pedagogyNote: string;
  sampleEquation: string;
  initialSpeed: number;
  targetDistance: number;
  boxIntervalSeconds: number;
}

export interface MathQuestion {
  num1: number;
  num2: number;
  correctAnswer: number;
  options: number[];
  text: string;
  signPattern: string;
  ruleExplanation: string;
}

export interface AnsweredRecord {
  id: number;
  question: MathQuestion;
  chosenAnswer: number;
  isCorrect: boolean;
}

export interface GameHudState {
  speed: number;
  maxSpeed: number;
  score: number;
  distance: number;
  targetDistance: number;
  correctAnswers: number;
  totalAnswers: number;
  streak: number;
  policeGapRatio: number; // 0 = caught, 1 = far behind
}

export interface GameResultSummary {
  isWin: boolean;
  level: DifficultyLevel;
  score: number;
  distance: number;
  targetDistance: number;
  correctAnswers: number;
  totalAnswers: number;
  maxSpeed: number;
  bestStreak: number;
  history: AnsweredRecord[];
}

export interface LevelRecordStats {
  bestScore: number;
  bestAccuracy: number;
  wins: number;
  plays: number;
}

export type SavedProgress = Record<DifficultyLevel, LevelRecordStats>;
