import {
  ArrowRight,
  Award,
  CheckCircle2,
  Flame,
  Gift,
  GraduationCap,
  Play,
  ShieldCheck,
  Trophy,
  Wallet,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ASSETS } from '../../data/seedData';
import { todayIsoDate } from '../../lib/crypto';
import { DAILY_POINT_CAP } from '../../lib/rewardEngine';
import type { AppTab, GameId } from '../../types';
import { getGameIcon } from '../games/GamesView';
import { GoldCoinIcon } from '../ui/CoinBadge';
import { SafeImage } from '../ui/SafeImage';

interface HomeViewProps {
  onNavigate: (tab: AppTab) => void;
  onLaunchGame: (id: GameId) => void;
  onOpenAuth: () => void;
}

export function HomeView({ onNavigate, onLaunchGame, onOpenAuth }: HomeViewProps) {
  const {
    currentUser,
    language,
    games,
    missions,
    scholarships,
    leaderboard,
    claimDailyCheckIn,
    claimMission,
  } = useApp();

  const checkedInToday = currentUser?.lastCheckInDate === todayIsoDate();
  const topThree = [...leaderboard]
    .sort((a, b) => b.weeklyPoints - a.weeklyPoints)
    .slice(0, 3);

  const featuredGames = games.filter((g) => g.enabled).slice(0, 4);
  const completedMissions = missions.filter((m) => m.progress >= m.target).length;

  return (
    <div className="space-y-8 animate-view-in">
      {/* Hero Banner */}
      <section className="relative rounded-3xl overflow-hidden border border-violet-500/30">
        <div className="grid lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 relative z-10 p-6 sm:p-8 lg:p-10 bg-gradient-to-br from-[#161c42] via-[#1c1646] to-[#111936] flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <p className="text-xs sm:text-sm font-medium text-amber-300">
                {language === 'hi'
                  ? 'खेलें • सीखें • कमाएं • बढ़ें'
                  : 'Play • Learn • Earn • Grow'}
              </p>
              <h1 className="text-3xl sm:text-4xl lg:text-[2.65rem] font-extrabold text-white leading-tight text-balance">
                {currentUser
                  ? language === 'hi'
                    ? `स्वागत है, ${currentUser.name.split(' ')[0]}!`
                    : `Welcome back, ${currentUser.name.split(' ')[0]}!`
                  : language === 'hi'
                    ? 'ज्ञान से आगे बढ़ें, निःशुल्क छात्रवृत्ति अवसर पाएं'
                    : 'Grow Through Learning, Unlock Verified Scholarships'}
              </h1>
              <p className="text-sm sm:text-base text-slate-300 max-w-xl leading-relaxed">
                {language === 'hi'
                  ? 'बिना किसी पंजीकरण शुल्क के 8 शैक्षिक गेम्स खेलें, दैनिक मिशन पूरे करें और सत्यापित पुरस्कार अंक एकत्र करें।'
                  : 'Play 8 free educational games, finish daily missions, and build verified non-cash reward points toward sponsor-funded scholarships.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => (currentUser ? onNavigate('games') : onOpenAuth())}
                className="btn-3d-gold rounded-2xl px-6 py-3 text-sm sm:text-base inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                {currentUser
                  ? language === 'hi'
                    ? 'खेलें और सीखें'
                    : 'Start Playing'
                  : language === 'hi'
                    ? 'निःशुल्क जुड़ें'
                    : 'Join Free'}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('fund')}
                className="btn-3d-violet rounded-2xl px-5 py-3 text-sm sm:text-base inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <GraduationCap className="w-4 h-4" />
                {language === 'hi' ? 'शिक्षा निधि देखें' : 'Education Fund'}
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 relative min-h-[220px] lg:min-h-full bg-[#0b122b]">
            <SafeImage
              src={ASSETS.heroArena}
              alt="STUDY2EARN शैक्षिक गेमिंग एरीना"
              fallbackTitle="STUDY2EARN"
              className="w-full h-full object-cover"
            />
            <div className="hidden lg:block absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-[#161c42] to-transparent" />
          </div>
        </div>
      </section>

      {/* 4-Column Quick Stats Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <button
          type="button"
          onClick={() => onNavigate('wallet')}
          className="surface-card rounded-2xl p-4 sm:p-5 text-left hover:border-amber-400/40 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
            <span>{language === 'hi' ? 'कुल पुरस्कार अंक' : 'Total Points'}</span>
            <GoldCoinIcon size="sm" />
          </div>
          <p className="text-2xl sm:text-3xl font-bold font-mono text-amber-300 tabular-nums">
            {currentUser?.totalPoints ?? 0}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">
            {language === 'hi' ? `उपलब्ध: ${currentUser?.availablePoints ?? 0}` : `Available: ${currentUser?.availablePoints ?? 0}`}
          </p>
        </button>

        <div className="surface-card rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
            <span>{language === 'hi' ? 'दैनिक अंक' : 'Daily Points'}</span>
            <Award className="w-4 h-4 text-violet-300" />
          </div>
          <p className="text-2xl sm:text-3xl font-bold font-mono text-white tabular-nums">
            {currentUser?.dailyPoints ?? 0}
          </p>
          <p className="text-[11px] text-slate-400 mt-1 tabular-nums">
            {language === 'hi' ? `दैनिक सीमा: ${DAILY_POINT_CAP}` : `Cap: ${DAILY_POINT_CAP}/day`}
          </p>
        </div>

        <div className="surface-card rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
            <span>{language === 'hi' ? 'अध्ययन स्ट्रीक' : 'Study Streak'}</span>
            <Flame className="w-4 h-4 text-orange-400" />
          </div>
          <p className="text-2xl sm:text-3xl font-bold font-mono text-white tabular-nums">
            {currentUser?.streakDays ?? 0} {language === 'hi' ? 'दिन' : 'd'}
          </p>
          <p className="text-[11px] text-slate-400 mt-1 tabular-nums">
            {language === 'hi' ? `मिशन: ${completedMissions}/${missions.length}` : `Missions: ${completedMissions}/${missions.length}`}
          </p>
        </div>

        <div className="surface-card rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
            <span>{language === 'hi' ? 'सर्वश्रेष्ठ टाइपिंग' : 'Best Typing'}</span>
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl sm:text-3xl font-bold font-mono text-emerald-300 tabular-nums">
            {currentUser?.bestTypingWpm ?? 0} <span className="text-sm font-sans text-slate-400">WPM</span>
          </p>
          <p className="text-[11px] text-slate-400 mt-1">
            {language === 'hi' ? 'निःशुल्क छात्र खाता' : 'Free student account'}
          </p>
        </div>
      </section>

      {/* Daily Reward Check-in Strip */}
      <section className="surface-card-elevated rounded-2xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-300/20 to-violet-500/20 border border-amber-400/40 flex items-center justify-center shrink-0">
            <Gift className="w-6 h-6 text-amber-300" />
          </div>
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-white">
              {language === 'hi' ? 'दैनिक स्वागत पुरस्कार' : 'Daily Check-in Reward'}
            </h2>
            <p className="text-sm text-slate-300">
              {language === 'hi'
                ? 'प्रतिदिन लॉगिन करें और अपनी स्ट्रीक बढ़ाकर बोनस स्वर्ण अंक प्राप्त करें।'
                : 'Check in daily to keep your learning streak alive and earn bonus gold points.'}
            </p>
            <div className="flex flex-wrap items-center gap-1.5 pt-2">
              {[1, 2, 3, 4, 5, 6, 7].map((day) => {
                const activeCount = ((currentUser?.streakDays ?? 0) % 7) || (currentUser?.streakDays ? 7 : 0);
                const done = day <= activeCount;
                return (
                  <span
                    key={day}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-mono tabular-nums border ${
                      done
                        ? 'bg-amber-400/20 border-amber-400/60 text-amber-200 font-semibold'
                        : 'bg-[#0d142e] border-slate-700/70 text-slate-500'
                    }`}
                  >
                    D{day}
                  </span>
                );
              })}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => (currentUser ? claimDailyCheckIn() : onOpenAuth())}
          disabled={checkedInToday}
          className={`rounded-xl px-6 py-3 text-sm whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center justify-center gap-2 ${
            checkedInToday ? 'btn-3d-navy opacity-75 cursor-default' : 'btn-3d-gold'
          }`}
        >
          {checkedInToday ? (
            <>
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              {language === 'hi' ? 'आज प्राप्त हुआ' : 'Claimed Today'}
            </>
          ) : (
            <>
              <GoldCoinIcon size="sm" />
              {language === 'hi' ? 'आज का पुरस्कार लें' : 'Claim Daily Coins'}
            </>
          )}
        </button>
      </section>

      {/* Quick Launch Categories (Play & Earn / Quiz / Study / Typing) */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-white">
              {language === 'hi' ? 'खेलें, क्विज़ व अध्ययन केंद्र' : 'Play, Quiz & Study Hub'}
            </h2>
            <p className="text-sm text-slate-400">
              {language === 'hi' ? 'लोकप्रिय शैक्षिक गेम्स तुरंत शुरू करें' : 'Jump right into top educational activities'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('games')}
            className="text-sm font-medium text-violet-300 hover:text-white inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {language === 'hi' ? 'सभी 8 गेम्स' : 'All 8 Games'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {featuredGames.map((game) => {
            const Icon = getGameIcon(game.id);
            return (
              <button
                key={game.id}
                type="button"
                onClick={() => onLaunchGame(game.id)}
                className="group surface-card rounded-2xl p-5 text-left flex flex-col justify-between gap-4 hover:border-violet-400/50 transition-all hover:-translate-y-0.5 cursor-pointer"
              >
                <div className="space-y-3">
                  <div
                    className="w-11 h-11 rounded-xl flex items-center justify-center text-white shadow-md"
                    style={{ background: `linear-gradient(135deg, ${game.accentFrom}, ${game.accentTo})` }}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-white text-base">
                      {language === 'hi' ? game.titleHi : game.titleEn}
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {language === 'hi' ? game.subtitleHi : game.subtitleEn}
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-800">
                  <span className="text-amber-300 font-semibold tabular-nums">+{game.baseReward} pts</span>
                  <span className="text-violet-300 group-hover:text-white font-medium">
                    {language === 'hi' ? 'शुरू करें →' : 'Play →'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Dedicated Typing Shortcut */}
        <div className="surface-card rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-bold text-white">
              {language === 'hi' ? 'टाइपिंग गति चुनौती (WPM & Accuracy)' : 'Typing Speed Challenge'}
            </h3>
            <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
              {language === 'hi'
                ? 'कीबोर्ड कौशल बढ़ाएं — एंटी-पेस्ट सुरक्षा के साथ निष्पक्ष स्कोरिंग।'
                : 'Sharpen keyboard speed with real-time accuracy tracking.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onLaunchGame('typing')}
            className="btn-3d-emerald rounded-xl px-5 py-2.5 text-sm whitespace-nowrap shrink-0 cursor-pointer"
          >
            {language === 'hi' ? 'टाइपिंग शुरू करें' : 'Start Typing'}
          </button>
        </div>
      </section>

      {/* Split Section: Daily Missions + Leaderboard Preview */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Daily Missions */}
        <div className="lg:col-span-7 surface-card rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-white">
                {language === 'hi' ? 'दैनिक मिशन' : 'Daily Missions'}
              </h2>
              <p className="text-xs text-slate-400">
                {language === 'hi' ? 'लक्ष्य पूरा करें और अतिरिक्त बोनस अंक प्राप्त करें' : 'Finish daily goals for extra bonus points'}
              </p>
            </div>
            <span className="text-xs font-mono text-amber-300 tabular-nums">
              {completedMissions}/{missions.length}
            </span>
          </div>

          <div className="divide-y divide-slate-800/80">
            {missions.map((m) => {
              const pct = Math.min(100, Math.round((m.progress / m.target) * 100));
              const canClaim = m.progress >= m.target && !m.claimed;
              return (
                <div key={m.id} className="py-4 first:pt-1 last:pb-1 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold text-white text-sm sm:text-base">
                        {language === 'hi' ? m.titleHi : m.titleEn}
                      </p>
                      <p className="text-xs text-slate-400">
                        {language === 'hi' ? m.descriptionHi : m.descriptionEn}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-300 tabular-nums">
                        <GoldCoinIcon size="sm" />+{m.rewardPoints}
                      </span>
                      {m.claimed ? (
                        <span className="text-xs font-medium text-emerald-400 inline-flex items-center gap-1">
                          <CheckCircle2 className="w-4 h-4" />
                          {language === 'hi' ? 'प्राप्त' : 'Claimed'}
                        </span>
                      ) : canClaim ? (
                        <button
                          type="button"
                          onClick={() => claimMission(m.id)}
                          className="btn-3d-gold rounded-lg px-3 py-1.5 text-xs cursor-pointer"
                        >
                          {language === 'hi' ? 'दावा करें' : 'Claim'}
                        </button>
                      ) : (
                        <span className="text-xs font-mono text-slate-400 tabular-nums">
                          {m.progress}/{m.target}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="h-2 rounded-full bg-slate-800/90 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        m.progress >= m.target
                          ? 'bg-gradient-to-r from-emerald-400 to-teal-300'
                          : 'bg-gradient-to-r from-violet-500 to-amber-400'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Leaderboard Preview */}
        <div className="lg:col-span-5 surface-card rounded-3xl p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                  <Trophy className="w-5 h-5 text-amber-300" />
                  {language === 'hi' ? 'शीर्ष शिक्षार्थी' : 'Top Achievers'}
                </h2>
                <p className="text-xs text-slate-400">
                  {language === 'hi' ? 'साप्ताहिक रैंकिंग (निजी जानकारी गोपनीय)' : 'Weekly ranking (private data hidden)'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('leaderboard')}
                className="text-xs text-violet-300 hover:text-white cursor-pointer"
              >
                {language === 'hi' ? 'पूरा देखें →' : 'View All →'}
              </button>
            </div>

            <div className="space-y-2.5">
              {topThree.map((entry, idx) => (
                <div
                  key={entry.id}
                  className="flex items-center justify-between gap-3 rounded-xl bg-[#0D142E] border border-slate-800 px-4 py-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold font-mono shrink-0 ${
                        idx === 0
                          ? 'bg-amber-400 text-amber-950'
                          : idx === 1
                            ? 'bg-slate-300 text-slate-900'
                            : 'bg-orange-400/80 text-orange-950'
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-white truncate">{entry.alias}</p>
                      <p className="text-[11px] text-slate-400 truncate">
                        {entry.grade} · {entry.city}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-sm font-bold text-amber-300 tabular-nums shrink-0">
                    {entry.weeklyPoints}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('wallet')}
              className="btn-3d-navy rounded-xl py-2.5 px-3 text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Wallet className="w-4 h-4 text-amber-300" />
              {language === 'hi' ? 'रिवॉर्ड वॉलेट' : 'Reward Wallet'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('fund')}
              className="btn-3d-navy rounded-xl py-2.5 px-3 text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <GraduationCap className="w-4 h-4 text-violet-300" />
              {language === 'hi' ? 'शिक्षा निधि' : 'Scholarships'}
            </button>
          </div>
        </div>
      </section>

      {/* Education Fund Callout */}
      <section className="relative rounded-3xl overflow-hidden border border-violet-500/25">
        <div className="grid md:grid-cols-12 items-stretch">
          <div className="md:col-span-5 relative min-h-[190px]">
            <SafeImage
              src={ASSETS.educationFund}
              alt="शिक्षा निधि छात्रवृत्ति सहायता"
              fallbackTitle="Education Fund"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="md:col-span-7 p-6 sm:p-8 bg-[#111936] flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <p className="text-xs font-medium text-emerald-300">
                {language === 'hi' ? 'सत्यापित एवं प्रायोजक-वित्तपोषित छात्रवृत्ति' : 'Verified & Sponsor-Funded Scholarships'}
              </p>
              <h2 className="text-2xl font-bold text-white">
                {language === 'hi'
                  ? `${scholarships.filter((s) => s.active).length} सक्रिय छात्रवृत्ति अवसर उपलब्ध`
                  : `${scholarships.filter((s) => s.active).length} Active Scholarship Programs`}
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                {language === 'hi'
                  ? 'अंक स्वचालित रूप से नकद नहीं होते और न ही गारंटीकृत कमाई का कोई वादा किया जाता है। पात्र छात्र सत्यापित शिक्षा निधि के अंतर्गत छात्रवृत्ति सहायता के लिए निःशुल्क आवेदन कर सकते हैं।'
                  : 'Points never auto-convert to cash and no guaranteed income is promised. Eligible learners can apply free for verified sponsor-backed educational support.'}
              </p>
            </div>
            <div>
              <button
                type="button"
                onClick={() => onNavigate('fund')}
                className="btn-3d-violet rounded-xl px-5 py-2.5 text-sm inline-flex items-center gap-2 cursor-pointer"
              >
                {language === 'hi' ? 'पात्रता व आवेदन देखें' : 'Check Eligibility & Apply'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
