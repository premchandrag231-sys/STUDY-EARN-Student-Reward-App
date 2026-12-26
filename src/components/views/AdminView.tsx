import { useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  BookOpen,
  Building2,
  CheckCircle2,
  GraduationCap,
  IndianRupee,
  KeyRound,
  Lock,
  Plus,
  ShieldAlert,
  Trash2,
  Users,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { soundFx } from '../../lib/audio';
import type { ApplicationStatus, Difficulty } from '../../types';

type AdminTab = 'overview' | 'payouts' | 'students' | 'content' | 'scholarships' | 'security' | 'sponsors';

export function AdminView({ onGoHome }: { onGoHome?: () => void }) {
  const {
    currentUser,
    accounts,
    games,
    quizQuestions,
    scholarships,
    applications,
    sponsors,
    fraudAlerts,
    withdrawals,
    toggleGameEnabled,
    addQuizQuestion,
    deleteQuizQuestion,
    adjustStudentPoints,
    toggleStudentStatus,
    addScholarship,
    reviewApplication,
    resolveFraudAlert,
    addSponsor,
    toggleSponsorVerified,
    adminProcessWithdrawal,
    adminGrantVerifiedCash,
    adminUnlocked,
    verifyAdminPassword,
    lockAdminPanel,
    changeAdminPassword,
  } = useApp();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [adminPasswordInput, setAdminPasswordInput] = useState('');
  const [adminAuthError, setAdminAuthError] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [currPassInput, setCurrPassInput] = useState('');
  const [newPassInput, setNewPassInput] = useState('');
  const [passChangeError, setPassChangeError] = useState('');
  const [utrInputs, setUtrInputs] = useState<Record<string, string>>({});
  const [failReasons, setFailReasons] = useState<Record<string, string>>({});
  const [grantStudentId, setGrantStudentId] = useState<string>('');
  const [grantAmount, setGrantAmount] = useState<number>(250);
  const [grantSponsor, setGrantSponsor] = useState<string>('');
  // Quiz creator form
  const [qTextHi, setQTextHi] = useState('');
  const [qOpt0, setQOpt0] = useState('');
  const [qOpt1, setQOpt1] = useState('');
  const [qOpt2, setQOpt2] = useState('');
  const [qOpt3, setQOpt3] = useState('');
  const [qCorrect, setQCorrect] = useState(0);
  const [qDiff, setQDiff] = useState<Difficulty>('easy');
  const [qExpl, setQExpl] = useState('');

  // Scholarship creator
  const [schTitle, setSchTitle] = useState('');
  const [schAmount, setSchAmount] = useState(4000);
  const [schMinPts, setSchMinPts] = useState(120);
  const [schEligibility, setSchEligibility] = useState('');
  const [schSeats, setSchSeats] = useState(20);
  const [schDeadline, setSchDeadline] = useState('2027-05-31');

  // Sponsor creator
  const [spName, setSpName] = useState('');
  const [spFocus, setSpFocus] = useState('');
  const [spFund, setSpFund] = useState(100000);

  // Strict Role Gate — normal users cannot see or unlock Admin Panel
  if (!currentUser || currentUser.role !== 'admin') {
    return (
      <div className="surface-card-elevated rounded-3xl p-8 max-w-md mx-auto text-center space-y-4">
        <ShieldAlert className="w-10 h-10 text-rose-400 mx-auto" />
        <h2 className="text-2xl font-bold text-white">पहुँच प्रतिबंधित (Access Denied)</h2>
        <p className="text-sm text-slate-300">
          यह अनुभाग केवल अधिकृत प्रशासकों (Admin) के लिए है। सामान्य उपयोगकर्ताओं के लिए डेमो या सीधी पहुँच उपलब्ध नहीं है।
        </p>
        {onGoHome && (
          <button
            type="button"
            onClick={onGoHome}
            className="btn-3d-navy rounded-xl px-6 py-2.5 text-sm cursor-pointer"
          >
            होम पर लौटें
          </button>
        )}
      </div>
    );
  }

  // Secondary Password Verification Gate inside Admin Panel
  if (!adminUnlocked) {
    const handleUnlock = async (e: React.FormEvent) => {
      e.preventDefault();
      setAdminAuthError('');
      setVerifying(true);
      try {
        const res = await verifyAdminPassword(adminPasswordInput);
        if (!res.ok) {
          setAdminAuthError(res.error ?? 'पासवर्ड सत्यापन असफल।');
        } else {
          setAdminPasswordInput('');
        }
      } finally {
        setVerifying(false);
      }
    };

    return (
      <div className="surface-card-elevated rounded-3xl p-8 max-w-md mx-auto space-y-5 animate-view-in">
        <div className="text-center space-y-2">
          <div className="w-14 h-14 rounded-2xl bg-violet-600/20 border border-violet-400/40 flex items-center justify-center mx-auto">
            <Lock className="w-7 h-7 text-amber-300" />
          </div>
          <h2 className="text-2xl font-bold text-white">एडमिन पासवर्ड सत्यापन</h2>
          <p className="text-xs text-slate-300">
            एडमिन पैनल और भुगतान स्वीकृति नियंत्रण खोलने के लिए अपना प्रशासक पासवर्ड दर्ज करें।
          </p>
        </div>

        <form onSubmit={handleUnlock} className="space-y-4">
          <input
            type="password"
            required
            autoFocus
            value={adminPasswordInput}
            onChange={(e) => setAdminPasswordInput(e.target.value)}
            placeholder="प्रशासक पासवर्ड दर्ज करें"
            className="w-full rounded-xl bg-[#0D142E] border border-slate-700 focus:border-violet-400 focus:outline-none px-4 py-3 text-sm text-white"
          />

          {adminAuthError && (
            <p className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-lg px-3 py-2">
              {adminAuthError}
            </p>
          )}

          <button
            type="submit"
            disabled={verifying || !adminPasswordInput}
            className="btn-3d-gold w-full rounded-xl py-3 text-sm cursor-pointer disabled:opacity-50"
          >
            {verifying ? 'सत्यापित हो रहा है...' : 'एडमिन पैनल अनलॉक करें'}
          </button>
        </form>
      </div>
    );
  }

  const studentAccounts = accounts.filter((a) => a.role === 'student');
  const unresolvedAlerts = fraudAlerts.filter((a) => !a.resolved).length;
  const pendingApps = applications.filter((a) => a.status === 'under_review').length;
  const pendingWithdrawals = withdrawals.filter((w) => w.status === 'pending').length;
  const totalPaidOutInr = withdrawals
    .filter((w) => w.status === 'successful')
    .reduce((sum, w) => sum + w.amountInr, 0);
  const totalPointsIssued = studentAccounts.reduce((s, a) => s + a.totalPoints, 0);
  const totalFund = sponsors.reduce((s, sp) => s + sp.committedFundInr, 0);

  const handleAddQuiz = (e: React.FormEvent) => {
    e.preventDefault();
    if (!qTextHi.trim() || !qOpt0.trim() || !qOpt1.trim()) return;
    const opts = [qOpt0.trim(), qOpt1.trim(), qOpt2.trim() || 'विकल्प 3', qOpt3.trim() || 'विकल्प 4'];
    addQuizQuestion({
      category: 'gk',
      difficulty: qDiff,
      questionHi: qTextHi.trim(),
      questionEn: qTextHi.trim(),
      optionsHi: opts,
      optionsEn: opts,
      correctIndex: qCorrect,
      explanationHi: qExpl.trim() || 'सही उत्तर ऊपर दर्शाया गया है।',
      explanationEn: qExpl.trim() || 'Correct option highlighted above.',
    });
    setQTextHi('');
    setQOpt0('');
    setQOpt1('');
    setQOpt2('');
    setQOpt3('');
    setQExpl('');
  };

  const handleAddScholarship = (e: React.FormEvent) => {
    e.preventDefault();
    if (!schTitle.trim()) return;
    const firstSponsor = sponsors[0];
    addScholarship({
      titleHi: schTitle.trim(),
      titleEn: schTitle.trim(),
      sponsorId: firstSponsor?.id ?? 'sp_1',
      sponsorName: firstSponsor?.name ?? 'सत्यापित शिक्षा ट्रस्ट',
      amountInr: Number(schAmount) || 3000,
      minPointsRequired: Number(schMinPts) || 100,
      eligibilityHi: schEligibility.trim() || 'न्यूनतम पुरस्कार अंक और निष्पक्ष स्कोरिंग रिकॉर्ड आवश्यक।',
      eligibilityEn: schEligibility.trim() || 'Minimum verified points and clean fair-play record.',
      deadline: schDeadline,
      seats: Number(schSeats) || 15,
      verified: true,
      active: true,
    });
    setSchTitle('');
    setSchEligibility('');
  };

  const handleAddSponsor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!spName.trim()) return;
    addSponsor({
      name: spName.trim(),
      focusHi: spFocus.trim() || 'शैक्षिक सहायता एवं छात्रवृत्ति',
      focusEn: spFocus.trim() || 'Educational support & scholarships',
      committedFundInr: Number(spFund) || 100000,
      verified: true,
      websiteLabel: 'सत्यापित भागीदार',
    });
    setSpName('');
    setSpFocus('');
  };

  const tabs: { id: AdminTab; label: string; icon: typeof BarChart3 }[] = [
    { id: 'overview', label: 'ओवरव्यू व रिपोर्ट', icon: BarChart3 },
    { id: 'payouts', label: `भुगतान स्वीकृति (${pendingWithdrawals})`, icon: IndianRupee },
    { id: 'students', label: 'छात्र खाते', icon: Users },
    { id: 'content', label: 'गेम्स व क्विज़', icon: BookOpen },
    { id: 'scholarships', label: `छात्रवृत्ति (${pendingApps})`, icon: GraduationCap },
    { id: 'security', label: `संदिग्ध गतिविधि (${unresolvedAlerts})`, icon: AlertTriangle },
    { id: 'sponsors', label: 'प्रायोजक', icon: Building2 },
  ];

  return (
    <div className="space-y-6 animate-view-in">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white">STUDY2EARN एडमिन पैनल</h1>
          <p className="text-sm text-slate-400">
            छात्र खाते, प्रश्न बैंक, छात्रवृत्ति समीक्षा, एंटी-फ्रॉड अलर्ट और प्रायोजक प्रबंधन।
          </p>
        </div>
        <button
          type="button"
          onClick={lockAdminPanel}
          className="btn-3d-navy rounded-xl px-4 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Lock className="w-3.5 h-3.5 text-amber-300" />
          पैनल लॉक करें
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#111936] border border-slate-800 rounded-2xl">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                soundFx.click();
                setTab(t.id);
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                active ? 'bg-violet-600 text-white shadow' : 'text-slate-300 hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Overview & Reports */}
      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="surface-card rounded-2xl p-5">
              <p className="text-xs text-slate-400">पंजीकृत छात्र</p>
              <p className="text-3xl font-bold font-mono text-white tabular-nums mt-1">{studentAccounts.length}</p>
            </div>
            <div className="surface-card rounded-2xl p-5">
              <p className="text-xs text-slate-400">कुल जारी अंक</p>
              <p className="text-3xl font-bold font-mono text-amber-300 tabular-nums mt-1">{totalPointsIssued}</p>
            </div>
            <div className="surface-card rounded-2xl p-5">
              <p className="text-xs text-slate-400">समीक्षाधीन आवेदन</p>
              <p className="text-3xl font-bold font-mono text-violet-300 tabular-nums mt-1">{pendingApps}</p>
            </div>
            <div className="surface-card rounded-2xl p-5">
              <p className="text-xs text-slate-400">कुल शिक्षा कोष</p>
              <p className="text-2xl sm:text-3xl font-bold font-mono text-emerald-300 tabular-nums mt-1">
                ₹{(totalFund / 100000).toFixed(1)}L
              </p>
            </div>
          </div>

          <div className="surface-card rounded-3xl p-6 space-y-4">
            <h2 className="text-lg font-bold text-white">विषयवार सक्रिय गेम्स रिपोर्ट</h2>
            <div className="space-y-3">
              {games.map((g) => (
                <div key={g.id} className="flex items-center gap-4 text-xs">
                  <span className="w-40 text-slate-200 truncate font-medium">{g.titleHi}</span>
                  <div className="flex-1 h-2.5 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${g.enabled ? Math.min(100, g.baseReward * 2) : 8}%`,
                        background: `linear-gradient(90deg, ${g.accentFrom}, ${g.accentTo})`,
                      }}
                    />
                  </div>
                  <span className="w-16 text-right font-mono text-amber-300 tabular-nums">
                    {g.baseReward} pts
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Students Management */}
      {tab === 'students' && (
        <div className="surface-card rounded-3xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#0D142E] text-xs text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-3.5 px-4">छात्र (Alias)</th>
                  <th className="py-3.5 px-4">कक्षा / शहर</th>
                  <th className="py-3.5 px-4">कुल अंक</th>
                  <th className="py-3.5 px-4">स्थिति</th>
                  <th className="py-3.5 px-4 text-right">कार्रवाई</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {studentAccounts.map((st) => (
                  <tr key={st.id}>
                    <td className="py-3.5 px-4 font-semibold text-white">{st.publicAlias}</td>
                    <td className="py-3.5 px-4 text-slate-400">{st.grade} · {st.city}</td>
                    <td className="py-3.5 px-4 font-mono text-amber-300 tabular-nums">{st.totalPoints}</td>
                    <td className="py-3.5 px-4">
                      <span className={`text-xs font-medium ${st.status === 'active' ? 'text-emerald-300' : 'text-rose-300'}`}>
                        {st.status === 'active' ? 'सक्रिय' : 'निलंबित'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => adjustStudentPoints(st.id, 50, 'शैक्षिक प्रोत्साहन')}
                          className="btn-3d-emerald rounded-lg px-2.5 py-1 text-xs cursor-pointer"
                        >
                          +50 अंक
                        </button>
                        <button
                          type="button"
                          onClick={() => adjustStudentPoints(st.id, -20, 'त्रुटि सुधार')}
                          className="btn-3d-navy rounded-lg px-2.5 py-1 text-xs cursor-pointer"
                        >
                          -20
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleStudentStatus(st.id)}
                          className="btn-3d-navy rounded-lg px-2.5 py-1 text-xs cursor-pointer"
                        >
                          {st.status === 'active' ? 'रोकें' : 'सक्रिय करें'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Games & Quiz Questions */}
      {tab === 'content' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form onSubmit={handleAddQuiz} className="lg:col-span-6 surface-card rounded-3xl p-6 space-y-4">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Plus className="w-5 h-5 text-amber-300" />
              नया क्विज़ प्रश्न जोड़ें
            </h2>
            <textarea
              rows={2}
              required
              value={qTextHi}
              onChange={(e) => setQTextHi(e.target.value)}
              placeholder="प्रश्न यहाँ लिखें (सामान्य ज्ञान क्विज़ में तुरंत जुड़ेगा)..."
              className="w-full rounded-xl bg-[#0D142E] border border-slate-700 px-4 py-2.5 text-sm text-white focus:border-violet-400 focus:outline-none resize-none"
            />
            <div className="grid grid-cols-2 gap-3">
              <input required value={qOpt0} onChange={(e) => setQOpt0(e.target.value)} placeholder="विकल्प A" className="rounded-xl bg-[#0D142E] border border-slate-700 px-3 py-2 text-xs text-white" />
              <input required value={qOpt1} onChange={(e) => setQOpt1(e.target.value)} placeholder="विकल्प B" className="rounded-xl bg-[#0D142E] border border-slate-700 px-3 py-2 text-xs text-white" />
              <input value={qOpt2} onChange={(e) => setQOpt2(e.target.value)} placeholder="विकल्प C" className="rounded-xl bg-[#0D142E] border border-slate-700 px-3 py-2 text-xs text-white" />
              <input value={qOpt3} onChange={(e) => setQOpt3(e.target.value)} placeholder="विकल्प D" className="rounded-xl bg-[#0D142E] border border-slate-700 px-3 py-2 text-xs text-white" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <select value={qCorrect} onChange={(e) => setQCorrect(Number(e.target.value))} className="rounded-xl bg-[#0D142E] border border-slate-700 px-3 py-2 text-xs text-white">
                <option value={0}>सही: विकल्प A</option>
                <option value={1}>सही: विकल्प B</option>
                <option value={2}>सही: विकल्प C</option>
                <option value={3}>सही: विकल्प D</option>
              </select>
              <select value={qDiff} onChange={(e) => setQDiff(e.target.value as Difficulty)} className="rounded-xl bg-[#0D142E] border border-slate-700 px-3 py-2 text-xs text-white">
                <option value="easy">आसान</option>
                <option value="medium">मध्यम</option>
                <option value="hard">कठिन</option>
              </select>
            </div>
            <input value={qExpl} onChange={(e) => setQExpl(e.target.value)} placeholder="संक्षिप्त व्याख्या (वैकल्पिक)" className="w-full rounded-xl bg-[#0D142E] border border-slate-700 px-4 py-2 text-xs text-white" />
            <button type="submit" className="btn-3d-gold rounded-xl px-5 py-2.5 text-sm cursor-pointer">
              प्रश्न बैंक में जोड़ें
            </button>
          </form>

          <div className="lg:col-span-6 space-y-5">
            <div className="surface-card rounded-3xl p-5 space-y-3">
              <h3 className="font-bold text-white">गेम सक्रियण नियंत्रण</h3>
              <div className="grid grid-cols-2 gap-2.5">
                {games.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => toggleGameEnabled(g.id)}
                    className={`rounded-xl border px-3 py-2.5 text-xs text-left flex items-center justify-between cursor-pointer ${
                      g.enabled ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-100' : 'bg-[#0D142E] border-slate-800 text-slate-400'
                    }`}
                  >
                    <span className="truncate">{g.titleHi}</span>
                    <span className="font-mono">{g.enabled ? 'ON' : 'OFF'}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="surface-card rounded-3xl p-5 space-y-3 max-h-[300px] overflow-y-auto">
              <h3 className="font-bold text-white">मौजूदा प्रश्न ({quizQuestions.length})</h3>
              {quizQuestions.map((q) => (
                <div key={q.id} className="flex items-start justify-between gap-2 text-xs border-b border-slate-800 pb-2.5">
                  <p className="text-slate-200">{q.questionHi}</p>
                  <button
                    type="button"
                    onClick={() => deleteQuizQuestion(q.id)}
                    className="text-rose-400 hover:text-rose-300 shrink-0 cursor-pointer"
                    aria-label="हटाएं"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Scholarships & Application Reviews */}
      {tab === 'scholarships' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 surface-card rounded-3xl p-6 space-y-4">
            <h2 className="text-lg font-bold text-white">छात्रवृत्ति आवेदन समीक्षा ({applications.length})</h2>
            <div className="space-y-3">
              {applications.map((ap) => (
                <div key={ap.id} className="rounded-2xl bg-[#0D142E] border border-slate-800 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-bold text-white">{ap.scholarshipTitle}</p>
                      <p className="text-xs text-slate-400">
                        {ap.studentAlias} · {ap.studentGrade} · {ap.studentPointsAtApply} अंक
                      </p>
                    </div>
                    <span className="text-xs font-medium text-amber-300">
                      {ap.status === 'approved' ? 'स्वीकृत' : ap.status === 'rejected' ? 'अस्वीकृत' : ap.status === 'needs_info' ? 'जानकारी अपेक्षित' : 'समीक्षाधीन'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300">{ap.schoolName} — {ap.academicGoal}</p>
                  <div className="flex flex-wrap gap-2">
                    {(['approved', 'needs_info', 'rejected'] as ApplicationStatus[]).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() =>
                          reviewApplication(
                            ap.id,
                            st,
                            st === 'approved'
                              ? 'योग्यता व निष्पक्ष रिकॉर्ड सत्यापित।'
                              : st === 'needs_info'
                                ? 'कृपया विद्यालय प्रमाणपत्र संलग्न करें।'
                                : 'इस चरण की पात्रता पूर्ण नहीं।'
                          )
                        }
                        className={`rounded-lg px-3 py-1.5 text-xs cursor-pointer ${
                          st === 'approved' ? 'btn-3d-emerald' : 'btn-3d-navy'
                        }`}
                      >
                        {st === 'approved' ? 'स्वीकृत करें' : st === 'needs_info' ? 'जानकारी मांगें' : 'अस्वीकृत'}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <form onSubmit={handleAddScholarship} className="lg:col-span-5 surface-card rounded-3xl p-6 space-y-4">
            <h2 className="text-lg font-bold text-white">नई सत्यापित छात्रवृत्ति जोड़ें</h2>
            <input required value={schTitle} onChange={(e) => setSchTitle(e.target.value)} placeholder="छात्रवृत्ति का नाम" className="w-full rounded-xl bg-[#0D142E] border border-slate-700 px-4 py-2.5 text-sm text-white" />
            <div className="grid grid-cols-2 gap-3">
              <input type="number" min={500} value={schAmount} onChange={(e) => setSchAmount(Number(e.target.value))} placeholder="राशि (₹)" className="rounded-xl bg-[#0D142E] border border-slate-700 px-3 py-2 text-xs text-white" />
              <input type="number" min={50} value={schMinPts} onChange={(e) => setSchMinPts(Number(e.target.value))} placeholder="न्यूनतम अंक" className="rounded-xl bg-[#0D142E] border border-slate-700 px-3 py-2 text-xs text-white" />
              <input type="number" min={1} value={schSeats} onChange={(e) => setSchSeats(Number(e.target.value))} placeholder="सीटें" className="rounded-xl bg-[#0D142E] border border-slate-700 px-3 py-2 text-xs text-white" />
              <input type="date" value={schDeadline} onChange={(e) => setSchDeadline(e.target.value)} className="rounded-xl bg-[#0D142E] border border-slate-700 px-3 py-2 text-xs text-white" />
            </div>
            <textarea rows={2} value={schEligibility} onChange={(e) => setSchEligibility(e.target.value)} placeholder="पात्रता विवरण..." className="w-full rounded-xl bg-[#0D142E] border border-slate-700 px-4 py-2 text-xs text-white resize-none" />
            <button type="submit" className="btn-3d-gold w-full rounded-xl py-2.5 text-sm cursor-pointer">
              शिक्षा निधि में प्रकाशित करें ({scholarships.length})
            </button>
          </form>
        </div>
      )}

      {/* Suspicious Activity Monitor & Change Admin Password */}
      {tab === 'security' && (
        <div className="space-y-6">
          <div className="surface-card rounded-3xl p-6 space-y-4">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-300" />
              संदिग्ध गतिविधि एवं एंटी-फ्रॉड निगरानी
            </h2>
            {fraudAlerts.length === 0 ? (
              <p className="text-sm text-slate-400">कोई संदिग्ध गतिविधि दर्ज नहीं है।</p>
            ) : (
              <div className="space-y-3">
                {fraudAlerts.map((al) => (
                  <div
                    key={al.id}
                    className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      al.resolved ? 'bg-[#0D142E] border-slate-800 opacity-65' : 'bg-rose-500/10 border-rose-500/35'
                    }`}
                  >
                    <div className="space-y-1">
                      <p className="font-semibold text-sm text-white">
                        {al.reason} · <span className="text-amber-300">{al.studentAlias}</span>
                      </p>
                      <p className="text-xs text-slate-300">{al.details}</p>
                      <p className="text-[11px] text-slate-400">
                        गंभीरता: {al.severity.toUpperCase()} · {new Date(al.timestamp).toLocaleString('hi-IN')}
                      </p>
                    </div>
                    {al.resolved ? (
                      <span className="text-xs text-emerald-400 inline-flex items-center gap-1 shrink-0">
                        <CheckCircle2 className="w-4 h-4" /> हल किया गया
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => resolveFraudAlert(al.id)}
                        className="btn-3d-navy rounded-xl px-4 py-2 text-xs shrink-0 cursor-pointer"
                      >
                        समीक्षित चिह्नित करें
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setPassChangeError('');
              const res = await changeAdminPassword(currPassInput, newPassInput);
              if (!res.ok) {
                setPassChangeError(res.error ?? 'पासवर्ड नहीं बदला जा सका।');
              } else {
                setCurrPassInput('');
                setNewPassInput('');
              }
            }}
            className="surface-card rounded-3xl p-6 space-y-4 max-w-lg"
          >
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <KeyRound className="w-5 h-5 text-violet-300" />
              एडमिन पासवर्ड बदलें
            </h3>
            <p className="text-xs text-slate-400">
              सुरक्षा के लिए कम से कम 8 अक्षरों का मजबूत पासवर्ड रखें (SHA-256 साल्टेड हैश में सुरक्षित)।
            </p>
            <input
              type="password"
              required
              value={currPassInput}
              onChange={(e) => setCurrPassInput(e.target.value)}
              placeholder="वर्तमान एडमिन पासवर्ड"
              className="w-full rounded-xl bg-[#0D142E] border border-slate-700 px-4 py-2.5 text-sm text-white focus:border-violet-400 focus:outline-none"
            />
            <input
              type="password"
              required
              minLength={8}
              value={newPassInput}
              onChange={(e) => setNewPassInput(e.target.value)}
              placeholder="नया एडमिन पासवर्ड (न्यूनतम 8 अक्षर)"
              className="w-full rounded-xl bg-[#0D142E] border border-slate-700 px-4 py-2.5 text-sm text-white focus:border-violet-400 focus:outline-none"
            />
            {passChangeError && (
              <p className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-lg px-3 py-2">
                {passChangeError}
              </p>
            )}
            <button type="submit" className="btn-3d-violet rounded-xl px-5 py-2.5 text-sm cursor-pointer">
              पासवर्ड अपडेट करें
            </button>
          </form>
        </div>
      )}

      {/* Sponsors */}
      {tab === 'sponsors' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 surface-card rounded-3xl p-6 space-y-3">
            <h2 className="text-lg font-bold text-white">पंजीकृत प्रायोजक ({sponsors.length})</h2>
            {sponsors.map((sp) => (
              <div key={sp.id} className="rounded-2xl bg-[#0D142E] border border-slate-800 p-4 flex items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-white">{sp.name}</p>
                  <p className="text-xs text-slate-400">{sp.focusHi}</p>
                  <p className="text-xs font-mono text-amber-300 mt-1 tabular-nums">
                    प्रतिबद्ध फंड: ₹{sp.committedFundInr.toLocaleString('en-IN')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => toggleSponsorVerified(sp.id)}
                  className={`rounded-xl px-3.5 py-2 text-xs cursor-pointer ${
                    sp.verified ? 'btn-3d-emerald' : 'btn-3d-navy'
                  }`}
                >
                  {sp.verified ? 'सत्यापित' : 'असत्यापित'}
                </button>
              </div>
            ))}
          </div>

          <form onSubmit={handleAddSponsor} className="lg:col-span-5 surface-card rounded-3xl p-6 space-y-4">
            <h2 className="text-lg font-bold text-white">नया प्रायोजक जोड़ें</h2>
            <input required value={spName} onChange={(e) => setSpName(e.target.value)} placeholder="प्रायोजक ट्रस्ट / संस्था का नाम" className="w-full rounded-xl bg-[#0D142E] border border-slate-700 px-4 py-2.5 text-sm text-white" />
            <input value={spFocus} onChange={(e) => setSpFocus(e.target.value)} placeholder="सहायता का क्षेत्र" className="w-full rounded-xl bg-[#0D142E] border border-slate-700 px-4 py-2.5 text-sm text-white" />
            <input type="number" min={10000} value={spFund} onChange={(e) => setSpFund(Number(e.target.value))} placeholder="प्रतिबद्ध कोष (₹)" className="w-full rounded-xl bg-[#0D142E] border border-slate-700 px-4 py-2.5 text-sm text-white" />
            <button type="submit" className="btn-3d-gold w-full rounded-xl py-2.5 text-sm cursor-pointer">
              प्रायोजक जोड़ें
            </button>
          </form>
        </div>
      )}

      {/* Admin Payment Approval & Verified Cash Grant */}
      {tab === 'payouts' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="surface-card rounded-2xl p-4">
              <p className="text-xs text-slate-400">लंबित भुगतान</p>
              <p className="text-2xl font-bold font-mono text-amber-300 tabular-nums mt-1">{pendingWithdrawals}</p>
            </div>
            <div className="surface-card rounded-2xl p-4">
              <p className="text-xs text-slate-400">कुल सफल भुगतान</p>
              <p className="text-2xl font-bold font-mono text-emerald-300 tabular-nums mt-1">
                ₹{totalPaidOutInr.toLocaleString('en-IN')}
              </p>
            </div>
            <div className="surface-card rounded-2xl p-4">
              <p className="text-xs text-slate-400">असफल / वापस</p>
              <p className="text-2xl font-bold font-mono text-rose-300 tabular-nums mt-1">
                {withdrawals.filter((w) => w.status === 'failed').length}
              </p>
            </div>
            <div className="surface-card rounded-2xl p-4">
              <p className="text-xs text-slate-400">शेष वास्तविक फंड</p>
              <p className="text-2xl font-bold font-mono text-white tabular-nums mt-1">
                ₹{Math.max(0, totalFund - totalPaidOutInr).toLocaleString('en-IN')}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 surface-card rounded-3xl p-5 sm:p-6 space-y-4">
              <h2 className="text-lg font-bold text-white">निकासी भुगतान स्वीकृति कतार</h2>
              <p className="text-xs text-slate-400">
                छात्र सुरक्षा हेतु बैंक खाता / UPI विवरण केवल मास्क रूप में दिखते हैं। असफल करने पर पूरी राशि छात्र के बैलेंस में स्वतः वापस हो जाती है।
              </p>

              {withdrawals.length === 0 ? (
                <p className="text-sm text-slate-400 py-8 text-center">अभी कोई निकासी अनुरोध नहीं है।</p>
              ) : (
                <div className="space-y-3">
                  {withdrawals.map((wd) => {
                    const actionable = wd.status === 'pending' || wd.status === 'awaiting_guardian';
                    return (
                      <div key={wd.id} className="rounded-2xl bg-[#0D142E] border border-slate-800 p-4 space-y-3">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <p className="font-bold text-white text-base font-mono tabular-nums">
                              ₹{wd.amountInr.toLocaleString('en-IN')}{' '}
                              <span className="text-xs font-sans font-normal text-slate-300">
                                · {wd.studentAlias} ({wd.method.toUpperCase()})
                              </span>
                            </p>
                            <p className="text-xs text-slate-400 font-mono mt-0.5">
                              {wd.accountHolderName} · {wd.maskedDestination}
                              {wd.ifscCode ? ` · ${wd.ifscCode}` : ''}
                            </p>
                            <p className="text-[11px] text-slate-400 mt-0.5">
                              {wd.fundingSource} · अभिभावक सहमति: {wd.guardianApproved ? 'सत्यापित' : 'लंबित'} · सुरक्षा OTP: {wd.securityVerified ? 'सत्यापित' : 'नहीं'}
                            </p>
                          </div>
                          <span
                            className={`text-xs font-medium px-2.5 py-1 rounded-lg border ${
                              wd.status === 'successful'
                                ? 'text-emerald-300 border-emerald-500/40 bg-emerald-500/10'
                                : wd.status === 'failed'
                                  ? 'text-rose-300 border-rose-500/40 bg-rose-500/10'
                                  : wd.status === 'awaiting_guardian'
                                    ? 'text-violet-200 border-violet-500/40 bg-violet-500/10'
                                    : 'text-amber-300 border-amber-500/40 bg-amber-500/10'
                            }`}
                          >
                            {wd.status === 'successful'
                              ? 'सफल'
                              : wd.status === 'failed'
                                ? 'असफल (वापस)'
                                : wd.status === 'awaiting_guardian'
                                  ? 'अभिभावक लंबित'
                                  : 'समीक्षाधीन'}
                          </span>
                        </div>

                        {wd.utrReference && (
                          <p className="text-xs font-mono text-emerald-300">UTR: {wd.utrReference}</p>
                        )}
                        {wd.failureReason && (
                          <p className="text-xs text-rose-200">{wd.failureReason}</p>
                        )}

                        {actionable && (
                          <div className="space-y-2.5 pt-2 border-t border-slate-800">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              <input
                                type="text"
                                value={utrInputs[wd.id] ?? ''}
                                onChange={(e) => setUtrInputs((prev) => ({ ...prev, [wd.id]: e.target.value }))}
                                placeholder="UTR / संदर्भ संख्या (वैकल्पिक)"
                                className="rounded-lg bg-[#121a3a] border border-slate-700 px-3 py-1.5 text-xs font-mono text-white"
                              />
                              <input
                                type="text"
                                value={failReasons[wd.id] ?? ''}
                                onChange={(e) => setFailReasons((prev) => ({ ...prev, [wd.id]: e.target.value }))}
                                placeholder="असफल / अस्वीकृति का कारण"
                                className="rounded-lg bg-[#121a3a] border border-slate-700 px-3 py-1.5 text-xs text-white"
                              />
                            </div>
                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                disabled={!wd.guardianApproved}
                                onClick={() =>
                                  adminProcessWithdrawal(wd.id, 'successful', {
                                    utrReference: utrInputs[wd.id],
                                  })
                                }
                                className="btn-3d-emerald rounded-lg px-3.5 py-1.5 text-xs cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                              >
                                भुगतान स्वीकृत करें (सफल)
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  adminProcessWithdrawal(wd.id, 'failed', {
                                    failureReason: failReasons[wd.id],
                                  })
                                }
                                className="btn-3d-navy rounded-lg px-3.5 py-1.5 text-xs text-rose-300 cursor-pointer"
                              >
                                असफल चिह्नित व रिफंड करें
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Grant Verified Sponsor-Backed Cash Reward */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const stuId = grantStudentId || studentAccounts[0]?.id;
                const spName = grantSponsor || sponsors.find((s) => s.verified)?.name || 'सत्यापित प्रायोजक कोष';
                if (!stuId || grantAmount <= 0) return;
                adminGrantVerifiedCash(stuId, grantAmount, spName);
              }}
              className="lg:col-span-4 surface-card rounded-3xl p-5 sm:p-6 space-y-4 h-fit"
            >
              <h3 className="text-lg font-bold text-white">सत्यापित नकद पुरस्कार जोड़ें</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                केवल वास्तविक प्रायोजक कोष से समर्थित स्वीकृत नकद सहायता ही प्रदान करें। अभ्यास अंकों को सीधे नकद में नहीं बदला जाता।
              </p>
              <div>
                <label className="block text-xs text-slate-300 mb-1">छात्र चुनें</label>
                <select
                  value={grantStudentId || studentAccounts[0]?.id || ''}
                  onChange={(e) => setGrantStudentId(e.target.value)}
                  className="w-full rounded-xl bg-[#0D142E] border border-slate-700 px-3 py-2 text-xs text-white"
                >
                  {studentAccounts.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.publicAlias} (₹{st.verifiedCashBalanceInr})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">प्रायोजक कोष स्रोत</label>
                <select
                  value={grantSponsor || sponsors.find((s) => s.verified)?.name || ''}
                  onChange={(e) => setGrantSponsor(e.target.value)}
                  className="w-full rounded-xl bg-[#0D142E] border border-slate-700 px-3 py-2 text-xs text-white"
                >
                  {sponsors.filter((s) => s.verified).map((sp) => (
                    <option key={sp.id} value={sp.name}>
                      {sp.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">स्वीकृत राशि (₹)</label>
                <input
                  type="number"
                  min={50}
                  max={10000}
                  value={grantAmount}
                  onChange={(e) => setGrantAmount(Number(e.target.value))}
                  className="w-full rounded-xl bg-[#0D142E] border border-slate-700 px-3 py-2 text-sm font-mono text-white"
                />
              </div>
              <button type="submit" className="btn-3d-gold w-full rounded-xl py-2.5 text-sm cursor-pointer">
                सत्यापित नकद क्रेडिट करें
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
