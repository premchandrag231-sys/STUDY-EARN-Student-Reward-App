import { useEffect, useRef, useState } from 'react';
import { Clock, RotateCcw } from 'lucide-react';
import { MEMORY_PAIRS } from '../../data/seedData';
import { soundFx } from '../../lib/audio';
import type { Difficulty, Language } from '../../types';

interface CardItem {
  uid: string;
  pairId: string;
  symbol: string;
  label: string;
  flipped: boolean;
  matched: boolean;
}

interface MemoryGameProps {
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

function buildDeck(difficulty: Difficulty): CardItem[] {
  const pairCount = difficulty === 'easy' ? 4 : difficulty === 'medium' ? 6 : 8;
  const chosen = MEMORY_PAIRS.slice(0, pairCount);
  const deck: CardItem[] = [];
  chosen.forEach((item) => {
    deck.push({ uid: `${item.id}_a`, pairId: item.id, symbol: item.symbol, label: item.label, flipped: false, matched: false });
    deck.push({ uid: `${item.id}_b`, pairId: item.id, symbol: item.symbol, label: item.label, flipped: false, matched: false });
  });
  return deck.sort(() => Math.random() - 0.5);
}

export function MemoryGame({ difficulty, language, timeLimitSec, onComplete }: MemoryGameProps) {
  const [cards, setCards] = useState<CardItem[]>(() => buildDeck(difficulty));
  const [flippedUids, setFlippedUids] = useState<string[]>([]);
  const [moves, setMoves] = useState(0);
  const [timeLeft, setTimeLeft] = useState(timeLimitSec);
  const [locked, setLocked] = useState(false);
  const [finished, setFinished] = useState(false);
  const startRef = useRef(Date.now());

  const pairCount = cards.length / 2;
  const matchedPairs = cards.filter((c) => c.matched).length / 2;

  const finishRound = (matched: number, totalMoves: number) => {
    if (finished) return;
    setFinished(true);
    const durationSec = Math.max(1, Math.round((Date.now() - startRef.current) / 1000));
    const idealMoves = pairCount;
    const accuracy = totalMoves > 0 ? Math.min(100, Math.round((matched / Math.max(idealMoves, totalMoves)) * 100)) : 0;
    onComplete({
      score: matched * 15,
      maxScore: pairCount * 15,
      accuracy: matched === pairCount ? Math.max(50, accuracy) : accuracy,
      durationSec,
      questionsAnswered: matched,
    });
  };

  useEffect(() => {
    if (finished) return;
    const t = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(t);
          finishRound(matchedPairs, moves);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [finished, matchedPairs, moves]);

  const handleFlip = (uid: string) => {
    if (locked || finished) return;
    const card = cards.find((c) => c.uid === uid);
    if (!card || card.flipped || card.matched) return;

    soundFx.flip();
    const updated = cards.map((c) => (c.uid === uid ? { ...c, flipped: true } : c));
    const nextFlipped = [...flippedUids, uid];
    setCards(updated);
    setFlippedUids(nextFlipped);

    if (nextFlipped.length === 2) {
      setLocked(true);
      const nextMoves = moves + 1;
      setMoves(nextMoves);
      const [firstUid, secondUid] = nextFlipped;
      const first = updated.find((c) => c.uid === firstUid);
      const second = updated.find((c) => c.uid === secondUid);

      if (first && second && first.pairId === second.pairId) {
        soundFx.correct();
        const afterMatch = updated.map((c) =>
          c.pairId === first.pairId ? { ...c, matched: true, flipped: true } : c
        );
        window.setTimeout(() => {
          setCards(afterMatch);
          setFlippedUids([]);
          setLocked(false);
          const nowMatched = afterMatch.filter((c) => c.matched).length / 2;
          if (nowMatched === pairCount) {
            finishRound(nowMatched, nextMoves);
          }
        }, 280);
      } else {
        soundFx.wrong();
        window.setTimeout(() => {
          setCards((curr) =>
            curr.map((c) => (nextFlipped.includes(c.uid) ? { ...c, flipped: false } : c))
          );
          setFlippedUids([]);
          setLocked(false);
        }, 680);
      }
    }
  };

  const handleReset = () => {
    soundFx.click();
    setCards(buildDeck(difficulty));
    setFlippedUids([]);
    setMoves(0);
    setLocked(false);
    setTimeLeft(timeLimitSec);
    setFinished(false);
    startRef.current = Date.now();
  };

  const gridCols = difficulty === 'easy' ? 'grid-cols-4' : difficulty === 'medium' ? 'grid-cols-3 sm:grid-cols-4' : 'grid-cols-4';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
        <div className="flex items-center gap-3 text-slate-300 tabular-nums">
          <span className="font-semibold text-white">
            {language === 'hi' ? 'जोड़ियाँ:' : 'Pairs:'} {matchedPairs}/{pairCount}
          </span>
          <span aria-hidden="true">·</span>
          <span className="text-amber-300 font-semibold">
            {language === 'hi' ? 'चालें:' : 'Moves:'} {moves}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleReset}
            className="btn-3d-navy rounded-lg px-3 py-1.5 text-xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {language === 'hi' ? 'रीसेट' : 'Reset'}
          </button>
          <div className="flex items-center gap-1.5 font-mono text-sm font-bold tabular-nums px-3 py-1 rounded-lg bg-[#101836] border border-slate-700/60 text-slate-100">
            <Clock className="w-4 h-4" />
            {timeLeft}s
          </div>
        </div>
      </div>

      <div className={`grid ${gridCols} gap-3 max-w-xl mx-auto`}>
        {cards.map((card) => {
          const revealed = card.flipped || card.matched;
          return (
            <button
              key={card.uid}
              type="button"
              onClick={() => handleFlip(card.uid)}
              disabled={revealed || locked}
              aria-label={revealed ? card.label : language === 'hi' ? 'कार्ड पलटें' : 'Flip card'}
              className={`aspect-square min-h-[72px] rounded-2xl border flex flex-col items-center justify-center p-2 transition-transform duration-200 cursor-pointer active:scale-95 ${
                card.matched
                  ? 'bg-emerald-500/20 border-emerald-400/70 text-emerald-100'
                  : revealed
                    ? 'bg-gradient-to-br from-violet-700 to-indigo-700 border-violet-300/70 text-white shadow-lg'
                    : 'bg-[#172145] border-slate-700/80 hover:border-amber-400/60 text-violet-300/70'
              }`}
            >
              {revealed ? (
                <>
                  <span className="text-2xl sm:text-3xl leading-none">{card.symbol}</span>
                  <span className="text-[10px] sm:text-xs font-medium mt-1.5 text-center leading-tight truncate max-w-full">
                    {card.label.split(' / ')[language === 'hi' ? 0 : 1]}
                  </span>
                </>
              ) : (
                <span className="text-xl font-bold text-slate-500">?</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
