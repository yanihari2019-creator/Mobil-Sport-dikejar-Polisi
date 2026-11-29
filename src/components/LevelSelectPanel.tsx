import { ArrowLeft, Play, Star } from 'lucide-react';
import type { DifficultyLevel, SavedProgress } from '../types/game';
import { LEVEL_CONFIGS } from '../utils/mathGenerator';

interface LevelSelectPanelProps {
  progress: SavedProgress;
  onSelectLevel: (level: DifficultyLevel) => void;
  onBack: () => void;
}

const ORDERED_LEVELS: DifficultyLevel[] = ['MUDAH', 'SEDANG', 'SULIT'];

export function LevelSelectPanel({
  progress,
  onSelectLevel,
  onBack,
}: LevelSelectPanelProps) {
  return (
    <section className="mx-auto w-full max-w-5xl px-6 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-slate-800">
        <div>
          <p className="text-xs font-medium text-amber-400">
            Dashboard Latihan · Perkalian Bilangan Bulat
          </p>
          <h1 className="mt-1 text-3xl sm:text-4xl font-bold tracking-tight text-white">
            Pilih Tingkat Kesulitan
          </h1>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-700 text-sm font-medium text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Menu Utama
        </button>
      </div>

      <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
        {ORDERED_LEVELS.map((levelId) => {
          const cfg = LEVEL_CONFIGS[levelId];
          const stats = progress[levelId];
          const accentText =
            levelId === 'MUDAH'
              ? 'text-emerald-400'
              : levelId === 'SEDANG'
                ? 'text-amber-400'
                : 'text-rose-400';
          const buttonStyle =
            levelId === 'MUDAH'
              ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
              : levelId === 'SEDANG'
                ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                : 'bg-rose-600 hover:bg-rose-500 text-white';

          return (
            <article
              key={cfg.id}
              className="rounded-2xl bg-slate-900 border border-slate-800 p-6 flex flex-col justify-between transition-colors hover:border-slate-700"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-xs font-semibold ${accentText}`}>
                    {cfg.tierLabel}
                  </span>
                  <div className="flex items-center gap-0.5 text-amber-400" aria-label={`${cfg.stars} bintang`}>
                    {Array.from({ length: 3 }).map((_, idx) => (
                      <Star
                        key={idx}
                        className={`w-4 h-4 ${
                          idx < cfg.stars ? 'fill-amber-400 text-amber-400' : 'text-slate-700'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <h2 className="mt-3 text-2xl font-bold text-white">{cfg.title}</h2>
                <p className="mt-1.5 text-sm font-medium text-slate-200">{cfg.rangeSummary}</p>
                <p className="mt-2 text-sm text-slate-400 leading-relaxed">{cfg.pedagogyNote}</p>

                <div className="mt-5 pt-4 border-t border-slate-800">
                  <div className="text-xs text-slate-400">Contoh Soal</div>
                  <div className="mt-1 font-mono text-xl font-bold text-white tabular-nums">
                    {cfg.sampleEquation}
                  </div>
                </div>

                <div className="mt-4 pt-4 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400 tabular-nums">
                  <span>
                    Skor Terbaik: <strong className="text-slate-200 font-mono">{stats.bestScore}</strong>
                  </span>
                  <span>
                    Menang: <strong className="text-slate-200 font-mono">{stats.wins}×</strong>
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onSelectLevel(cfg.id)}
                className={`mt-6 w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-bold transition-colors whitespace-nowrap cursor-pointer ${buttonStyle}`}
              >
                <Play className="w-4 h-4" />
                Mulai Level {cfg.title}
              </button>
            </article>
          );
        })}
      </div>

      <p className="mt-6 text-xs text-slate-400">
        Target garis finis setiap level adalah <span className="font-mono text-slate-200">5.000 m</span>. Semakin tinggi level, semakin kompleks kombinasi tanda positif dan negatifnya.
      </p>
    </section>
  );
}
