import { useEffect, useMemo, useRef, useState } from 'react';
import { Clock, RotateCcw } from 'lucide-react';
import { TYPING_PASSAGES } from '../../data/seedData';
import { soundFx } from '../../lib/audio';
import type { Difficulty, Language } from '../../types';

interface TypingGameProps {
  difficulty: Difficulty;
  language: Language;
  timeLimitSec: number;
  onComplete: (summary: {
    score: number;
    maxScore: number;
    accuracy: number;
    durationSec: number;
    wpm: number;
    questionsAnswered: number;
  }) => void;
}

export function TypingGame({ difficulty, language, timeLimitSec, onComplete }: TypingGameProps) {
  const passage = useMemo(() => {
    const idx = difficulty === 'easy' ? 0 : difficulty === 'medium' ? 1 : 2;
    return TYPING_PASSAGES[idx % TYPING_PASSAGES.length];
  }, [difficulty]);

  const [typed, setTyped] = useState('');
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState(timeLimitSec);
  const [finished, setFinished] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const target = passage.text;

  const computeStats = (val: string, startMs: number | null) => {
    let correctChars = 0;
    for (let i = 0; i < val.length; i++) {
      if (val[i] === target[i]) correctChars++;
    }
    const accuracy = val.length > 0 ? Math.round((correctChars / val.length) * 100) : 100;
    const elapsedSec = startMs ? Math.max(1, (Date.now() - startMs) / 1000) : 1;
    const wpm = Math.round((correctChars / 5) / (elapsedSec / 60));
    return { correctChars, accuracy, wpm, elapsedSec: Math.round(elapsedSec) };
  };

  const finishRound = (val: string) => {
    if (finished) return;
    setFinished(true);
    const { correctChars, accuracy, wpm, elapsedSec } = computeStats(val, startedAt);
    onComplete({
      score: Math.min(100, Math.round((correctChars / target.length) * 100)),
      maxScore: 100,
      accuracy,
      durationSec: Math.max(1, elapsedSec),
      wpm,
      questionsAnswered: 1,
    });
  };

  useEffect(() => {
    if (!startedAt || finished) return;
    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          finishRound(typed);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [startedAt, finished, typed]);

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    if (finished) return;
    const val = e.target.value;
    if (!startedAt && val.length > 0) {
      setStartedAt(Date.now());
    }
    setTyped(val);
    if (val.length >= target.length) {
      finishRound(val);
    }
  };

  const handleReset = () => {
    soundFx.click();
    setTyped('');
    setStartedAt(null);
    setTimeLeft(timeLimitSec);
    setFinished(false);
    inputRef.current?.focus();
  };

  const stats = computeStats(typed, startedAt);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-3 gap-3 text-center">
        <div className="rounded-xl bg-[#0D142E] border border-slate-700/60 p-3">
          <p className="text-xs text-slate-400">WPM</p>
          <p className="text-2xl font-bold font-mono text-amber-300 tabular-nums">{startedAt ? stats.wpm : 0}</p>
        </div>
        <div className="rounded-xl bg-[#0D142E] border border-slate-700/60 p-3">
          <p className="text-xs text-slate-400">{language === 'hi' ? 'सटीकता' : 'Accuracy'}</p>
          <p className="text-2xl font-bold font-mono text-emerald-300 tabular-nums">{stats.accuracy}%</p>
        </div>
        <div className="rounded-xl bg-[#0D142E] border border-slate-700/60 p-3">
          <p className="text-xs text-slate-400">{language === 'hi' ? 'शेष समय' : 'Time Left'}</p>
          <p className="text-2xl font-bold font-mono text-white tabular-nums flex items-center justify-center gap-1">
            <Clock className="w-4 h-4 text-violet-300" />
            {timeLeft}s
          </p>
        </div>
      </div>

      {/* Live Highlighted Passage */}
      <div className="rounded-2xl bg-[#0D142E] border border-slate-700/60 p-5 md:p-6">
        <p className="text-xs text-violet-300 font-medium mb-3">{passage.label}</p>
        <p className="font-mono text-base md:text-lg leading-relaxed tracking-wide select-none break-words">
          {target.split('').map((ch, i) => {
            let colorClass = 'text-slate-400';
            if (i < typed.length) {
              colorClass = typed[i] === ch ? 'text-emerald-300 bg-emerald-500/10' : 'text-rose-300 bg-rose-500/25 underline';
            } else if (i === typed.length) {
              colorClass = 'text-white bg-violet-600/60 rounded-sm';
            }
            return (
              <span key={i} className={colorClass}>
                {ch}
              </span>
            );
          })}
        </p>
      </div>

      <div className="space-y-3">
        <textarea
          ref={inputRef}
          rows={3}
          value={typed}
          onChange={handleChange}
          onPaste={(e) => e.preventDefault()}
          autoFocus
          placeholder={
            language === 'hi'
              ? 'ऊपर दिया गया वाक्य यहाँ टाइप करना शुरू करें (कॉपी-पेस्ट अक्षम है)...'
              : 'Start typing the passage above (paste disabled for fair play)...'
          }
          className="w-full rounded-xl bg-[#111936] border border-slate-600/70 focus:border-violet-400 focus:outline-none focus:ring-2 focus:ring-violet-500/30 p-4 font-mono text-sm md:text-base text-white placeholder:text-slate-500 resize-none"
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-slate-400 tabular-nums">
            {typed.length}/{target.length} {language === 'hi' ? 'अक्षर · पेस्ट सुरक्षा सक्रिय' : 'chars · anti-paste active'}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleReset}
              className="btn-3d-navy rounded-xl px-4 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {language === 'hi' ? 'फिर से शुरू' : 'Restart'}
            </button>
            <button
              type="button"
              onClick={() => finishRound(typed)}
              disabled={typed.length < 10}
              className="btn-3d-gold rounded-xl px-4 py-2 text-xs cursor-pointer disabled:opacity-40"
            >
              {language === 'hi' ? 'समाप्त करें' : 'Finish Early'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
