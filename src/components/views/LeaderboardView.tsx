import { useMemo, useState } from 'react';
import { ShieldCheck, Trophy, Flame } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { soundFx } from '../../lib/audio';
import { GoldCoinIcon } from '../ui/CoinBadge';

type BoardPeriod = 'daily' | 'weekly' | 'monthly' | 'achievers';

export function LeaderboardView() {
  const { leaderboard, language } = useApp();
  const [period, setPeriod] = useState<BoardPeriod>('weekly');

  const ranked = useMemo(() => {
    const key =
      period === 'daily'
        ? 'dailyPoints'
        : period === 'weekly'
          ? 'weeklyPoints'
          : period === 'monthly'
            ? 'monthlyPoints'
            : 'totalPoints';
    return [...leaderboard].sort((a, b) => b[key] - a[key]);
  }, [leaderboard, period]);

  const pointsKey =
    period === 'daily'
      ? 'dailyPoints'
      : period === 'weekly'
        ? 'weeklyPoints'
        : period === 'monthly'
          ? 'monthlyPoints'
          : 'totalPoints';

  return (
    <div className="space-y-6 animate-view-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white flex items-center gap-2.5">
            <Trophy className="w-7 h-7 text-amber-300" />
            {language === 'hi' ? 'निष्पक्ष लीडरबोर्ड' : 'Fair Leaderboard'}
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            {language === 'hi'
              ? 'गोपनीयता सुरक्षा सक्रिय — छात्रों का ईमेल, फ़ोन या निजी पता कभी प्रदर्शित नहीं होता।'
              : 'Privacy protected — emails, phone numbers, and private details are never shown.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#111936] border border-slate-800 rounded-xl w-fit">
          {(
            [
              { id: 'daily', hi: 'दैनिक', en: 'Daily' },
              { id: 'weekly', hi: 'साप्ताहिक', en: 'Weekly' },
              { id: 'monthly', hi: 'मासिक', en: 'Monthly' },
              { id: 'achievers', hi: 'शीर्ष प्राप्तकर्ता', en: 'Top Achievers' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                soundFx.click();
                setPeriod(t.id);
              }}
              className={`px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                period === t.id ? 'bg-violet-600 text-white shadow' : 'text-slate-300 hover:text-white'
              }`}
            >
              {language === 'hi' ? t.hi : t.en}
            </button>
          ))}
        </div>
      </div>

      {/* Top 3 Podium Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {ranked.slice(0, 3).map((entry, idx) => (
          <div
            key={entry.id}
            className={`rounded-2xl p-5 border text-center space-y-2 ${
              idx === 0
                ? 'bg-gradient-to-b from-amber-500/20 to-[#121a3a] border-amber-400/50'
                : idx === 1
                  ? 'bg-gradient-to-b from-slate-400/15 to-[#121a3a] border-slate-400/40'
                  : 'bg-gradient-to-b from-orange-500/15 to-[#121a3a] border-orange-400/40'
            }`}
          >
            <p className="font-mono text-xs font-bold text-amber-300">
              #{idx + 1} {idx === 0 ? (language === 'hi' ? 'प्रथम स्थान' : 'Leader') : ''}
            </p>
            <p className="text-lg font-bold text-white">{entry.alias}</p>
            <p className="text-xs text-slate-400">
              {entry.grade} · {entry.city}
            </p>
            <p className="text-2xl font-extrabold font-mono text-amber-300 tabular-nums pt-1 flex items-center justify-center gap-1.5">
              <GoldCoinIcon size="sm" />
              {entry[pointsKey]}
            </p>
          </div>
        ))}
      </div>

      {/* Full Rankings Table */}
      <div className="surface-card rounded-3xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#0D142E] text-xs text-slate-400 border-b border-slate-800">
              <tr>
                <th className="py-3.5 px-4 font-medium">{language === 'hi' ? 'रैंक' : 'Rank'}</th>
                <th className="py-3.5 px-4 font-medium">{language === 'hi' ? 'छात्र (सार्वजनिक नाम)' : 'Learner'}</th>
                <th className="py-3.5 px-4 font-medium hidden sm:table-cell">{language === 'hi' ? 'कक्षा व शहर' : 'Grade & City'}</th>
                <th className="py-3.5 px-4 font-medium hidden md:table-cell">{language === 'hi' ? 'स्ट्रीक' : 'Streak'}</th>
                <th className="py-3.5 px-4 font-medium text-right">{language === 'hi' ? 'सत्यापित अंक' : 'Verified Pts'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {ranked.map((entry, idx) => (
                <tr
                  key={entry.id}
                  className={entry.isCurrentUser ? 'bg-violet-600/15' : 'hover:bg-slate-800/30'}
                >
                  <td className="py-3.5 px-4 font-mono font-bold text-slate-300 tabular-nums">#{idx + 1}</td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-white">{entry.alias}</span>
                      {entry.isCurrentUser && (
                        <span className="text-[11px] text-amber-300 font-medium">
                          ({language === 'hi' ? 'आप' : 'You'})
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-slate-400 hidden sm:table-cell">
                    {entry.grade} · {entry.city}
                  </td>
                  <td className="py-3.5 px-4 text-orange-300 font-mono tabular-nums hidden md:table-cell">
                    <span className="inline-flex items-center gap-1">
                      <Flame className="w-3.5 h-3.5" />
                      {entry.streakDays}d
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono font-bold text-amber-300 tabular-nums">
                    {entry[pointsKey]}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Fair Play Notice */}
      <div className="surface-card rounded-2xl p-5 flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
        <div className="text-xs sm:text-sm text-slate-300 space-y-1">
          <p className="font-semibold text-white">
            {language === 'hi' ? 'धोखाधड़ी-रोधी एवं निष्पक्ष स्कोरिंग नियम' : 'Anti-Cheating & Fair Scoring Rules'}
          </p>
          <p>
            {language === 'hi'
              ? 'हर गेम राउंड में न्यूनतम समय जाँच, कॉपी-पेस्ट अवरोध, दैनिक अंक सीमा और डुप्लीकेट गतिविधि निगरानी लागू होती है ताकि प्रत्येक छात्र को समान अवसर मिले।'
              : 'Every game enforces minimum realistic duration checks, anti-paste typing rules, daily point caps, and duplicate activity monitoring.'}
          </p>
        </div>
      </div>
    </div>
  );
}
