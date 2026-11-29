import { useEffect, useState } from 'react';
import { CheckCircle2, HelpCircle, XCircle } from 'lucide-react';
import type { DifficultyLevel, MathQuestion } from '../types/game';
import { LEVEL_CONFIGS } from '../utils/mathGenerator';

interface QuestionModalProps {
  question: MathQuestion;
  level: DifficultyLevel;
  questionNumber: number;
  onSubmitAnswer: (chosenAnswer: number, isCorrect: boolean) => void;
}

export function QuestionModal({
  question,
  level,
  questionNumber,
  onSubmitAnswer,
}: QuestionModalProps) {
  const [selected, setSelected] = useState<number | null>(null);
  const [showSignHint, setShowSignHint] = useState(false);

  const isLocked = selected !== null;
  const isCorrect = selected === question.correctAnswer;

  const handleSelect = (option: number) => {
    if (isLocked) return;
    setSelected(option);
    const correct = option === question.correctAnswer;
    window.setTimeout(() => {
      onSubmitAnswer(option, correct);
    }, correct ? 700 : 1250);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isLocked) return;
      if (['1', '2', '3', '4'].includes(e.key)) {
        const idx = Number(e.key) - 1;
        if (question.options[idx] !== undefined) {
          e.preventDefault();
          handleSelect(question.options[idx]);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const levelInfo = LEVEL_CONFIGS[level];

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quiz-equation-title"
    >
      <div className="animate-modal-enter w-full max-w-lg rounded-2xl bg-slate-900 border border-slate-700/80 shadow-2xl p-6 sm:p-8">
        <div className="flex items-center justify-between gap-4 text-xs text-slate-400">
          <span>
            Soal #{questionNumber} · Level {levelInfo.title}
          </span>
          <button
            type="button"
            onClick={() => setShowSignHint((prev) => !prev)}
            className="inline-flex items-center gap-1.5 text-amber-400 hover:text-amber-300 font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            {showSignHint ? 'Tutup Bantuan' : 'Aturan Tanda'}
          </button>
        </div>

        <h2
          id="quiz-equation-title"
          className="mt-4 text-center font-mono text-4xl sm:text-5xl font-bold tracking-tight text-white tabular-nums"
        >
          {question.text}
        </h2>
        <p className="mt-2 text-center text-sm text-slate-400">
          Pilih hasil perkalian yang tepat untuk memacu nitro mobil sport.
        </p>

        {showSignHint && (
          <div className="mt-4 rounded-xl bg-slate-800/80 border border-slate-700 p-3.5 text-xs text-slate-200">
            <div className="font-semibold text-amber-300 mb-1.5">Ingat Aturan Tanda Perkalian:</div>
            <div className="grid grid-cols-2 gap-1.5 font-mono text-slate-300">
              <span>(+) × (+) = (+)</span>
              <span>(-) × (-) = (+)</span>
              <span>(+) × (-) = (-)</span>
              <span>(-) × (+) = (-)</span>
            </div>
          </div>
        )}

        <div className="mt-6 grid grid-cols-2 gap-3.5">
          {question.options.map((opt, idx) => {
            let btnStyle =
              'bg-slate-800 hover:bg-slate-700/90 border-slate-700 text-white hover:border-amber-400/70';

            if (isLocked) {
              if (opt === question.correctAnswer) {
                btnStyle = 'bg-emerald-600/25 border-emerald-400 text-emerald-200';
              } else if (opt === selected && !isCorrect) {
                btnStyle = 'bg-rose-600/25 border-rose-400 text-rose-200';
              } else {
                btnStyle = 'bg-slate-800/40 border-slate-800 text-slate-500';
              }
            }

            return (
              <button
                key={`${opt}-${idx}`}
                type="button"
                disabled={isLocked}
                onClick={() => handleSelect(opt)}
                className={`relative flex items-center justify-center min-h-[64px] rounded-xl border px-4 py-3 font-mono text-2xl sm:text-3xl font-bold tabular-nums transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 cursor-pointer disabled:cursor-default ${btnStyle}`}
              >
                <span className="absolute top-2 left-3 text-[11px] font-sans font-medium text-slate-400">
                  {idx + 1}
                </span>
                {opt}
              </button>
            );
          })}
        </div>

        <div className="mt-5 min-h-[52px] flex items-center justify-center">
          {isLocked ? (
            isCorrect ? (
              <div className="flex items-center gap-2.5 text-sm font-semibold text-emerald-300">
                <CheckCircle2 className="w-5 h-5 shrink-0" />
                <span>Benar! Kecepatan +32 km/jam dan polisi menjauh.</span>
              </div>
            ) : (
              <div className="text-center space-y-1">
                <div className="flex items-center justify-center gap-2 text-sm font-semibold text-rose-300">
                  <XCircle className="w-5 h-5 shrink-0" />
                  <span>
                    Kurang tepat. Jawaban benar:{' '}
                    <span className="font-mono text-white">{question.correctAnswer}</span>
                  </span>
                </div>
                <p className="text-xs text-slate-400">
                  Aturan {question.signPattern} — {question.ruleExplanation}
                </p>
              </div>
            )
          ) : (
            <p className="text-xs text-slate-500">
              Tips: Kamu juga bisa menekan tombol angka 1–4 pada keyboard.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
