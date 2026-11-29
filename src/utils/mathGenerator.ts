import type { DifficultyLevel, LevelConfig, MathQuestion } from '../types/game';

export const LEVEL_CONFIGS: Record<DifficultyLevel, LevelConfig> = {
  MUDAH: {
    id: 'MUDAH',
    title: 'Mudah',
    tierLabel: 'Tingkat 1 · Dasar',
    stars: 1,
    rangeSummary: 'Bilangan bulat positif (1 sampai 10)',
    pedagogyNote: 'Melatih kelancaran perkalian dasar positif dengan ritme kejaran yang ramah.',
    sampleEquation: '7 × 8 = ?',
    initialSpeed: 95,
    targetDistance: 5000,
    boxIntervalSeconds: 2.8,
  },
  SEDANG: {
    id: 'SEDANG',
    title: 'Sedang',
    tierLabel: 'Tingkat 2 · Menengah',
    stars: 2,
    rangeSummary: 'Campuran positif & negatif (-10 sampai 10)',
    pedagogyNote: 'Menguji ketelitian aturan tanda positif dan negatif pada perkalian bilangan bulat.',
    sampleEquation: '(-6) × 4 = ?',
    initialSpeed: 90,
    targetDistance: 5000,
    boxIntervalSeconds: 2.5,
  },
  SULIT: {
    id: 'SULIT',
    title: 'Sulit',
    tierLabel: 'Tingkat 3 · Tantangan',
    stars: 3,
    rangeSummary: 'Campuran bilangan besar (-20 sampai 20)',
    pedagogyNote: 'Melatih perhitungan cepat perkalian bilangan bulat bernilai besar di bawah tekanan.',
    sampleEquation: '(-14) × (-12) = ?',
    initialSpeed: 88,
    targetDistance: 5000,
    boxIntervalSeconds: 2.3,
  },
};

export function getSignRuleInfo(num1: number, num2: number): {
  signPattern: string;
  ruleExplanation: string;
} {
  const s1 = num1 >= 0 ? '(+)' : '(-)';
  const s2 = num2 >= 0 ? '(+)' : '(-)';
  const resultPositive = num1 * num2 >= 0;
  const sRes = resultPositive ? '(+)' : '(-)';

  if (num1 > 0 && num2 > 0) {
    return {
      signPattern: `${s1} × ${s2} = ${sRes}`,
      ruleExplanation: 'Positif dikali positif selalu menghasilkan bilangan positif.',
    };
  }
  if (num1 < 0 && num2 < 0) {
    return {
      signPattern: `${s1} × ${s2} = ${sRes}`,
      ruleExplanation: 'Dua bilangan bertanda sama (negatif × negatif) menghasilkan bilangan positif.',
    };
  }
  return {
    signPattern: `${s1} × ${s2} = ${sRes}`,
    ruleExplanation: 'Dua bilangan berbeda tanda (positif × negatif atau sebaliknya) menghasilkan bilangan negatif.',
  };
}

function randomNonZeroInt(min: number, max: number, minAbs = 1): number {
  let value = 0;
  while (value === 0 || Math.abs(value) < minAbs) {
    value = Math.floor(Math.random() * (max - min + 1)) + min;
  }
  return value;
}

export function generateQuestion(level: DifficultyLevel): MathQuestion {
  let num1: number;
  let num2: number;

  if (level === 'MUDAH') {
    num1 = randomNonZeroInt(1, 10, 1);
    num2 = randomNonZeroInt(1, 10, 1);
  } else if (level === 'SEDANG') {
    num1 = randomNonZeroInt(-10, 10, 1);
    num2 = randomNonZeroInt(-10, 10, 1);
    // Ensure most medium questions actively practice negative sign rules
    if (num1 > 0 && num2 > 0 && Math.random() < 0.75) {
      if (Math.random() < 0.5) {
        num1 = -num1;
      } else {
        num2 = -num2;
      }
    }
  } else {
    num1 = randomNonZeroInt(-20, 20, 5);
    num2 = randomNonZeroInt(-20, 20, 5);
    if (num1 > 0 && num2 > 0 && Math.random() < 0.8) {
      const mode = Math.random();
      if (mode < 0.4) num1 = -num1;
      else if (mode < 0.8) num2 = -num2;
      else {
        num1 = -num1;
        num2 = -num2;
      }
    }
  }

  const correctAnswer = num1 * num2;
  const optionsSet = new Set<number>([correctAnswer]);

  // Plausible pedagogical distractors: flipped sign, off-by-one factor, or close offset
  const candidatePool: number[] = [];
  if (level !== 'MUDAH') {
    candidatePool.push(-correctAnswer);
  }
  candidatePool.push(
    (num1 + 1) * num2,
    (num1 - 1) * num2,
    num1 * (num2 + 1),
    num1 * (num2 - 1),
    correctAnswer + 2,
    correctAnswer - 2,
    correctAnswer + 4,
    correctAnswer - 4,
    correctAnswer + 10,
    correctAnswer - 10
  );

  // Shuffle candidate pool
  for (let i = candidatePool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [candidatePool[i], candidatePool[j]] = [candidatePool[j], candidatePool[i]];
  }

  // Always include sign-flipped distractor on Sedang/Sulit if non-zero
  if (level !== 'MUDAH' && -correctAnswer !== correctAnswer) {
    optionsSet.add(-correctAnswer);
  }

  for (const candidate of candidatePool) {
    if (optionsSet.size >= 4) break;
    if (candidate === correctAnswer) continue;
    if (level === 'MUDAH' && candidate <= 0) continue;
    optionsSet.add(candidate);
  }

  let fallbackOffset = 1;
  while (optionsSet.size < 4) {
    const next = correctAnswer + fallbackOffset;
    if (level !== 'MUDAH' || next > 0) {
      optionsSet.add(next);
    }
    fallbackOffset = fallbackOffset > 0 ? -fallbackOffset : -fallbackOffset + 1;
  }

  const options = Array.from(optionsSet);
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }

  const formatFactor = (n: number) => (n < 0 ? `(${n})` : `${n}`);
  const { signPattern, ruleExplanation } = getSignRuleInfo(num1, num2);

  return {
    num1,
    num2,
    correctAnswer,
    options,
    text: `${formatFactor(num1)} × ${formatFactor(num2)} = ?`,
    signPattern,
    ruleExplanation,
  };
}
