import { ArrowLeft, Flag, Gauge, Keyboard, Package, Play, ShieldAlert } from 'lucide-react';

interface HelpPanelProps {
  onBack: () => void;
  onStartGame: () => void;
}

const STEPS = [
  {
    number: '01',
    icon: Keyboard,
    title: 'Kendalikan Mobil Sport Merah',
    description:
      'Pindah antar 3 lajur jalan raya menggunakan tombol Panah Kiri / Kanan (atau tombol A / D) di komputer, serta tombol sentuh Kiri / Kanan di layar ponsel atau tablet.',
  },
  {
    number: '02',
    icon: Package,
    title: 'Ambil Kotak Misteri Kuning (?)',
    description:
      'Kotak misteri akan muncul secara acak di jalan. Arahkan mobilmu menabrak kotak tersebut untuk membuka tantangan soal perkalian bilangan bulat.',
  },
  {
    number: '03',
    icon: Gauge,
    title: 'Jawab Cepat & Tepat untuk Nitro',
    description:
      'Jawaban benar menambah kecepatan +32 km/jam, menambah skor, dan mendorong mobil polisi menjauh. Jawaban salah memperlambat mobil -38 km/jam sehingga polisi mendekat.',
  },
  {
    number: '04',
    icon: Flag,
    title: 'Capai Garis Finis 5.000 Meter',
    description:
      'Pertahankan kecepatan di atas 105 km/jam agar polisi tidak menyusul. Kamu menang jika mencapai jarak 5.000 m, dan kalah jika mobil polisi berhasil menangkapmu.',
  },
];

export function HelpPanel({ onBack, onStartGame }: HelpPanelProps) {
  return (
    <section className="mx-auto w-full max-w-5xl px-6 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-slate-800">
        <div>
          <p className="text-xs font-medium text-amber-400">Alur Permainan · Panduan Singkat</p>
          <h1 className="mt-1 text-3xl sm:text-4xl font-bold tracking-tight text-white">
            Petunjuk Bermain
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
            onClick={onStartGame}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Play className="w-4 h-4" />
            Pilih Level
          </button>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
        {STEPS.map((step) => {
          const Icon = step.icon;
          return (
            <div
              key={step.number}
              className="rounded-2xl bg-slate-900 border border-slate-800 p-6 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold text-amber-400">
                    Langkah {step.number}
                  </span>
                  <Icon className="w-5 h-5 text-slate-400" />
                </div>
                <h2 className="mt-3 text-xl font-semibold text-white">{step.title}</h2>
                <p className="mt-2 text-sm text-slate-300 leading-relaxed">{step.description}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-8 rounded-2xl bg-slate-900 border border-slate-800 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <ShieldAlert className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
          <div>
            <h3 className="text-base font-semibold text-white">Pintasan Keyboard Selama Bermain</h3>
            <p className="mt-1 text-sm text-slate-400">
              Gunakan <span className="font-mono text-slate-200">← / →</span> atau{' '}
              <span className="font-mono text-slate-200">A / D</span> untuk pindah lajur,{' '}
              <span className="font-mono text-slate-200">1–4</span> untuk memilih jawaban soal, dan{' '}
              <span className="font-mono text-slate-200">Spasi / P</span> untuk menjeda permainan.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
