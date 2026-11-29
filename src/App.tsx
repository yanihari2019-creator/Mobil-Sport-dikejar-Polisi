import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Flag,
  Gauge,
  HelpCircle,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { HelpPanel } from './components/HelpPanel';
import { LevelSelectPanel } from './components/LevelSelectPanel';
import { MaterialPanel } from './components/MaterialPanel';
import { QuestionModal } from './components/QuestionModal';
import { RacingCanvas, type RacingCanvasHandle } from './components/RacingCanvas';
import { ResultPanel } from './components/ResultPanel';
import type {
  AnsweredRecord,
  DifficultyLevel,
  GameHudState,
  GameResultSummary,
  GameScreen,
  MathQuestion,
  SavedProgress,
} from './types/game';
import { generateQuestion, LEVEL_CONFIGS } from './utils/mathGenerator';
import { soundEngine } from './utils/soundEngine';

const HERO_IMAGE = '/src/assets/images/hero_chase_scene_1795934585199.jpg';
const SPORTS_CAR_IMAGE = '/src/assets/images/char_sports_car_1795934585030.jpg';
const POLICE_CAR_IMAGE = '/src/assets/images/char_police_car_1795934586302.jpg';

const STORAGE_KEY = 'mobil_sport_kejar_polisi_progress_v1';

const DEFAULT_PROGRESS: SavedProgress = {
  MUDAH: { bestScore: 0, bestAccuracy: 0, wins: 0, plays: 0 },
  SEDANG: { bestScore: 0, bestAccuracy: 0, wins: 0, plays: 0 },
  SULIT: { bestScore: 0, bestAccuracy: 0, wins: 0, plays: 0 },
};

function loadSavedProgress(): SavedProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<SavedProgress>;
    return {
      MUDAH: { ...DEFAULT_PROGRESS.MUDAH, ...(parsed.MUDAH ?? {}) },
      SEDANG: { ...DEFAULT_PROGRESS.SEDANG, ...(parsed.SEDANG ?? {}) },
      SULIT: { ...DEFAULT_PROGRESS.SULIT, ...(parsed.SULIT ?? {}) },
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export default function App() {
  const [screen, setScreen] = useState<GameScreen>('MENU');
  const [level, setLevel] = useState<DifficultyLevel>('MUDAH');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [progress, setProgress] = useState<SavedProgress>(() => loadSavedProgress());
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const [hud, setHud] = useState<GameHudState>({
    speed: 95,
    maxSpeed: 95,
    score: 0,
    distance: 0,
    targetDistance: 5000,
    correctAnswers: 0,
    totalAnswers: 0,
    streak: 0,
    policeGapRatio: 0.65,
  });

  const [activeQuestion, setActiveQuestion] = useState<MathQuestion | null>(null);
  const [resultSummary, setResultSummary] = useState<GameResultSummary | null>(null);

  const canvasRef = useRef<RacingCanvasHandle | null>(null);
  const historyRef = useRef<AnsweredRecord[]>([]);
  const bestStreakRef = useRef(0);
  const nextRecordIdRef = useRef(1);
  const activeLevelRef = useRef<DifficultyLevel>('MUDAH');

  const isGameStageVisible =
    screen === 'PLAYING' || screen === 'QUESTION' || screen === 'PAUSED';

  const toggleSound = () => {
    setSoundEnabled((prev) => {
      const next = !prev;
      soundEngine.enabled = next;
      if (next) soundEngine.playClick();
      return next;
    });
  };

  const startLevelRun = useCallback((chosenLevel: DifficultyLevel) => {
    soundEngine.playClick();
    activeLevelRef.current = chosenLevel;
    setLevel(chosenLevel);
    historyRef.current = [];
    bestStreakRef.current = 0;
    setActiveQuestion(null);
    setResultSummary(null);
    setScreen('PLAYING');

    // Reset canvas on next frame once mounted
    requestAnimationFrame(() => {
      canvasRef.current?.resetRun(chosenLevel);
    });
  }, []);

  const handleHitMysteryBox = useCallback(() => {
    const q = generateQuestion(activeLevelRef.current);
    setActiveQuestion(q);
    setScreen('QUESTION');
  }, []);

  const handleSubmitAnswer = useCallback(
    (chosenAnswer: number, isCorrect: boolean) => {
      if (!activeQuestion) return;

      if (isCorrect) {
        soundEngine.playCorrectBoost();
      } else {
        soundEngine.playWrongBrake();
      }

      historyRef.current.push({
        id: nextRecordIdRef.current++,
        question: activeQuestion,
        chosenAnswer,
        isCorrect,
      });

      setActiveQuestion(null);
      setScreen('PLAYING');
      canvasRef.current?.applyAnswerOutcome(isCorrect);
    },
    [activeQuestion]
  );

  const handleHudUpdate = useCallback((nextHud: GameHudState) => {
    if (nextHud.streak > bestStreakRef.current) {
      bestStreakRef.current = nextHud.streak;
    }
    setHud(nextHud);
  }, []);

  const handleGameEnd = useCallback((isWin: boolean, finalHud: GameHudState) => {
    if (isWin) {
      soundEngine.playVictory();
    } else {
      soundEngine.playCaught();
    }

    const playedLevel = activeLevelRef.current;
    const accuracy =
      finalHud.totalAnswers > 0
        ? Math.round((finalHud.correctAnswers / finalHud.totalAnswers) * 100)
        : 0;

    setProgress((prev) => {
      const prevStats = prev[playedLevel];
      const updated: SavedProgress = {
        ...prev,
        [playedLevel]: {
          bestScore: Math.max(prevStats.bestScore, finalHud.score),
          bestAccuracy: Math.max(prevStats.bestAccuracy, accuracy),
          wins: prevStats.wins + (isWin ? 1 : 0),
          plays: prevStats.plays + 1,
        },
      };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      } catch {
        // Ignore storage errors in private browsing modes
      }
      return updated;
    });

    setResultSummary({
      isWin,
      level: playedLevel,
      score: finalHud.score,
      distance: finalHud.distance,
      targetDistance: finalHud.targetDistance,
      correctAnswers: finalHud.correctAnswers,
      totalAnswers: finalHud.totalAnswers,
      maxSpeed: finalHud.maxSpeed,
      bestStreak: bestStreakRef.current,
      history: [...historyRef.current],
    });
    setScreen('RESULT');
  }, []);

  // Global keyboard controls for active racing
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (screen === 'PLAYING') {
        if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
          e.preventDefault();
          canvasRef.current?.moveLeft();
        } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
          e.preventDefault();
          canvasRef.current?.moveRight();
        } else if (e.key === ' ' || e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
          e.preventDefault();
          setScreen('PAUSED');
        }
      } else if (screen === 'PAUSED') {
        if (e.key === ' ' || e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
          e.preventDefault();
          setScreen('PLAYING');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen]);

  const navigate = (nextScreen: GameScreen) => {
    soundEngine.playClick();
    setScreen(nextScreen);
  };

  const markImageFailed = (key: string) => {
    setFailedImages((prev) => ({ ...prev, [key]: true }));
  };

  const progressPct = Math.min(100, Math.round((hud.distance / hud.targetDistance) * 100));
  const policeDanger = hud.policeGapRatio < 0.3;

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      {/* Strict 3-Zone Top Bar on non-gameplay screens */}
      {!isGameStageVisible && (
        <header className="sticky top-0 z-30 bg-slate-950/90 backdrop-blur-md border-b border-slate-800/80">
          <div className="mx-auto max-w-6xl px-6 h-16 flex items-center justify-between gap-8">
            <button
              type="button"
              onClick={() => navigate('MENU')}
              className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer hover:text-rose-400 transition-colors"
            >
              Mobil Sport Dikejar Polisi
            </button>

            <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-400">
              <button
                type="button"
                onClick={() => navigate('MENU')}
                className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  screen === 'MENU' ? 'text-white' : 'hover:text-white'
                }`}
              >
                Beranda
              </button>
              <button
                type="button"
                onClick={() => navigate('LEVEL_SELECT')}
                className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  screen === 'LEVEL_SELECT' ? 'text-white' : 'hover:text-white'
                }`}
              >
                Pilih Level
              </button>
              <button
                type="button"
                onClick={() => navigate('MATERIAL')}
                className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  screen === 'MATERIAL' ? 'text-white' : 'hover:text-white'
                }`}
              >
                Materi
              </button>
              <button
                type="button"
                onClick={() => navigate('HELP')}
                className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  screen === 'HELP' ? 'text-white' : 'hover:text-white'
                }`}
              >
                Petunjuk
              </button>
            </nav>

            <div className="shrink-0">
              <button
                type="button"
                onClick={() => navigate('LEVEL_SELECT')}
                className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs sm:text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Mulai Main
              </button>
            </div>
          </div>
        </header>
      )}

      {/* SCENE 1: MENU UTAMA */}
      {screen === 'MENU' && (
        <main className="flex-1 mx-auto w-full max-w-6xl px-6 py-10 sm:py-14 space-y-14">
          {/* Hero 2-Column Split */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-between py-2">
              <div>
                <p className="text-xs font-medium text-amber-400">
                  Media Pembelajaran Interaktif · Perkalian Bilangan Bulat
                </p>
                <h1
                  className="mt-3 text-4xl sm:text-5xl font-extrabold tracking-tight text-white leading-[1.1]"
                  style={{ textWrap: 'balance' }}
                >
                  Pacu Mobil Sport, Taklukkan Perkalian Bilangan Bulat.
                </h1>
                <p className="mt-5 text-base text-slate-300 leading-relaxed max-w-xl">
                  Arahkan mobil sport merah melintasi jalan raya tiga lajur sambil menghindari kejaran mobil polisi. Tabrak kotak misteri kuning dan jawab soal perkalian positif maupun negatif dengan tepat untuk mengaktifkan dorongan nitro hingga garis finis 5.000 meter.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-3.5">
                  <button
                    type="button"
                    onClick={() => navigate('LEVEL_SELECT')}
                    className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-sm sm:text-base font-bold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    Mulai Main
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('MATERIAL')}
                    className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-slate-900 border border-slate-700 hover:bg-slate-800 text-sm font-semibold text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <BookOpen className="w-4 h-4 text-amber-400" />
                    Materi Perkalian
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('HELP')}
                    className="inline-flex items-center gap-2 px-4 py-3.5 rounded-xl text-sm font-semibold text-slate-300 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <HelpCircle className="w-4 h-4" />
                    Petunjuk
                  </button>
                </div>
              </div>

              <div className="mt-10 pt-6 border-t border-slate-800/90 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-400">
                <span>3 Tingkat Kesulitan</span>
                <span aria-hidden="true">·</span>
                <span>Target Finis 5.000 m</span>
                <span aria-hidden="true">·</span>
                <span>Kontrol Keyboard & Layar Sentuh</span>
                <span aria-hidden="true">·</span>
                <span>Evaluasi Soal Otomatis</span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[280px] sm:min-h-[360px] rounded-2xl overflow-hidden border border-slate-800 bg-slate-900">
                {!failedImages.hero ? (
                  <img
                    src={HERO_IMAGE}
                    alt="Ilustrasi kejar-kejaran mobil sport merah dan mobil polisi di jalan raya tiga lajur"
                    referrerPolicy="no-referrer"
                    onError={() => markImageFailed('hero')}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-rose-950 p-8 text-center">
                    <Gauge className="w-12 h-12 text-amber-400 mb-3" />
                    <p className="font-display text-xl font-bold text-white">
                      Arena Balap Tiga Lajur
                    </p>
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent" />
                <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between gap-4">
                  <div>
                    <div className="text-xs font-medium text-amber-300">
                      Misi Utama · Kejar-Kejaran Matematika
                    </div>
                    <p className="mt-1 text-sm font-medium text-white">
                      Jawaban benar memacu nitro +32 km/jam · Jawaban salah membuat polisi mendekat.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Character Showcase Section */}
          <section className="space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-white">Karakter & Peran di Lintasan</h2>
                <p className="mt-1 text-sm text-slate-400">
                  Kenali kendaraan yang kamu kemudikan dan pengejar di lintasan tiga lajur.
                </p>
              </div>
              <button
                type="button"
                onClick={toggleSound}
                className="inline-flex items-center gap-2 text-xs font-medium text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                {soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-400" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
                {soundEnabled ? 'Efek Suara Aktif' : 'Efek Suara Nonaktif'}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <article className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden grid grid-cols-1 sm:grid-cols-12">
                <div className="sm:col-span-5 relative min-h-[170px] bg-slate-800">
                  {!failedImages.sports ? (
                    <img
                      src={SPORTS_CAR_IMAGE}
                      alt="Karakter Mobil Sport Merah"
                      referrerPolicy="no-referrer"
                      onError={() => markImageFailed('sports')}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-rose-400 font-display font-bold">
                      Mobil Sport
                    </div>
                  )}
                </div>
                <div className="sm:col-span-7 p-6 flex flex-col justify-center">
                  <div className="text-xs font-medium text-rose-400">Kendaraan Pemain</div>
                  <h3 className="mt-1 text-xl font-bold text-white">Mobil Sport Merah</h3>
                  <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                    Lincah berpindah antar lajur untuk mengambil kotak misteri kuning. Setiap jawaban benar memicu turbo hingga kecepatan puncak 250 km/jam.
                  </p>
                </div>
              </article>

              <article className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden grid grid-cols-1 sm:grid-cols-12">
                <div className="sm:col-span-5 relative min-h-[170px] bg-slate-800">
                  {!failedImages.police ? (
                    <img
                      src={POLICE_CAR_IMAGE}
                      alt="Karakter Mobil Polisi Patroli"
                      referrerPolicy="no-referrer"
                      onError={() => markImageFailed('police')}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-sky-400 font-display font-bold">
                      Mobil Polisi
                    </div>
                  )}
                </div>
                <div className="sm:col-span-7 p-6 flex flex-col justify-center">
                  <div className="text-xs font-medium text-sky-400">Pengejar Otomatis</div>
                  <h3 className="mt-1 text-xl font-bold text-white">Mobil Polisi Patroli</h3>
                  <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                    Membuntuti lajurmu secara terus-menerus. Begitu kecepatanmu turun di bawah 105 km/jam atau jawabanmu keliru, jaraknya akan cepat menyempit.
                  </p>
                </div>
              </article>
            </div>
          </section>
        </main>
      )}

      {/* SCENE 2: DASHBOARD & PILIH LEVEL */}
      {screen === 'LEVEL_SELECT' && (
        <main className="flex-1">
          <LevelSelectPanel
            progress={progress}
            onSelectLevel={startLevelRun}
            onBack={() => navigate('MENU')}
          />
        </main>
      )}

      {/* MATERI PERKALIAN BILANGAN BULAT */}
      {screen === 'MATERIAL' && (
        <main className="flex-1">
          <MaterialPanel
            onBack={() => navigate('MENU')}
            onStartPractice={() => navigate('LEVEL_SELECT')}
          />
        </main>
      )}

      {/* PETUNJUK BERMAIN */}
      {screen === 'HELP' && (
        <main className="flex-1">
          <HelpPanel
            onBack={() => navigate('MENU')}
            onStartGame={() => navigate('LEVEL_SELECT')}
          />
        </main>
      )}

      {/* SCENE 4: HASIL & EVALUASI */}
      {screen === 'RESULT' && resultSummary && (
        <main className="flex-1">
          <ResultPanel
            result={resultSummary}
            onPlayAgain={() => startLevelRun(resultSummary.level)}
            onChooseLevel={() => navigate('LEVEL_SELECT')}
            onBackMenu={() => navigate('MENU')}
          />
        </main>
      )}

      {/* SCENE 3: ACTIVE GAMEPLAY STAGE */}
      {isGameStageVisible && (
        <div className="fixed inset-0 flex flex-col bg-slate-950 overflow-hidden">
          {/* Compact Top Telemetry HUD */}
          <header className="shrink-0 bg-slate-900/95 border-b border-slate-800 px-4 sm:px-6 py-2.5 z-20">
            <div className="mx-auto max-w-6xl flex items-center justify-between gap-4">
              {/* Metrics Strip */}
              <div className="flex items-center gap-4 sm:gap-7 text-xs sm:text-sm">
                <div>
                  <div className="text-[11px] text-slate-400">Kecepatan</div>
                  <div className="font-mono font-bold text-white tabular-nums">
                    {hud.speed} <span className="text-xs font-normal text-slate-400">km/jam</span>
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">Jarak</div>
                  <div className="font-mono font-bold text-amber-300 tabular-nums">
                    {hud.distance.toLocaleString('id-ID')}{' '}
                    <span className="text-xs font-normal text-slate-400">/ 5.000 m</span>
                  </div>
                </div>
                <div className="hidden sm:block">
                  <div className="text-[11px] text-slate-400">Skor</div>
                  <div className="font-mono font-bold text-emerald-400 tabular-nums">
                    {hud.score.toLocaleString('id-ID')}
                  </div>
                </div>
                <div className="hidden md:block">
                  <div className="text-[11px] text-slate-400">Benar</div>
                  <div className="font-mono font-bold text-sky-400 tabular-nums">
                    {hud.correctAnswers}/{hud.totalAnswers}
                  </div>
                </div>
              </div>

              {/* Progress to Finish & Pursuit Proximity */}
              <div className="hidden lg:flex flex-col gap-1 w-64">
                <div className="flex items-center justify-between text-[11px] tabular-nums">
                  <span className={policeDanger ? 'text-rose-400 font-semibold' : 'text-slate-400'}>
                    {policeDanger ? 'Bahaya: Polisi Sangat Dekat' : `Level ${LEVEL_CONFIGS[level].title}`}
                  </span>
                  <span className="font-mono text-slate-300">{progressPct}%</span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-150 ${
                      policeDanger ? 'bg-rose-500' : 'bg-amber-400'
                    }`}
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>

              {/* Action Controls */}
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={toggleSound}
                  aria-label={soundEnabled ? 'Matikan suara' : 'Aktifkan suara'}
                  className="w-10 h-10 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center transition-colors cursor-pointer"
                >
                  {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
                </button>
                <button
                  type="button"
                  onClick={() => setScreen(screen === 'PAUSED' ? 'PLAYING' : 'PAUSED')}
                  aria-label={screen === 'PAUSED' ? 'Lanjutkan permainan' : 'Jeda permainan'}
                  className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs sm:text-sm font-semibold text-white transition-colors whitespace-nowrap cursor-pointer"
                >
                  {screen === 'PAUSED' ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                  <span className="hidden sm:inline">{screen === 'PAUSED' ? 'Lanjut' : 'Jeda'}</span>
                </button>
              </div>
            </div>
          </header>

          {/* Main 2D Canvas Stage */}
          <div className="relative flex-1 min-h-0">
            <RacingCanvas
              ref={canvasRef}
              level={level}
              isRunning={screen === 'PLAYING'}
              onHitMysteryBox={handleHitMysteryBox}
              onHudUpdate={handleHudUpdate}
              onGameEnd={handleGameEnd}
            />

            {/* Touch / Click Steering Zones on Left & Right edges */}
            {screen === 'PLAYING' && (
              <>
                <button
                  type="button"
                  aria-label="Belok kiri"
                  onClick={() => canvasRef.current?.moveLeft()}
                  className="absolute bottom-5 left-5 sm:bottom-7 sm:left-7 z-20 flex items-center justify-center gap-1.5 h-14 px-5 rounded-xl bg-slate-900/80 hover:bg-slate-800/90 active:scale-95 border border-slate-700/80 text-white font-semibold text-sm backdrop-blur-sm transition-transform cursor-pointer select-none"
                >
                  <ChevronLeft className="w-5 h-5" />
                  Kiri
                </button>
                <button
                  type="button"
                  aria-label="Belok kanan"
                  onClick={() => canvasRef.current?.moveRight()}
                  className="absolute bottom-5 right-5 sm:bottom-7 sm:right-7 z-20 flex items-center justify-center gap-1.5 h-14 px-5 rounded-xl bg-slate-900/80 hover:bg-slate-800/90 active:scale-95 border border-slate-700/80 text-white font-semibold text-sm backdrop-blur-sm transition-transform cursor-pointer select-none"
                >
                  Kanan
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}

            {/* Mobile bottom distance indicator */}
            <div className="lg:hidden absolute top-3 left-1/2 -translate-x-1/2 z-10 pointer-events-none flex items-center gap-2 px-3 py-1 rounded-lg bg-slate-950/75 border border-slate-800 text-[11px] font-mono text-slate-200 tabular-nums">
              <Flag className="w-3.5 h-3.5 text-amber-400" />
              <span>{progressPct}% menuju finis</span>
            </div>
          </div>

          {/* SCENE 3 POPUP: MATH QUESTION */}
          {screen === 'QUESTION' && activeQuestion && (
            <QuestionModal
              question={activeQuestion}
              level={level}
              questionNumber={historyRef.current.length + 1}
              onSubmitAnswer={handleSubmitAnswer}
            />
          )}

          {/* PAUSE OVERLAY */}
          {screen === 'PAUSED' && (
            <div
              className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4"
              role="dialog"
              aria-modal="true"
            >
              <div className="animate-modal-enter w-full max-w-sm rounded-2xl bg-slate-900 border border-slate-800 p-6 text-center">
                <p className="text-xs text-amber-400 font-medium">
                  Level {LEVEL_CONFIGS[level].title} · {hud.distance.toLocaleString('id-ID')} m
                </p>
                <h2 className="mt-1 text-2xl font-bold text-white">Permainan Dijeda</h2>
                <p className="mt-2 text-sm text-slate-400">
                  Ambil napas sejenak sebelum melanjutkan kejar-kejaran di lintasan.
                </p>

                <div className="mt-6 space-y-3">
                  <button
                    type="button"
                    onClick={() => setScreen('PLAYING')}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-sm font-bold text-white transition-colors cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    Lanjutkan Balapan
                  </button>
                  <button
                    type="button"
                    onClick={() => startLevelRun(level)}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-sm font-semibold text-slate-100 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Ulangi Dari Awal
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('LEVEL_SELECT')}
                    className="w-full px-5 py-2.5 rounded-xl border border-slate-700 hover:bg-slate-800 text-sm font-medium text-slate-300 transition-colors cursor-pointer"
                  >
                    Keluar ke Pilih Level
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Clean Minimal Footer on Non-Gameplay Screens */}
      {!isGameStageVisible && (
        <footer className="border-t border-slate-800/80 py-6 px-6">
          <div className="mx-auto max-w-6xl flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
            <span>Mobil Sport Dikejar Polisi · Media Pembelajaran Interaktif Perkalian Bilangan Bulat</span>
            <div className="flex items-center gap-5">
              <button
                type="button"
                onClick={() => navigate('MATERIAL')}
                className="hover:text-slate-300 transition-colors cursor-pointer"
              >
                Materi
              </button>
              <button
                type="button"
                onClick={() => navigate('HELP')}
                className="hover:text-slate-300 transition-colors cursor-pointer"
              >
                Petunjuk
              </button>
              <button
                type="button"
                onClick={() => navigate('LEVEL_SELECT')}
                className="hover:text-slate-300 transition-colors cursor-pointer"
              >
                Pilih Level
              </button>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
}
