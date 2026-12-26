import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, HelpCircle, XCircle, ArrowRight, Clock } from 'lucide-react';
import {
  BRAIN_PUZZLES,
  ENGLISH_VOCAB_ITEMS,
  HINDI_LEARNING_ITEMS,
} from '../../data/seedData';
import { soundFx } from '../../lib/audio';
import type { Difficulty, GameId, Language, QuizQuestion } from '../../types';

interface UnifiedQuestion {
  id: string;
  prompt: string;
  sublabel?: string;
  options: string[];
  correctIndex: number;
  explanation?: string;
  hint?: string;
}

function generateMathQuestions(difficulty: Difficulty, count: number): UnifiedQuestion[] {
  const list: UnifiedQuestion[] = [];
  for (let i = 0; i < count; i++) {
    const mode = i % 3;
    let prompt = '';
    let answer = 0;
    let explanation = '';

    if (difficulty === 'easy') {
      const a = 5 + Math.floor(Math.random() * 20);
      const b = 3 + Math.floor(Math.random() * 15);
      if (mode === 0) {
        prompt = `${a} + ${b} = ?`;
        answer = a + b;
        explanation = `${a} और ${b} का योग ${answer} होता है।`;
      } else if (mode === 1) {
        const hi = Math.max(a, b) + 4;
        const lo = Math.min(a, b);
        prompt = `${hi} − ${lo} = ?`;
        answer = hi - lo;
        explanation = `${hi} में से ${lo} घटाने पर ${answer} मिलता है।`;
      } else {
        const x = 2 + Math.floor(Math.random() * 9);
        const y = 2 + Math.floor(Math.random() * 9);
        prompt = `${x} × ${y} = ?`;
        answer = x * y;
        explanation = `${x} गुणा ${y} बराबर ${answer}।`;
      }
    } else if (difficulty === 'medium') {
      if (mode === 0) {
        const x = 6 + Math.floor(Math.random() * 12);
        const y = 5 + Math.floor(Math.random() * 9);
        prompt = `${x} × ${y} = ?`;
        answer = x * y;
        explanation = `${x} × ${y} = ${answer}.`;
      } else if (mode === 1) {
        const base = 6 + Math.floor(Math.random() * 10);
        prompt = `${base}² (${base} का वर्ग) = ?`;
        answer = base * base;
        explanation = `${base} × ${base} = ${answer}.`;
      } else {
        const pct = [10, 20, 25, 50][Math.floor(Math.random() * 4)];
        const val = (2 + Math.floor(Math.random() * 8)) * 20;
        prompt = `${val} का ${pct}% = ?`;
        answer = (val * pct) / 100;
        explanation = `(${val} × ${pct}) ÷ 100 = ${answer}.`;
      }
    } else {
      if (mode === 0) {
        const a = 4 + Math.floor(Math.random() * 9);
        const b = 3 + Math.floor(Math.random() * 7);
        const c = 2 + Math.floor(Math.random() * 12);
        prompt = `(${a} × ${b}) + ${c}² = ?`;
        answer = a * b + c * c;
        explanation = `${a * b} + ${c * c} = ${answer}.`;
      } else if (mode === 1) {
        const divisor = 4 + Math.floor(Math.random() * 8);
        const q = 7 + Math.floor(Math.random() * 12);
        const dividend = divisor * q;
        prompt = `${dividend} ÷ ${divisor} + 14 = ?`;
        answer = q + 14;
        explanation = `${dividend} ÷ ${divisor} = ${q}, और ${q} + 14 = ${answer}.`;
      } else {
        const x = 3 + Math.floor(Math.random() * 11);
        const rhs = 3 * x + 7;
        prompt = `यदि 3x + 7 = ${rhs}, तो x = ?`;
        answer = x;
        explanation = `3x = ${rhs - 7} ⇒ x = ${x}.`;
      }
    }

    const optsSet = new Set<number>([answer]);
    while (optsSet.size < 4) {
      const offset = (Math.floor(Math.random() * 9) + 1) * (Math.random() > 0.5 ? 1 : -1);
      const candidate = Math.max(0, answer + offset);
      optsSet.add(candidate);
    }
    const optsArr = Array.from(optsSet).sort(() => Math.random() - 0.5);
    list.push({
      id: `math_${i}_${Date.now()}`,
      prompt,
      sublabel: difficulty === 'easy' ? 'आसान गणित' : difficulty === 'medium' ? 'मध्यम गणित' : 'कठिन गणित',
      options: optsArr.map(String),
      correctIndex: optsArr.indexOf(answer),
      explanation,
    });
  }
  return list;
}

interface QuizLikeGameProps {
  gameId: Extract<GameId, 'gk' | 'brain' | 'math' | 'english' | 'hindi'>;
  difficulty: Difficulty;
  language: Language;
  timeLimitSec: number;
  quizQuestions: QuizQuestion[];
  onComplete: (summary: {
    score: number;
    maxScore: number;
    accuracy: number;
    durationSec: number;
    questionsAnswered: number;
    itemsLearned: number;
  }) => void;
}

export function QuizLikeGame({
  gameId,
  difficulty,
  language,
  timeLimitSec,
  quizQuestions,
  onComplete,
}: QuizLikeGameProps) {
  const startTimeRef = useRef<number>(Date.now());
  const [timeLeft, setTimeLeft] = useState(timeLimitSec);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [finished, setFinished] = useState(false);

  const questions = useMemo<UnifiedQuestion[]>(() => {
    const targetCount = difficulty === 'easy' ? 5 : difficulty === 'medium' ? 6 : 7;

    if (gameId === 'math') {
      return generateMathQuestions(difficulty, targetCount);
    }

    if (gameId === 'gk') {
      const sorted = [...quizQuestions].sort((a, b) => {
        const matchA = a.difficulty === difficulty ? 0 : 1;
        const matchB = b.difficulty === difficulty ? 0 : 1;
        return matchA - matchB;
      });
      return sorted.slice(0, Math.min(targetCount, sorted.length)).map((q) => ({
        id: q.id,
        prompt: language === 'hi' ? q.questionHi : q.questionEn,
        sublabel: q.category.toUpperCase(),
        options: language === 'hi' ? q.optionsHi : q.optionsEn,
        correctIndex: q.correctIndex,
        explanation: language === 'hi' ? q.explanationHi : q.explanationEn,
      }));
    }

    if (gameId === 'brain') {
      const shuffled = [...BRAIN_PUZZLES].sort((a, b) => {
        const mA = a.difficulty === difficulty ? 0 : 1;
        const mB = b.difficulty === difficulty ? 0 : 1;
        return mA - mB || Math.random() - 0.5;
      });
      return shuffled.slice(0, Math.min(targetCount, shuffled.length)).map((p) => ({
        id: p.id,
        prompt: language === 'hi' ? p.questionHi : p.questionEn,
        sublabel: language === 'hi' ? 'तर्क पहेली' : 'Logic Puzzle',
        options: p.options,
        correctIndex: p.correctIndex,
        hint: language === 'hi' ? p.hintHi : p.hintEn,
        explanation: language === 'hi' ? p.hintHi : p.hintEn,
      }));
    }

    if (gameId === 'english') {
      const pool = [...ENGLISH_VOCAB_ITEMS].sort(() => Math.random() - 0.5);
      return pool.slice(0, Math.min(targetCount, pool.length)).map((v) => ({
        id: v.id,
        prompt: `"${v.word}" (${v.pronunciation}) का सही अर्थ क्या है?`,
        sublabel: 'English Vocabulary',
        options: v.optionsHi,
        correctIndex: v.correctIndex,
        explanation: `${v.word} = ${v.meaningHi}. उदाहरण: ${v.exampleEn}`,
      }));
    }

    const pool = [...HINDI_LEARNING_ITEMS].sort(() => Math.random() - 0.5);
    return pool.slice(0, Math.min(targetCount, pool.length)).map((h) => ({
      id: h.id,
      prompt: h.question,
      sublabel: h.topic,
      options: h.options,
      correctIndex: h.correctIndex,
      explanation: h.explanation,
    }));
  }, [gameId, difficulty, language, quizQuestions]);

  const finishGame = (finalCorrect: number, answered: number) => {
    if (finished) return;
    setFinished(true);
    const durationSec = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
    const total = questions.length;
    const accuracy = total > 0 ? Math.round((finalCorrect / total) * 100) : 0;
    onComplete({
      score: finalCorrect * 10,
      maxScore: total * 10,
      accuracy,
      durationSec,
      questionsAnswered: answered,
      itemsLearned: gameId === 'english' ? finalCorrect + Math.floor(answered / 2) : finalCorrect,
    });
  };

  useEffect(() => {
    if (finished) return;
    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          finishGame(correctCount, index + (selected !== null ? 1 : 0));
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [finished, correctCount, index, selected]);

  const current = questions[index];
  if (!current) return null;

  const handleSelect = (optIdx: number) => {
    if (selected !== null || finished) return;
    setSelected(optIdx);
    const isRight = optIdx === current.correctIndex;
    if (isRight) {
      soundFx.correct();
      setCorrectCount((c) => c + 1);
    } else {
      soundFx.wrong();
    }
  };

  const handleNext = () => {
    if (selected === null) return;
    soundFx.click();
    if (index + 1 >= questions.length) {
      finishGame(correctCount, questions.length);
    } else {
      setIndex((i) => i + 1);
      setSelected(null);
      setShowHint(false);
    }
  };

  const progressPct = Math.round(((index + (selected !== null ? 1 : 0)) / questions.length) * 100);

  return (
    <div className="space-y-5">
      {/* HUD */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
        <div className="flex items-center gap-3 text-slate-300 tabular-nums">
          <span className="font-semibold text-white">
            {language === 'hi' ? 'प्रश्न' : 'Q'} {index + 1}/{questions.length}
          </span>
          <span aria-hidden="true">·</span>
          <span className="text-amber-300 font-semibold">
            {language === 'hi' ? 'स्कोर:' : 'Score:'} {correctCount * 10}
          </span>
        </div>

        <div
          className={`flex items-center gap-1.5 font-mono text-sm font-bold tabular-nums px-3 py-1 rounded-lg border ${
            timeLeft <= 15
              ? 'bg-rose-500/15 border-rose-500/40 text-rose-300'
              : 'bg-[#101836] border-slate-700/60 text-slate-100'
          }`}
        >
          <Clock className="w-4 h-4" />
          {timeLeft}s
        </div>
      </div>

      {/* Progress Bar */}
      <div className="w-full h-2 bg-slate-800/80 rounded-full overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-violet-500 to-amber-400 transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Question Stage */}
      <div className="rounded-2xl bg-[#0D142E] border border-slate-700/50 p-5 md:p-7 space-y-5">
        <div className="space-y-1.5">
          {current.sublabel && (
            <p className="text-xs font-medium text-violet-300">{current.sublabel}</p>
          )}
          <h3 className="text-xl md:text-2xl font-bold text-white leading-snug text-balance">
            {current.prompt}
          </h3>
        </div>

        {current.hint && selected === null && (
          <div>
            {showHint ? (
              <p className="text-sm text-amber-200 bg-amber-500/10 border border-amber-500/30 rounded-xl px-4 py-2.5">
                {language === 'hi' ? 'संकेत: ' : 'Hint: '}
                {current.hint}
              </p>
            ) : (
              <button
                type="button"
                onClick={() => {
                  soundFx.click();
                  setShowHint(true);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-300 hover:text-amber-200"
              >
                <HelpCircle className="w-4 h-4" />
                {language === 'hi' ? 'संकेत देखें' : 'Show Hint'}
              </button>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {current.options.map((opt, i) => {
            const isPicked = selected === i;
            const isCorrect = i === current.correctIndex;
            let stateStyle =
              'bg-[#172145] border-slate-700/70 text-slate-100 hover:border-violet-400/70 hover:bg-[#1e2a57]';

            if (selected !== null) {
              if (isCorrect) {
                stateStyle = 'bg-emerald-500/20 border-emerald-400 text-emerald-100';
              } else if (isPicked && !isCorrect) {
                stateStyle = 'bg-rose-500/20 border-rose-400 text-rose-100';
              } else {
                stateStyle = 'bg-[#121a38] border-slate-800 text-slate-400 opacity-70';
              }
            }

            return (
              <button
                key={`${current.id}_${i}`}
                type="button"
                onClick={() => handleSelect(i)}
                disabled={selected !== null}
                className={`min-h-[52px] w-full flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left text-sm md:text-base font-medium transition-all cursor-pointer disabled:cursor-default ${stateStyle}`}
              >
                <span className="flex items-center gap-3">
                  <span className="w-6 h-6 rounded-md bg-slate-900/60 flex items-center justify-center text-xs font-mono text-slate-300 shrink-0">
                    {String.fromCharCode(65 + i)}
                  </span>
                  <span>{opt}</span>
                </span>
                {selected !== null && isCorrect && (
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                )}
                {selected !== null && isPicked && !isCorrect && (
                  <XCircle className="w-5 h-5 text-rose-400 shrink-0" />
                )}
              </button>
            );
          })}
        </div>

        {selected !== null && (
          <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-slate-800">
            <div className="text-sm text-slate-300 leading-relaxed">
              <span
                className={`font-semibold mr-2 ${
                  selected === current.correctIndex ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {selected === current.correctIndex
                  ? language === 'hi'
                    ? 'शाबाश! बिल्कुल सही।'
                    : 'Great! Correct.'
                  : language === 'hi'
                    ? 'सही उत्तर ऊपर हरा चिह्नित है।'
                    : 'The correct answer is highlighted.'}
              </span>
              {current.explanation}
            </div>
            <button
              type="button"
              onClick={handleNext}
              className="btn-3d-gold rounded-xl px-5 py-2.5 text-sm inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {index + 1 >= questions.length
                ? language === 'hi'
                  ? 'परिणाम देखें'
                  : 'See Results'
                : language === 'hi'
                  ? 'अगला प्रश्न'
                  : 'Next Question'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
