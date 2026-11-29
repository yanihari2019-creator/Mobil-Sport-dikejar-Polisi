import { useState } from 'react';
import { ArrowLeft, Play } from 'lucide-react';
import { getSignRuleInfo } from '../utils/mathGenerator';

interface MaterialPanelProps {
  onBack: () => void;
  onStartPractice: () => void;
}

const SIGN_RULES = [
  {
    pattern: '(+) × (+) = (+)',
    label: 'Positif × Positif',
    resultText: 'Hasil Positif',
    example: '6 × 5 = 30',
    note: 'Tanda sama menghasilkan nilai positif.',
  },
  {
    pattern: '(-) × (-) = (+)',
    label: 'Negatif × Negatif',
    resultText: 'Hasil Positif',
    example: '(-6) × (-5) = 30',
    note: 'Dua tanda negatif yang dikalikan saling meniadakan sehingga menjadi positif.',
  },
  {
    pattern: '(+) × (-) = (-)',
    label: 'Positif × Negatif',
    resultText: 'Hasil Negatif',
    example: '6 × (-5) = -30',
    note: 'Tanda berbeda menghasilkan nilai negatif.',
  },
  {
    pattern: '(-) × (+) = (-)',
    label: 'Negatif × Positif',
    resultText: 'Hasil Negatif',
    example: '(-6) × 5 = -30',
    note: 'Urutan faktor tidak mengubah tanda; tetap berbeda tanda sehingga negatif.',
  },
];

export function MaterialPanel({ onBack, onStartPractice }: MaterialPanelProps) {
  const [signA, setSignA] = useState<1 | -1>(-1);
  const [signB, setSignB] = useState<1 | -1>(1);
  const [magA, setMagA] = useState(6);
  const [magB, setMagB] = useState(4);

  const valA = signA * magA;
  const valB = signB * magB;
  const product = valA * valB;
  const rule = getSignRuleInfo(valA, valB);

  const formatVal = (n: number) => (n < 0 ? `(${n})` : `${n}`);

  return (
    <section className="mx-auto w-full max-w-5xl px-6 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-slate-800">
        <div>
          <p className="text-xs font-medium text-amber-400">Materi Inti · Matematika SMP / SD Akhir</p>
          <h1 className="mt-1 text-3xl sm:text-4xl font-bold tracking-tight text-white">
            Aturan Perkalian Bilangan Bulat
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-700 text-sm font-medium text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Kembali
          </button>
          <button
            type="button"
            onClick={onStartPractice}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Play className="w-4 h-4" />
            Langsung Latihan
          </button>
        </div>
      </div>

      {/* Interactive Sign Simulator */}
      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-7 rounded-2xl bg-slate-900 border border-slate-800 p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-lg font-semibold text-white">Simulator Tanda Interaktif</h2>
            <p className="mt-1 text-sm text-slate-400">
              Ubah tanda dan besar kedua bilangan di bawah ini untuk melihat perubahan tanda hasil perkalian secara langsung.
            </p>

            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-5">
              {/* Factor A */}
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-300">
                  <span className="font-medium">Bilangan Pertama</span>
                  <span className="font-mono font-semibold text-white tabular-nums">{valA}</span>
                </div>
                <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-slate-950 border border-slate-800">
                  <button
                    type="button"
                    onClick={() => setSignA(1)}
                    className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      signA === 1
                        ? 'bg-emerald-600 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Positif (+)
                  </button>
                  <button
                    type="button"
                    onClick={() => setSignA(-1)}
                    className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      signA === -1
                        ? 'bg-rose-600 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Negatif (-)
                  </button>
                </div>
                <input
                  type="range"
                  min={1}
                  max={15}
                  value={magA}
                  onChange={(e) => setMagA(Number(e.target.value))}
                  aria-label="Nilai bilangan pertama"
                  className="w-full accent-amber-400 cursor-pointer"
                />
              </div>

              {/* Factor B */}
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-300">
                  <span className="font-medium">Bilangan Kedua</span>
                  <span className="font-mono font-semibold text-white tabular-nums">{valB}</span>
                </div>
                <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-slate-950 border border-slate-800">
                  <button
                    type="button"
                    onClick={() => setSignB(1)}
                    className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      signB === 1
                        ? 'bg-emerald-600 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Positif (+)
                  </button>
                  <button
                    type="button"
                    onClick={() => setSignB(-1)}
                    className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      signB === -1
                        ? 'bg-rose-600 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Negatif (-)
                  </button>
                </div>
                <input
                  type="range"
                  min={1}
                  max={15}
                  value={magB}
                  onChange={(e) => setMagB(Number(e.target.value))}
                  aria-label="Nilai bilangan kedua"
                  className="w-full accent-amber-400 cursor-pointer"
                />
              </div>
            </div>
          </div>

          <div className="mt-6 pt-6 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="font-mono text-2xl sm:text-3xl font-bold text-white tabular-nums">
              {formatVal(valA)} × {formatVal(valB)} ={' '}
              <span className={product >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                {product}
              </span>
            </div>
            <div className="text-xs font-mono text-amber-300">{rule.signPattern}</div>
          </div>
          <p className="mt-2 text-sm text-slate-400">{rule.ruleExplanation}</p>
        </div>

        {/* Summary Key Takeaways */}
        <div className="lg:col-span-5 rounded-2xl bg-slate-900 border border-slate-800 p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-lg font-semibold text-white">Rumus Cepat Diingat</h2>
            <p className="mt-1 text-sm text-slate-400">
              Cukup hafalkan dua prinsip utama ini saat menjawab soal di jalan raya:
            </p>
            <div className="mt-5 space-y-4">
              <div className="pb-4 border-b border-slate-800">
                <div className="text-sm font-semibold text-emerald-400">
                  1. Tanda Sama → Hasil Positif (+)
                </div>
                <p className="mt-1 text-sm text-slate-300 leading-relaxed">
                  Jika keduanya positif atau keduanya negatif, hasil perkaliannya selalu positif.
                </p>
              </div>
              <div>
                <div className="text-sm font-semibold text-rose-400">
                  2. Tanda Berbeda → Hasil Negatif (-)
                </div>
                <p className="mt-1 text-sm text-slate-300 leading-relaxed">
                  Jika satu bilangan positif dan satunya negatif, hasil perkaliannya selalu negatif.
                </p>
              </div>
            </div>
          </div>
          <p className="mt-6 text-xs text-slate-400 leading-relaxed">
            Di dalam game, setiap jawaban benar memberi tambahan kecepatan +32 km/jam sehingga mobil sport melesat menjauh dari mobil polisi.
          </p>
        </div>
      </div>

      {/* 4-Card Reference Table */}
      <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {SIGN_RULES.map((item) => (
          <div
            key={item.pattern}
            className="rounded-xl bg-slate-900 border border-slate-800 p-5 flex flex-col justify-between"
          >
            <div>
              <div className="text-xs text-slate-400">{item.label}</div>
              <div className="mt-2 font-mono text-lg font-bold text-amber-300">{item.pattern}</div>
              <p className="mt-2 text-xs text-slate-400 leading-relaxed">{item.note}</p>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-800 font-mono text-sm font-semibold text-white tabular-nums">
              {item.example}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
