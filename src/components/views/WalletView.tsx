import { Award, CheckCircle2, Info, Lock, ShieldCheck, ArrowUpRight, ArrowDownLeft } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ACHIEVEMENT_BADGES, ASSETS, ELIGIBLE_REWARDS } from '../../data/seedData';
import type { AppTab } from '../../types';
import { GoldCoinIcon } from '../ui/CoinBadge';
import { SafeImage } from '../ui/SafeImage';
import { WithdrawalSection } from '../wallet/WithdrawalSection';

interface WalletViewProps {
  onNavigate: (tab: AppTab) => void;
  onOpenAuth: () => void;
}

export function WalletView({ onNavigate, onOpenAuth }: WalletViewProps) {
  const { currentUser, language, transactions, applications, redeemReward } = useApp();

  if (!currentUser) {
    return (
      <div className="surface-card-elevated rounded-3xl p-8 text-center max-w-xl mx-auto space-y-4">
        <h2 className="text-2xl font-bold text-white">
          {language === 'hi' ? 'अपना स्टूडेंट वॉलेट देखें' : 'Access Your Student Wallet'}
        </h2>
        <p className="text-sm text-slate-300">
          {language === 'hi'
            ? 'अपने पुरस्कार अंक, बैज और छात्रवृत्ति स्थिति देखने के लिए कृपया लॉगिन करें।'
            : 'Sign in to view your reward points, badges, and scholarship status.'}
        </p>
        <button type="button" onClick={onOpenAuth} className="btn-3d-gold rounded-xl px-6 py-3 text-sm cursor-pointer">
          {language === 'hi' ? 'लॉगिन / निःशुल्क पंजीकरण' : 'Sign In / Join Free'}
        </button>
      </div>
    );
  }

  const userTx = transactions.filter((t) => t.studentId === currentUser.id);
  const userApps = applications.filter((a) => a.studentId === currentUser.id);
  const approvedApps = userApps.filter((a) => a.status === 'approved').length;

  return (
    <div className="space-y-7 animate-view-in">
      {/* Wallet Hero */}
      <section className="relative rounded-3xl overflow-hidden border border-amber-400/30 bg-gradient-to-br from-[#1b1747] via-[#151e45] to-[#0f1633] p-6 sm:p-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <div className="w-20 h-20 rounded-2xl overflow-hidden border border-amber-400/40 shadow-xl shadow-amber-900/20 shrink-0 animate-float-slow">
              <SafeImage src={ASSETS.goldCoin} alt="स्वर्ण पुरस्कार सिक्का" className="w-full h-full object-cover" />
            </div>
            <div>
              <p className="text-xs font-medium text-amber-300">
                {language === 'hi' ? 'कुल उपलब्ध पुरस्कार अंक' : 'Available Reward Points'}
              </p>
              <p className="text-4xl sm:text-5xl font-extrabold font-mono text-white tabular-nums mt-0.5">
                {currentUser.availablePoints}
              </p>
              <p className="text-xs text-slate-300 mt-1 tabular-nums">
                {language === 'hi'
                  ? `कुल अर्जित: ${currentUser.totalPoints} · दैनिक: ${currentUser.dailyPoints} · साप्ताहिक: ${currentUser.weeklyPoints}`
                  : `Lifetime: ${currentUser.totalPoints} · Daily: ${currentUser.dailyPoints} · Weekly: ${currentUser.weeklyPoints}`}
              </p>
              <p className="text-xs font-mono text-emerald-300 mt-1.5 tabular-nums">
                {language === 'hi'
                  ? `सत्यापित नकद बैलेंस: ₹${currentUser.verifiedCashBalanceInr.toLocaleString('en-IN')}`
                  : `Verified Cash Balance: ₹${currentUser.verifiedCashBalanceInr.toLocaleString('en-IN')}`}
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={() => onNavigate('fund')}
              className="btn-3d-violet rounded-xl px-5 py-3 text-sm cursor-pointer whitespace-nowrap"
            >
              {language === 'hi'
                ? `छात्रवृत्ति स्थिति (${userApps.length})`
                : `Scholarships (${userApps.length})`}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('games')}
              className="btn-3d-gold rounded-xl px-5 py-3 text-sm cursor-pointer whitespace-nowrap"
            >
              {language === 'hi' ? 'अधिक अंक कमाएं' : 'Earn More'}
            </button>
          </div>
        </div>

        {/* Strict Zero-Fee & Non-Cash Policy */}
        <div className="mt-6 pt-5 border-t border-slate-700/60 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-200">
          <span className="inline-flex items-center gap-1.5 text-emerald-300 font-medium">
            <ShieldCheck className="w-4 h-4" />
            {language === 'hi' ? 'कोई पैसा जमा करने की सुविधा नहीं' : 'No Deposits Allowed'}
          </span>
          <span aria-hidden="true">·</span>
          <span>{language === 'hi' ? 'कोई भुगतान की गई सदस्यता नहीं' : 'No Paid Membership'}</span>
          <span aria-hidden="true">·</span>
          <span>{language === 'hi' ? 'कोई प्रवेश शुल्क नहीं' : 'Zero Entry Fees'}</span>
          <span aria-hidden="true">·</span>
          <span className="text-amber-200">
            {language === 'hi'
              ? `स्वीकृत छात्रवृत्तियाँ: ${approvedApps}`
              : `Approved Awards: ${approvedApps}`}
          </span>
        </div>
      </section>

      {/* Non-Cash Important Notice */}
      <div className="rounded-2xl bg-amber-500/10 border border-amber-500/30 p-4 flex items-start gap-3">
        <Info className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
        <p className="text-xs sm:text-sm text-amber-100 leading-relaxed">
          {language === 'hi'
            ? 'महत्वपूर्ण: पुरस्कार अंक स्वचालित रूप से नकद नहीं होते हैं। वास्तविक मौद्रिक सहायता केवल सत्यापित प्रायोजकों या शिक्षा निधि छात्रवृत्ति के माध्यम से पात्र छात्रों को दी जाती है।'
            : 'Important: Reward points never automatically convert to cash. Any real monetary assistance is provided strictly through verified sponsor-funded scholarships.'}
        </p>
      </div>

      {/* Complete UPI & Bank Account Withdrawal System */}
      <WithdrawalSection />

      {/* Eligible Rewards Catalog */}
      <section className="space-y-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-white">
            {language === 'hi' ? 'पात्र गैर-नकद पुरस्कार' : 'Eligible Non-Cash Rewards'}
          </h2>
          <p className="text-sm text-slate-400">
            {language === 'hi'
              ? 'अपने अर्जित अंकों से प्रायोजक-समर्थित शैक्षिक संसाधनों के लिए अनुरोध करें'
              : 'Redeem points for sponsor-backed study vouchers, passes, and certificates'}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {ELIGIBLE_REWARDS.map((rw) => {
            const affordable = currentUser.availablePoints >= rw.pointsCost;
            return (
              <div key={rw.id} className="surface-card rounded-2xl p-5 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <p className="text-xs text-violet-300 font-medium">{rw.sponsorName}</p>
                  <h3 className="font-bold text-white text-base leading-snug">
                    {language === 'hi' ? rw.titleHi : rw.titleEn}
                  </h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    {language === 'hi' ? rw.descriptionHi : rw.descriptionEn}
                  </p>
                </div>

                <div className="space-y-2.5 pt-3 border-t border-slate-800">
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1 font-bold text-amber-300 font-mono tabular-nums">
                      <GoldCoinIcon size="sm" />
                      {rw.pointsCost} pts
                    </span>
                    <span className="text-slate-400 tabular-nums">
                      {language === 'hi' ? `उपलब्ध: ${rw.stock}` : `Stock: ${rw.stock}`}
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={!affordable}
                    onClick={() => redeemReward(rw)}
                    className={`w-full rounded-xl py-2.5 text-xs font-semibold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                      affordable ? 'btn-3d-gold' : 'btn-3d-navy'
                    }`}
                  >
                    {affordable
                      ? language === 'hi'
                        ? 'अनुरोध करें'
                        : 'Redeem'
                      : language === 'hi'
                        ? `${rw.pointsCost - currentUser.availablePoints} अंक और चाहिए`
                        : `Need ${rw.pointsCost - currentUser.availablePoints} more`}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Achievement Badges */}
      <section className="surface-card rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <Award className="w-5 h-5 text-amber-300" />
              {language === 'hi' ? 'उपलब्धि बैज' : 'Achievement Badges'}
            </h2>
            <p className="text-xs text-slate-400 tabular-nums">
              {currentUser.unlockedBadges.length}/{ACHIEVEMENT_BADGES.length}{' '}
              {language === 'hi' ? 'बैज अनलॉक किए गए' : 'badges unlocked'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {ACHIEVEMENT_BADGES.map((badge) => {
            const unlocked = currentUser.unlockedBadges.includes(badge.id);
            return (
              <div
                key={badge.id}
                className={`rounded-2xl border p-4 space-y-2 ${
                  unlocked
                    ? 'bg-[#172145] border-amber-400/40'
                    : 'bg-[#0D142E] border-slate-800 opacity-65'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-950 font-bold"
                    style={{ backgroundColor: unlocked ? badge.color : '#334155' }}
                  >
                    {unlocked ? <CheckCircle2 className="w-5 h-5 text-slate-950" /> : <Lock className="w-4 h-4 text-slate-300" />}
                  </span>
                </div>
                <p className="font-bold text-sm text-white">
                  {language === 'hi' ? badge.titleHi : badge.titleEn}
                </p>
                <p className="text-[11px] text-slate-400 leading-snug">
                  {unlocked
                    ? language === 'hi'
                      ? badge.descriptionHi
                      : badge.descriptionEn
                    : badge.requirementHi}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Transaction History & Redemption Rules */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 surface-card rounded-3xl p-5 sm:p-6 space-y-4">
          <h2 className="text-xl font-bold text-white">
            {language === 'hi' ? 'लेन-देन का इतिहास' : 'Transaction History'}
          </h2>
          {userTx.length === 0 ? (
            <p className="text-sm text-slate-400 py-6 text-center">
              {language === 'hi' ? 'अभी कोई लेन-देन दर्ज नहीं है।' : 'No transactions recorded yet.'}
            </p>
          ) : (
            <div className="divide-y divide-slate-800 max-h-[380px] overflow-y-auto pr-1">
              {userTx.map((tx) => {
                const positive = tx.points >= 0;
                return (
                  <div key={tx.id} className="py-3.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                          positive ? 'bg-emerald-500/15 text-emerald-300' : 'bg-amber-500/15 text-amber-300'
                        }`}
                      >
                        {positive ? <ArrowDownLeft className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-white truncate">{tx.source}</p>
                        <p className="text-[11px] text-slate-400">
                          {new Date(tx.timestamp).toLocaleDateString('hi-IN', {
                            day: 'numeric',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                          {tx.verified ? ' · सत्यापित' : ''}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`font-mono font-bold text-sm tabular-nums shrink-0 ${
                        positive ? 'text-emerald-300' : 'text-amber-300'
                      }`}
                    >
                      {positive ? `+${tx.points}` : tx.points}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="lg:col-span-5 surface-card rounded-3xl p-5 sm:p-6 space-y-4">
          <h2 className="text-xl font-bold text-white">
            {language === 'hi' ? 'मोचन नियम (Redemption Rules)' : 'Redemption Rules'}
          </h2>
          <ul className="space-y-3 text-sm text-slate-300 leading-relaxed list-disc pl-5">
            <li>
              {language === 'hi'
                ? 'अंकों को सीधे बैंक खाते में नकद रूप में नहीं बदला जाता।'
                : 'Points cannot be directly withdrawn as cash.'}
            </li>
            <li>
              {language === 'hi'
                ? 'सभी पुरस्कार केवल सत्यापित प्रायोजकों द्वारा उपलब्ध कराए जाते हैं।'
                : 'All rewards are provided exclusively by verified sponsors.'}
            </li>
            <li>
              {language === 'hi'
                ? 'बॉट या अनुचित गतिविधि पाए जाने पर अंक समीक्षा के दौरान रद्द हो सकते हैं।'
                : 'Suspicious or automated activity leads to point review and revocation.'}
            </li>
            <li>
              {language === 'hi'
                ? 'छात्रवृत्ति चयन योग्यता, निष्पक्ष स्कोरिंग और उपलब्ध फंड पर निर्भर करता है।'
                : 'Scholarship selection depends on eligibility, fair play, and available funds.'}
            </li>
            <li>
              {language === 'hi'
                ? 'STUDY2EARN में शामिल होना हमेशा 100% निःशुल्क है।'
                : 'STUDY2EARN is always 100% free to join.'}
            </li>
          </ul>
        </section>
      </div>
    </div>
  );
}
