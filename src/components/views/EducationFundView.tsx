import { useState } from 'react';
import { CheckCircle2, Clock, GraduationCap, ShieldCheck, X, AlertCircle } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ASSETS } from '../../data/seedData';
import type { ApplicationStatus, Scholarship } from '../../types';
import { GoldCoinIcon } from '../ui/CoinBadge';
import { SafeImage } from '../ui/SafeImage';

const STATUS_META: Record<ApplicationStatus, { labelHi: string; labelEn: string; cls: string }> = {
  under_review: { labelHi: 'समीक्षाधीन', labelEn: 'Under Review', cls: 'text-amber-300 bg-amber-500/15 border-amber-400/40' },
  approved: { labelHi: 'स्वीकृत', labelEn: 'Approved', cls: 'text-emerald-300 bg-emerald-500/15 border-emerald-400/40' },
  needs_info: { labelHi: 'अतिरिक्त जानकारी आवश्यक', labelEn: 'Needs Info', cls: 'text-sky-300 bg-sky-500/15 border-sky-400/40' },
  rejected: { labelHi: 'अस्वीकृत', labelEn: 'Rejected', cls: 'text-rose-300 bg-rose-500/15 border-rose-400/40' },
};

export function EducationFundView({ onOpenAuth }: { onOpenAuth: () => void }) {
  const { currentUser, language, scholarships, applications, sponsors, applyScholarship } = useApp();
  const [selectedSch, setSelectedSch] = useState<Scholarship | null>(null);
  const [schoolName, setSchoolName] = useState('');
  const [academicGoal, setAcademicGoal] = useState('');
  const [guardianConfirmed, setGuardianConfirmed] = useState(currentUser?.guardian.guardianConsentGiven ?? false);
  const [formError, setFormError] = useState('');

  const activeScholarships = scholarships.filter((s) => s.active);
  const userApps = currentUser ? applications.filter((a) => a.studentId === currentUser.id) : [];
  const approvedAwards = userApps.filter((a) => a.status === 'approved');
  const totalCommittedFund = sponsors.filter((s) => s.verified).reduce((sum, s) => sum + s.committedFundInr, 0);

  const openApply = (sch: Scholarship) => {
    if (!currentUser) {
      onOpenAuth();
      return;
    }
    setSelectedSch(sch);
    setSchoolName('');
    setAcademicGoal('');
    setGuardianConfirmed(currentUser.guardian.guardianConsentGiven);
    setFormError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSch) return;
    if (!schoolName.trim() || !academicGoal.trim()) {
      setFormError('कृपया विद्यालय का नाम और अपना शैक्षिक लक्ष्य लिखें।');
      return;
    }
    const res = applyScholarship({
      scholarshipId: selectedSch.id,
      schoolName,
      academicGoal,
      guardianConfirmed,
    });
    if (!res.ok) {
      setFormError(res.message);
      return;
    }
    setSelectedSch(null);
  };

  return (
    <div className="space-y-7 animate-view-in">
      {/* Hero Banner */}
      <section className="relative rounded-3xl overflow-hidden border border-violet-500/30 min-h-[220px] flex items-end">
        <SafeImage
          src={ASSETS.educationFund}
          alt="शिक्षा निधि"
          fallbackTitle="Education Fund"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#080D1F]/95 via-[#0f1636]/85 to-[#080D1F]/40" />
        <div className="relative z-10 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6 w-full">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-medium text-emerald-300 inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" />
              {language === 'hi'
                ? '100% प्रायोजक-वित्तपोषित व सत्यापित शिक्षा निधि'
                : '100% Sponsor-Funded & Verified Education Fund'}
            </p>
            <h1 className="text-2xl sm:text-4xl font-bold text-white text-balance">
              {language === 'hi' ? 'शिक्षा निधि एवं छात्रवृत्ति सहायता' : 'Education Fund & Scholarships'}
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              {language === 'hi'
                ? 'उपलब्ध छात्रवृत्तियों की पात्रता पढ़ें, निःशुल्क आवेदन करें और आवेदन की स्थिति ट्रैक करें। कभी भी गारंटीकृत कमाई का वादा नहीं किया जाता।'
                : 'Review eligibility, apply free for educational grants, and track application status. No guaranteed earnings are ever promised.'}
            </p>
          </div>
          <div className="rounded-2xl bg-[#0D142E]/90 border border-amber-400/35 px-5 py-3.5 shrink-0">
            <p className="text-xs text-slate-400">
              {language === 'hi' ? 'सत्यापित कुल शिक्षा कोष' : 'Verified Committed Fund'}
            </p>
            <p className="text-2xl font-bold font-mono text-amber-300 tabular-nums">
              ₹{totalCommittedFund.toLocaleString('en-IN')}
            </p>
          </div>
        </div>
      </section>

      {/* Scholarships Grid */}
      <section className="space-y-4">
        <h2 className="text-xl sm:text-2xl font-bold text-white">
          {language === 'hi' ? 'उपलब्ध सत्यापित छात्रवृत्तियाँ' : 'Available Verified Scholarships'}
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {activeScholarships.map((sch) => {
            const alreadyApplied = userApps.some((a) => a.scholarshipId === sch.id);
            const eligiblePoints = (currentUser?.totalPoints ?? 0) >= sch.minPointsRequired;

            return (
              <div key={sch.id} className="surface-card-elevated rounded-2xl p-5 flex flex-col justify-between gap-5">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-medium text-emerald-300 inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {language === 'hi' ? 'सत्यापित' : 'Verified'}
                    </span>
                    <span className="text-xs text-slate-400 tabular-nums">
                      {language === 'hi' ? `${sch.seats} सीटें` : `${sch.seats} seats`}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-lg font-bold text-white leading-snug">
                      {language === 'hi' ? sch.titleHi : sch.titleEn}
                    </h3>
                    <p className="text-xs text-violet-300 mt-0.5">{sch.sponsorName}</p>
                  </div>

                  <p className="text-2xl font-extrabold font-mono text-amber-300 tabular-nums">
                    ₹{sch.amountInr.toLocaleString('en-IN')}
                    <span className="text-xs font-sans font-normal text-slate-400 ml-1.5">
                      {language === 'hi' ? 'शैक्षिक सहायता' : 'grant'}
                    </span>
                  </p>

                  <p className="text-xs text-slate-300 leading-relaxed">
                    {language === 'hi' ? sch.eligibilityHi : sch.eligibilityEn}
                  </p>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-400 pt-1 tabular-nums">
                    <span className="inline-flex items-center gap-1 text-amber-200">
                      <GoldCoinIcon size="sm" />
                      {language === 'hi' ? `न्यूनतम ${sch.minPointsRequired} अंक` : `Min ${sch.minPointsRequired} pts`}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {language === 'hi' ? `अंतिम तिथि: ${sch.deadline}` : `Deadline: ${sch.deadline}`}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={alreadyApplied || (!!currentUser && !eligiblePoints)}
                  onClick={() => openApply(sch)}
                  className={`w-full rounded-xl py-3 text-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                    alreadyApplied
                      ? 'btn-3d-navy'
                      : eligiblePoints || !currentUser
                        ? 'btn-3d-gold'
                        : 'btn-3d-navy'
                  }`}
                >
                  {alreadyApplied
                    ? language === 'hi'
                      ? 'आवेदन जमा हो चुका है'
                      : 'Already Applied'
                    : !currentUser
                      ? language === 'hi'
                        ? 'आवेदन हेतु लॉगिन करें'
                        : 'Sign In to Apply'
                      : eligiblePoints
                        ? language === 'hi'
                          ? 'निःशुल्क आवेदन करें'
                          : 'Apply Free'
                        : language === 'hi'
                          ? `${sch.minPointsRequired - currentUser.totalPoints} अंक और अर्जित करें`
                          : `Need ${sch.minPointsRequired - currentUser.totalPoints} more pts`}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Application Tracker & Approved Awards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 surface-card rounded-3xl p-5 sm:p-6 space-y-4">
          <h2 className="text-xl font-bold text-white">
            {language === 'hi' ? 'मेरे आवेदन की स्थिति' : 'My Application Status'}
          </h2>
          {userApps.length === 0 ? (
            <div className="py-8 text-center text-sm text-slate-400">
              {language === 'hi'
                ? 'आपने अभी किसी छात्रवृत्ति के लिए आवेदन नहीं किया है।'
                : 'You have not applied to any scholarship yet.'}
            </div>
          ) : (
            <div className="space-y-3">
              {userApps.map((app) => {
                const meta = STATUS_META[app.status];
                return (
                  <div key={app.id} className="rounded-2xl bg-[#0D142E] border border-slate-800 p-4 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-bold text-white">{app.scholarshipTitle}</p>
                      <span className={`px-2.5 py-1 rounded-lg border text-xs font-medium ${meta.cls}`}>
                        {language === 'hi' ? meta.labelHi : meta.labelEn}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400">
                      {app.schoolName} · {new Date(app.submittedAt).toLocaleDateString('hi-IN')}
                    </p>
                    {app.adminNote && (
                      <p className="text-xs text-violet-200 bg-violet-500/10 border border-violet-500/25 rounded-lg px-3 py-2">
                        {language === 'hi' ? 'समीक्षा टिप्पणी: ' : 'Review note: '}
                        {app.adminNote}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="lg:col-span-5 surface-card rounded-3xl p-5 sm:p-6 space-y-4">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-emerald-300" />
            {language === 'hi' ? 'स्वीकृत पुरस्कार व सत्यापित प्रायोजक' : 'Approved Awards & Sponsors'}
          </h2>

          {approvedAwards.length > 0 ? (
            <div className="space-y-2">
              {approvedAwards.map((aw) => (
                <div key={aw.id} className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-3.5 text-sm text-emerald-100">
                  {aw.scholarshipTitle} — {language === 'hi' ? 'स्वीकृत सहायता' : 'Approved Award'}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-400">
              {language === 'hi' ? 'स्वीकृत पुरस्कार यहाँ दिखाई देंगे।' : 'Approved awards will appear here.'}
            </p>
          )}

          <div className="pt-3 border-t border-slate-800 space-y-3">
            <p className="text-xs font-semibold text-slate-300">
              {language === 'hi' ? 'सत्यापित प्रायोजक भागीदार' : 'Verified Sponsors'}
            </p>
            {sponsors.filter((s) => s.verified).map((sp) => (
              <div key={sp.id} className="flex items-start justify-between gap-3 text-xs">
                <div>
                  <p className="font-semibold text-white">{sp.name}</p>
                  <p className="text-slate-400">{language === 'hi' ? sp.focusHi : sp.focusEn}</p>
                </div>
                <span className="font-mono text-amber-300 tabular-nums shrink-0">
                  ₹{sp.committedFundInr.toLocaleString('en-IN')}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Application Modal */}
      {selectedSch && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-3xl bg-[#111936] border border-violet-500/35 p-6 space-y-5 shadow-2xl animate-view-in">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs text-violet-300">{selectedSch.sponsorName}</p>
                <h3 className="text-xl font-bold text-white mt-0.5">
                  {language === 'hi' ? selectedSch.titleHi : selectedSch.titleEn}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSch(null)}
                className="text-slate-400 hover:text-white p-1 cursor-pointer"
                aria-label="बंद करें"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  {language === 'hi' ? 'विद्यालय / कॉलेज का नाम' : 'School / College Name'}
                </label>
                <input
                  type="text"
                  required
                  value={schoolName}
                  onChange={(e) => setSchoolName(e.target.value)}
                  placeholder="उदा. राजकीय वरिष्ठ माध्यमिक विद्यालय"
                  className="w-full rounded-xl bg-[#0D142E] border border-slate-700 focus:border-violet-400 focus:outline-none px-4 py-2.5 text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  {language === 'hi'
                    ? 'यह छात्रवृत्ति आपकी पढ़ाई में कैसे मदद करेगी?'
                    : 'How will this scholarship support your education?'}
                </label>
                <textarea
                  required
                  rows={3}
                  value={academicGoal}
                  onChange={(e) => setAcademicGoal(e.target.value)}
                  placeholder="अपना शैक्षिक लक्ष्य संक्षेप में लिखें..."
                  className="w-full rounded-xl bg-[#0D142E] border border-slate-700 focus:border-violet-400 focus:outline-none px-4 py-2.5 text-sm text-white resize-none"
                />
              </div>

              <label className="flex items-start gap-2.5 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={guardianConfirmed}
                  onChange={(e) => setGuardianConfirmed(e.target.checked)}
                  className="mt-0.5 accent-violet-500"
                />
                <span>
                  {language === 'hi'
                    ? 'मैं पुष्टि करता/करती हूँ कि दी गई जानकारी सत्य है और (18 वर्ष से कम आयु होने पर) मेरे माता-पिता/अभिभावक की सहमति प्राप्त है।'
                    : 'I confirm this information is truthful and (if under 18) my parent/guardian consents to this application.'}
                </span>
              </label>

              {formError && (
                <p className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-lg px-3 py-2 flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  {formError}
                </p>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedSch(null)}
                  className="btn-3d-navy rounded-xl px-4 py-2.5 text-sm cursor-pointer"
                >
                  {language === 'hi' ? 'रद्द करें' : 'Cancel'}
                </button>
                <button type="submit" className="btn-3d-gold rounded-xl px-5 py-2.5 text-sm cursor-pointer">
                  {language === 'hi' ? 'आवेदन जमा करें' : 'Submit Application'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
