import { CheckCircle2, Home, RotateCcw, ShieldAlert, SlidersHorizontal, Trophy, XCircle } from 'lucide-react';
import type { GameResultSummary } from '../types/game';
import { LEVEL_CONFIGS } from '../utils/mathGenerator';

interface ResultPanelProps {
  result: GameResultSummary;
  onPlayAgain: () => void;
  onChooseLevel: () => void;
  onBackMenu: () => void;
}

export function ResultPanel({
  result,
  onPlayAgain,
  onChooseLevel,
  onBackMenu,
}: ResultPanelProps) {
  const levelCfg = LEVEL_CONFIGS[result.level];
  const accuracy =
    result.totalAnswers > 0
      ? Math.round((result.correctAnswers / result.totalAnswers) * 100)
      : 0;
  const wrongRecords = result.history.filter((h) => !h.isCorrect);

  return (
    <section className="mx-auto w-full max-w-5xl px-6 py-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Summary Card */}
        <div className="lg:col-span-5 rounded-2xl bg-slate-900 border border-slate-800 p-7">
          <div className="flex items-center gap-3">
            {result.isWin ? (
              <div className="w-12 h-12 rounded-xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center text-amber-400 shrink-0">
                <Trophy className="w-6 h-6" />
              </div>
            ) : (
              <div className="w-12 h-12 rounded-xl bg-rose-500/15 border border-rose-400/40 flex items-center justify-center text-rose-400 shrink-0">
                <ShieldAlert className="w-6 h-6" />
              </div>
            )}
            <div>
              <div className="text-xs text-slate-400">
                Level {levelCfg.title} · Target {result.targetDistance.toLocaleString('id-ID')} m
              </div>
              <h1
                className={`text-3xl font-extrabold tracking-tight ${
                  result.isWin ? 'text-amber-400' : 'text-rose-400'
                }`}
              >
                {result.isWin ? 'Kamu Menang!' : 'Tertangkap Polisi'}
              </h1>
            </div>
          </div>

          <p className="mt-4 text-sm text-slate-300 leading-relaxed">
            {result.isWin
              ? 'Selamat! Kamu berhasil menguasai perkalian bilangan bulat, mempertahankan kecepatan, dan mencapai garis finis sebelum dikejar polisi.'
              : 'Mobil polisi berhasil menyusulmu kali ini. Perhatikan kembali ringkasan soal di samping lalu coba taklukkan rute ini lagi.'}
          </p>

          <dl className="mt-6 grid grid-cols-2 gap-4 pt-6 border-t border-slate-800">
            <div>
              <dt className="text-xs text-slate-400">Skor Akhir</dt>
              <dd className="mt-1 font-mono text-2xl font-bold text-white tabular-nums">
                {result.score.toLocaleString('id-ID')}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-400">Jawaban Benar</dt>
              <dd className="mt-1 font-mono text-2xl font-bold text-emerald-400 tabular-nums">
                {result.correctAnswers} / {result.totalAnswers}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-400">Akurasi Hitung</dt>
              <dd className="mt-1 font-mono text-xl font-semibold text-sky-400 tabular-nums">
                {accuracy}%
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-400">Jarak Tempuh</dt>
              <dd className="mt-1 font-mono text-xl font-semibold text-slate-200 tabular-nums">
                {result.distance.toLocaleString('id-ID')} m
              </dd>
            </div>
          </dl>

          <div className="mt-7 space-y-3">
            <button
              type="button"
              onClick={onPlayAgain}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-sm font-bold text-white transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Main Lagi ({levelCfg.title})
            </button>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={onChooseLevel}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-sm font-semibold text-slate-100 transition-colors whitespace-nowrap cursor-pointer"
              >
                <SlidersHorizontal className="w-4 h-4" />
                Ganti Level
              </button>
              <button
                type="button"
                onClick={onBackMenu}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-700 hover:bg-slate-800 text-sm font-semibold text-slate-200 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Home className="w-4 h-4" />
                Menu Utama
              </button>
            </div>
          </div>
        </div>

        {/* Right Learning Evaluation Review */}
        <div className="lg:col-span-7 rounded-2xl bg-slate-900 border border-slate-800 p-7">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-800">
            <div>
              <h2 className="text-lg font-bold text-white">Evaluasi Soal Perkalian</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                {result.history.length > 0
                  ? `${result.history.length} soal dikerjakan · ${wrongRecords.length} perlu ditinjau ulang`
                  : 'Belum ada kotak misteri yang tertabrak pada sesi ini.'}
              </p>
            </div>
            <span className="text-xs font-mono text-slate-400 tabular-nums">
              Maks. {result.maxSpeed} km/jam
            </span>
          </div>

          {result.history.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-400">
              Arahkan mobil sport menabrak kotak misteri kuning (?) selama balapan untuk melatih soal perkalian bilangan bulat.
            </div>
          ) : (
            <div className="mt-4 divide-y divide-slate-800/80 max-h-[420px] overflow-y-auto pr-1">
              {result.history.map((item, idx) => (
                <div key={item.id} className="py-3.5 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2.5">
                      <span className="text-xs font-mono text-slate-500 tabular-nums">
                        #{idx + 1}
                      </span>
                      <span className="font-mono text-base font-semibold text-white tabular-nums">
                        {item.question.text.replace('?', String(item.question.correctAnswer))}
                      </span>
                    </div>
                    {!item.isCorrect && (
                      <p className="mt-1 text-xs text-slate-400">
                        Jawabanmu: <span className="font-mono text-rose-400">{item.chosenAnswer}</span> · Aturan{' '}
                        <span className="font-mono text-amber-300">{item.question.signPattern}</span>
                      </p>
                    )}
                  </div>
                  <div className="shrink-0 flex items-center gap-1.5 text-xs font-semibold">
                    {item.isCorrect ? (
                      <span className="inline-flex items-center gap-1 text-emerald-400">
                        <CheckCircle2 className="w-4 h-4" />
                        Benar
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-rose-400">
                        <XCircle className="w-4 h-4" />
                        Salah
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
