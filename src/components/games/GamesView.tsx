import { useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Brain,
  Calculator,
  Grid3x3,
  Keyboard,
  Languages,
  Play,
  Puzzle,
  RotateCcw,
  ShieldCheck,
  Trophy,
  Clock,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ASSETS } from '../../data/seedData';
import { soundFx } from '../../lib/audio';
import type { Difficulty, GameConfig, GameId, RewardValidationOutcome } from '../../types';
import { GoldCoinIcon } from '../ui/CoinBadge';
import { SafeImage } from '../ui/SafeImage';
import { MemoryGame } from './MemoryGame';
import { QuizLikeGame } from './QuizLikeGame';
import { TypingGame } from './TypingGame';
import { WordPuzzleGame } from './WordPuzzleGame';

export function getGameIcon(id: GameId) {
  switch (id) {
    case 'brain':
      return Brain;
    case 'gk':
      return Trophy;
    case 'math':
      return Calculator;
    case 'english':
      return Languages;
    case 'hindi':
      return BookOpen;
    case 'memory':
      return Grid3x3;
    case 'word_puzzle':
      return Puzzle;
    case 'typing':
      return Keyboard;
  }
}

interface GamesViewProps {
  initialGameId?: GameId | null;
  onClearInitialGame?: () => void;
}

type Stage = 'hub' | 'intro' | 'playing' | 'result';

interface RoundSummary {
  score: number;
  maxScore: number;
  accuracy: number;
  durationSec: number;
  wpm?: number;
  outcome: RewardValidationOutcome;
}

export function GamesView({ initialGameId, onClearInitialGame }: GamesViewProps) {
  const { games, language, quizQuestions, recordGameResult } = useApp();
  const [filter, setFilter] = useState<'all' | 'quiz' | 'study' | 'puzzle' | 'skill'>('all');
  const [activeGame, setActiveGame] = useState<GameConfig | null>(() => {
    if (!initialGameId) return null;
    return games.find((g) => g.id === initialGameId && g.enabled) ?? null;
  });
  const [stage, setStage] = useState<Stage>(() => (initialGameId ? 'intro' : 'hub'));
  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  const [roundKey, setRoundKey] = useState(0);
  const [summary, setSummary] = useState<RoundSummary | null>(null);

  const enabledGames = games.filter((g) => g.enabled);
  const filteredGames = filter === 'all' ? enabledGames : enabledGames.filter((g) => g.category === filter);

  const openGame = (game: GameConfig) => {
    soundFx.click();
    setActiveGame(game);
    setDifficulty('easy');
    setSummary(null);
    setStage('intro');
  };

  const backToHub = () => {
    soundFx.click();
    setStage('hub');
    setActiveGame(null);
    setSummary(null);
    onClearInitialGame?.();
  };

  const startPlay = () => {
    soundFx.click();
    setRoundKey((k) => k + 1);
    setSummary(null);
    setStage('playing');
  };

  const handleComplete = (data: {
    score: number;
    maxScore: number;
    accuracy: number;
    durationSec: number;
    wpm?: number;
    questionsAnswered?: number;
    itemsLearned?: number;
  }) => {
    if (!activeGame) return;
    const outcome = recordGameResult({
      gameId: activeGame.id,
      difficulty,
      score: data.score,
      maxScore: data.maxScore,
      accuracy: data.accuracy,
      durationSec: data.durationSec,
      wpm: data.wpm,
      questionsAnswered: data.questionsAnswered,
      itemsLearned: data.itemsLearned,
    });
    setSummary({
      score: data.score,
      maxScore: data.maxScore,
      accuracy: data.accuracy,
      durationSec: data.durationSec,
      wpm: data.wpm,
      outcome,
    });
    setStage('result');
  };

  // Active Game Arena (Intro / Playing / Result)
  if (activeGame && stage !== 'hub') {
    const Icon = getGameIcon(activeGame.id);
    const multLabel = difficulty === 'easy' ? '1×' : difficulty === 'medium' ? '1.35×' : '1.75×';
    const maxEstReward = Math.round(activeGame.baseReward * (difficulty === 'easy' ? 1 : difficulty === 'medium' ? 1.35 : 1.75));

    return (
      <div className="space-y-6 animate-view-in max-w-4xl mx-auto">
        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={backToHub}
            className="btn-3d-navy rounded-xl px-4 py-2 text-sm inline-flex items-center gap-2 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            {language === 'hi' ? 'गेम्स हब' : 'Games Hub'}
          </button>
          <span className="text-xs text-slate-400 tabular-nums">
            {language === 'hi' ? 'सत्यापित रिवॉर्ड · एंटी-बॉट सुरक्षा सक्रिय' : 'Verified Rewards · Anti-Bot Active'}
          </span>
        </div>

        <div className="surface-card-elevated rounded-3xl p-5 sm:p-8 space-y-6">
          {/* Header */}
          <div className="flex items-center gap-4 border-b border-slate-700/50 pb-5">
            <div
              className="w-12 h-12 rounded-2xl flex items-center justify-center text-white shrink-0 shadow-lg"
              style={{ background: `linear-gradient(135deg, ${activeGame.accentFrom}, ${activeGame.accentTo})` }}
            >
              <Icon className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-white">
                {language === 'hi' ? activeGame.titleHi : activeGame.titleEn}
              </h2>
              <p className="text-sm text-slate-400">
                {language === 'hi' ? activeGame.subtitleHi : activeGame.subtitleEn}
              </p>
            </div>
          </div>

          {stage === 'intro' && (
            <div className="space-y-6">
              <div className="rounded-2xl bg-[#0D142E] border border-slate-700/50 p-5 space-y-2">
                <p className="text-sm font-semibold text-violet-300">
                  {language === 'hi' ? 'गेम निर्देश' : 'Instructions'}
                </p>
                <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
                  {language === 'hi' ? activeGame.instructionsHi : activeGame.instructionsEn}
                </p>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-2 text-xs text-slate-400 tabular-nums">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-violet-300" />
                    {language === 'hi' ? `समय सीमा: ${activeGame.timeLimitSec} सेकंड` : `Timer: ${activeGame.timeLimitSec}s`}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 text-amber-300">
                    <GoldCoinIcon size="sm" />
                    {language === 'hi' ? `अधिकतम ${maxEstReward} अंक (${multLabel})` : `Up to ${maxEstReward} pts (${multLabel})`}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 text-emerald-300">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    {language === 'hi' ? 'निःशुल्क प्रवेश' : 'Free Entry'}
                  </span>
                </div>
              </div>

              {/* Difficulty Selection */}
              <div className="space-y-2.5">
                <p className="text-sm font-semibold text-slate-200">
                  {language === 'hi' ? 'कठिनाई स्तर चुनें' : 'Select Difficulty'}
                </p>
                <div className="grid grid-cols-3 gap-3">
                  {(['easy', 'medium', 'hard'] as Difficulty[]).map((level) => {
                    const active = difficulty === level;
                    const label =
                      level === 'easy'
                        ? language === 'hi' ? 'आसान' : 'Easy'
                        : level === 'medium'
                          ? language === 'hi' ? 'मध्यम' : 'Medium'
                          : language === 'hi' ? 'कठिन' : 'Hard';
                    const sub = level === 'easy' ? '1× अंक' : level === 'medium' ? '1.35× अंक' : '1.75× अंक';
                    return (
                      <button
                        key={level}
                        type="button"
                        onClick={() => {
                          soundFx.click();
                          setDifficulty(level);
                        }}
                        className={`rounded-xl border p-3.5 text-center transition-all cursor-pointer ${
                          active
                            ? 'bg-violet-600/30 border-violet-400 text-white shadow-lg shadow-violet-950/50'
                            : 'bg-[#101836] border-slate-700/70 text-slate-300 hover:border-slate-500'
                        }`}
                      >
                        <p className="font-bold text-sm sm:text-base">{label}</p>
                        <p className="text-xs text-amber-300 tabular-nums mt-0.5">{sub}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={startPlay}
                className="btn-3d-gold w-full rounded-2xl py-3.5 text-base inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-5 h-5 fill-current" />
                {language === 'hi' ? 'खेलना शुरू करें' : 'Start Game'}
              </button>
            </div>
          )}

          {stage === 'playing' && (
            <div key={roundKey}>
              {(activeGame.id === 'gk' ||
                activeGame.id === 'brain' ||
                activeGame.id === 'math' ||
                activeGame.id === 'english' ||
                activeGame.id === 'hindi') && (
                <QuizLikeGame
                  gameId={activeGame.id}
                  difficulty={difficulty}
                  language={language}
                  timeLimitSec={activeGame.timeLimitSec}
                  quizQuestions={quizQuestions}
                  onComplete={handleComplete}
                />
              )}
              {activeGame.id === 'memory' && (
                <MemoryGame
                  difficulty={difficulty}
                  language={language}
                  timeLimitSec={activeGame.timeLimitSec}
                  onComplete={handleComplete}
                />
              )}
              {activeGame.id === 'word_puzzle' && (
                <WordPuzzleGame
                  difficulty={difficulty}
                  language={language}
                  timeLimitSec={activeGame.timeLimitSec}
                  onComplete={handleComplete}
                />
              )}
              {activeGame.id === 'typing' && (
                <TypingGame
                  difficulty={difficulty}
                  language={language}
                  timeLimitSec={activeGame.timeLimitSec}
                  onComplete={handleComplete}
                />
              )}
            </div>
          )}

          {stage === 'result' && summary && (
            <div className="space-y-6 text-center">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-300 to-amber-600 text-amber-950 shadow-xl shadow-amber-900/30 mx-auto">
                {summary.outcome.allowed ? <Trophy className="w-8 h-8" /> : <AlertTriangle className="w-8 h-8" />}
              </div>
              <div>
                <h3 className="text-2xl sm:text-3xl font-bold text-white">
                  {summary.outcome.allowed
                    ? language === 'hi'
                      ? 'शानदार प्रयास!'
                      : 'Great Effort!'
                    : language === 'hi'
                      ? 'सत्यापन जाँच चेतावनी'
                      : 'Verification Check Alert'}
                </h3>
                <p className="text-sm text-slate-300 mt-1.5 max-w-md mx-auto">
                  {summary.outcome.reason}
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-2xl mx-auto">
                <div className="rounded-xl bg-[#0D142E] border border-slate-700/60 p-3.5">
                  <p className="text-xs text-slate-400">{language === 'hi' ? 'स्कोर' : 'Score'}</p>
                  <p className="text-xl font-bold font-mono text-white tabular-nums mt-0.5">
                    {summary.score}/{summary.maxScore}
                  </p>
                </div>
                <div className="rounded-xl bg-[#0D142E] border border-slate-700/60 p-3.5">
                  <p className="text-xs text-slate-400">{language === 'hi' ? 'सटीकता' : 'Accuracy'}</p>
                  <p className="text-xl font-bold font-mono text-emerald-300 tabular-nums mt-0.5">
                    {summary.accuracy}%
                  </p>
                </div>
                <div className="rounded-xl bg-[#0D142E] border border-slate-700/60 p-3.5">
                  <p className="text-xs text-slate-400">{summary.wpm ? 'WPM' : language === 'hi' ? 'समय' : 'Time'}</p>
                  <p className="text-xl font-bold font-mono text-violet-300 tabular-nums mt-0.5">
                    {summary.wpm ? `${summary.wpm}` : `${summary.durationSec}s`}
                  </p>
                </div>
                <div className="rounded-xl bg-amber-500/10 border border-amber-500/40 p-3.5">
                  <p className="text-xs text-amber-200">{language === 'hi' ? 'इनाम अंक' : 'Earned'}</p>
                  <p className="text-xl font-bold font-mono text-amber-300 tabular-nums mt-0.5 flex items-center justify-center gap-1">
                    <GoldCoinIcon size="sm" />+{summary.outcome.awardedPoints}
                  </p>
                </div>
              </div>

              {summary.outcome.allowed && (
                <p className="text-xs text-slate-400 inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  {language === 'hi'
                    ? 'अंक स्वचालित रूप से नकद नहीं होते — वे छात्रवृत्ति व गैर-नकद पुरस्कारों के लिए हैं।'
                    : 'Points are non-cash and support verified scholarships & study rewards.'}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={startPlay}
                  className="btn-3d-gold rounded-xl px-6 py-3 text-sm inline-flex items-center gap-2 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  {language === 'hi' ? 'फिर से खेलें' : 'Play Again'}
                </button>
                <button
                  type="button"
                  onClick={backToHub}
                  className="btn-3d-navy rounded-xl px-6 py-3 text-sm cursor-pointer"
                >
                  {language === 'hi' ? 'अन्य गेम्स देखें' : 'More Games'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Games Hub Grid
  return (
    <div className="space-y-6 animate-view-in">
      {/* Banner */}
      <div className="relative rounded-3xl overflow-hidden border border-violet-500/25 min-h-[200px] sm:min-h-[230px] flex items-end">
        <SafeImage
          src={ASSETS.gamingHub}
          alt="शैक्षिक गेमिंग हब"
          fallbackTitle="STUDY2EARN Games Hub"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#080D1F]/95 via-[#0f1636]/80 to-[#080D1F]/40" />
        <div className="relative z-10 p-6 sm:p-8 max-w-2xl space-y-2">
          <p className="text-xs font-medium text-amber-300">
            {language === 'hi' ? '8 निःशुल्क शैक्षिक गेम्स · कोई प्रवेश शुल्क नहीं' : '8 Free Educational Games · Zero Entry Fees'}
          </p>
          <h1 className="text-2xl sm:text-4xl font-bold text-white text-balance">
            {language === 'hi' ? 'खेलें, सीखें और सत्यापित अंक अर्जित करें' : 'Play, Learn & Earn Verified Points'}
          </h1>
          <p className="text-sm text-slate-300">
            {language === 'hi'
              ? 'ब्रेन चैलेंज, सामान्य ज्ञान, गणित, अंग्रेजी, हिंदी, मेमोरी, शब्द पहेली और टाइपिंग गति।'
              : 'Brain logic, GK quiz, math, English, Hindi, memory match, word puzzle, and typing speed.'}
          </p>
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#111936] border border-slate-800 rounded-xl w-fit">
        {(
          [
            { key: 'all', labelHi: 'सभी गेम्स', labelEn: 'All' },
            { key: 'quiz', labelHi: 'क्विज़', labelEn: 'Quizzes' },
            { key: 'study', labelHi: 'अध्ययन', labelEn: 'Study' },
            { key: 'puzzle', labelHi: 'पहेली', labelEn: 'Puzzles' },
            { key: 'skill', labelHi: 'कौशल', labelEn: 'Skills' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => {
              soundFx.click();
              setFilter(tab.key);
            }}
            className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              filter === tab.key
                ? 'bg-violet-600 text-white shadow'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            {language === 'hi' ? tab.labelHi : tab.labelEn}
          </button>
        ))}
      </div>

      {/* Game Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {filteredGames.map((game) => {
          const Icon = getGameIcon(game.id);
          return (
            <button
              key={game.id}
              type="button"
              onClick={() => openGame(game)}
              className="group surface-card rounded-2xl p-5 text-left flex flex-col justify-between gap-5 hover:border-violet-400/50 transition-all hover:-translate-y-0.5 cursor-pointer"
            >
              <div className="space-y-3.5">
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center text-white shadow-lg group-hover:scale-105 transition-transform"
                  style={{ background: `linear-gradient(135deg, ${game.accentFrom}, ${game.accentTo})` }}
                >
                  <Icon className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-lg font-bold text-white leading-snug">
                    {language === 'hi' ? game.titleHi : game.titleEn}
                  </h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    {language === 'hi' ? game.subtitleHi : game.subtitleEn}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-800 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-amber-300 tabular-nums">
                  <GoldCoinIcon size="sm" />+{game.baseReward} {language === 'hi' ? 'अंक' : 'pts'}
                </span>
                <span className="text-violet-300 font-medium inline-flex items-center gap-1 group-hover:text-white">
                  {language === 'hi' ? 'खेलें' : 'Play'}
                  <Play className="w-3.5 h-3.5 fill-current" />
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
