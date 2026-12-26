import { useEffect, useMemo, useRef, useState } from 'react';
import { Clock, HelpCircle, Check, Delete } from 'lucide-react';
import { WORD_PUZZLE_ITEMS } from '../../data/seedData';
import { soundFx } from '../../lib/audio';
import type { Difficulty, Language } from '../../types';

interface WordPuzzleGameProps {
  difficulty: Difficulty;
  language: Language;
  timeLimitSec: number;
  onComplete: (summary: {
    score: number;
    maxScore: number;
    accuracy: number;
    durationSec: number;
    questionsAnswered: number;
  }) => void;
}

function scrambleWord(word: string): string[] {
  const letters = word.split('');
  for (let i = letters.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [letters[i], letters[j]] = [letters[j], letters[i]];
  }
  if (letters.join('') === word && letters.length > 1) {
    [letters[0], letters[1]] = [letters[1], letters[0]];
  }
  return letters;
}

export function WordPuzzleGame({ difficulty, language, timeLimitSec, onComplete }: WordPuzzleGameProps) {
  const puzzles = useMemo(() => {
    const count = difficulty === 'easy' ? 4 : difficulty === 'medium' ? 5 : 6;
    return [...WORD_PUZZLE_ITEMS].sort(() => Math.random() - 0.5).slice(0, count);
  }, [difficulty]);

  const [idx, setIdx] = useState(0);
  const [tiles, setTiles] = useState<{ id: number; ch: string; used: boolean }[]>([]);
  const [picked, setPicked] = useState<{ id: number; ch: string }[]>([]);
  const [hintTier, setHintTier] = useState(0);
  const [feedback, setFeedback] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [solved, setSolved] = useState(0);
  const [timeLeft, setTimeLeft] = useState(timeLimitSec);
  const [finished, setFinished] = useState(false);
  const startRef = useRef(Date.now());

  const current = puzzles[idx];

  useEffect(() => {
    if (!current) return;
    setTiles(scrambleWord(current.word).map((ch, i) => ({ id: i, ch, used: false })));
    setPicked([]);
    setHintTier(0);
    setFeedback('idle');
  }, [current]);

  const finishRound = (finalSolved: number) => {
    if (finished) return;
    setFinished(true);
    const durationSec = Math.max(1, Math.round((Date.now() - startRef.current) / 1000));
    const accuracy = puzzles.length > 0 ? Math.round((finalSolved / puzzles.length) * 100) : 0;
    onComplete({
      score: finalSolved * 15,
      maxScore: puzzles.length * 15,
      accuracy,
      durationSec,
      questionsAnswered: finalSolved,
    });
  };

  useEffect(() => {
    if (finished) return;
    const t = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(t);
          finishRound(solved);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [finished, solved]);

  if (!current) return null;

  const pickTile = (tileId: number) => {
    if (feedback === 'correct' || finished) return;
    const tile = tiles.find((t) => t.id === tileId);
    if (!tile || tile.used) return;
    soundFx.click();
    setTiles((curr) => curr.map((t) => (t.id === tileId ? { ...t, used: true } : t)));
    setPicked((curr) => [...curr, { id: tile.id, ch: tile.ch }]);
    setFeedback('idle');
  };

  const removeLast = () => {
    if (picked.length === 0 || feedback === 'correct') return;
    const last = picked[picked.length - 1];
    setPicked((curr) => curr.slice(0, -1));
    setTiles((curr) => curr.map((t) => (t.id === last.id ? { ...t, used: false } : t)));
    setFeedback('idle');
  };

  const clearAll = () => {
    if (feedback === 'correct') return;
    setPicked([]);
    setTiles((curr) => curr.map((t) => ({ ...t, used: false })));
    setFeedback('idle');
  };

  const checkWord = () => {
    const attempt = picked.map((p) => p.ch).join('');
    if (attempt === current.word) {
      soundFx.correct();
      setFeedback('correct');
      const nextSolved = solved + 1;
      setSolved(nextSolved);
      window.setTimeout(() => {
        if (idx + 1 >= puzzles.length) {
          finishRound(nextSolved);
        } else {
          setIdx((i) => i + 1);
        }
      }, 750);
    } else {
      soundFx.wrong();
      setFeedback('wrong');
    }
  };

  const skipWord = () => {
    if (idx + 1 >= puzzles.length) {
      finishRound(solved);
    } else {
      setIdx((i) => i + 1);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
        <div className="flex items-center gap-3 text-slate-300 tabular-nums">
          <span className="font-semibold text-white">
            {language === 'hi' ? 'पहेली' : 'Puzzle'} {idx + 1}/{puzzles.length}
          </span>
          <span aria-hidden="true">·</span>
          <span className="text-amber-300 font-semibold">
            {language === 'hi' ? 'हल:' : 'Solved:'} {solved}
          </span>
        </div>
        <div className="flex items-center gap-1.5 font-mono text-sm font-bold tabular-nums px-3 py-1 rounded-lg bg-[#101836] border border-slate-700/60 text-slate-100">
          <Clock className="w-4 h-4" />
          {timeLeft}s
        </div>
      </div>

      <div className="rounded-2xl bg-[#0D142E] border border-slate-700/50 p-5 md:p-7 space-y-6">
        <div className="text-center space-y-2">
          <p className="text-xs font-medium text-violet-300">{current.category}</p>
          <p className="text-lg font-semibold text-white">
            {language === 'hi' ? current.clueHi : current.clueEn}
          </p>
          {hintTier >= 1 && (
            <p className="text-xs text-amber-300">
              {language === 'hi'
                ? `संकेत 1: पहला अक्षर "${current.word[0]}" है`
                : `Hint 1: Starts with "${current.word[0]}"`}
            </p>
          )}
          {hintTier >= 2 && (
            <p className="text-xs text-emerald-300">
              {language === 'hi'
                ? `संकेत 2: शब्द की शुरुआत "${current.word.slice(0, 2)}" से और अंतिम अक्षर "${current.word.slice(-1)}" है।`
                : `Hint 2: Starts "${current.word.slice(0, 2)}" and ends with "${current.word.slice(-1)}".`}
            </p>
          )}
        </div>

        {/* Answer Slots */}
        <div className="flex flex-wrap justify-center gap-2">
          {current.word.split('').map((_, slotIdx) => {
            const ch = picked[slotIdx]?.ch ?? '';
            return (
              <div
                key={slotIdx}
                className={`w-11 h-12 sm:w-12 sm:h-14 rounded-xl border-2 flex items-center justify-center text-xl font-bold font-mono transition-colors ${
                  feedback === 'correct'
                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                    : feedback === 'wrong'
                      ? 'bg-rose-500/15 border-rose-400 text-rose-200'
                      : ch
                        ? 'bg-violet-600/25 border-violet-400 text-white'
                        : 'bg-[#121a38] border-slate-700 text-slate-600'
                }`}
              >
                {ch}
              </div>
            );
          })}
        </div>

        {/* Letter Tiles */}
        <div className="flex flex-wrap justify-center gap-2.5">
          {tiles.map((tile) => (
            <button
              key={tile.id}
              type="button"
              onClick={() => pickTile(tile.id)}
              disabled={tile.used || feedback === 'correct'}
              className={`min-w-[46px] min-h-[46px] rounded-xl font-mono text-lg font-bold transition-all cursor-pointer ${
                tile.used
                  ? 'bg-slate-900/60 text-slate-700 border border-slate-800 cursor-default'
                  : 'btn-3d-navy text-white hover:border-amber-400'
              }`}
            >
              {tile.ch}
            </button>
          ))}
        </div>

        {/* Controls */}
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          <button
            type="button"
            onClick={removeLast}
            disabled={picked.length === 0 || feedback === 'correct'}
            className="btn-3d-navy rounded-xl px-4 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
          >
            <Delete className="w-4 h-4" />
            {language === 'hi' ? 'मिटाएं' : 'Backspace'}
          </button>
          <button
            type="button"
            onClick={clearAll}
            disabled={picked.length === 0 || feedback === 'correct'}
            className="btn-3d-navy rounded-xl px-4 py-2 text-xs cursor-pointer disabled:opacity-40"
          >
            {language === 'hi' ? 'साफ़ करें' : 'Clear'}
          </button>
          <button
            type="button"
            onClick={() => {
              soundFx.click();
              setHintTier((h) => Math.min(2, h + 1));
            }}
            className="btn-3d-violet rounded-xl px-4 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            <HelpCircle className="w-4 h-4" />
            {language === 'hi' ? 'संकेत' : 'Hint'}
          </button>
          <button
            type="button"
            onClick={checkWord}
            disabled={picked.length !== current.word.length || feedback === 'correct'}
            className="btn-3d-gold rounded-xl px-5 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
          >
            <Check className="w-4 h-4" />
            {language === 'hi' ? 'जाँचें' : 'Check Word'}
          </button>
          <button
            type="button"
            onClick={skipWord}
            className="text-xs text-slate-400 hover:text-white px-3 py-2 cursor-pointer"
          >
            {language === 'hi' ? 'छोड़ें' : 'Skip'}
          </button>
        </div>
      </div>
    </div>
  );
}
