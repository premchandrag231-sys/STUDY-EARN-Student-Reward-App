import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Clock,
  Lock,
  ShieldCheck,
  Smartphone,
  Wallet,
  XCircle,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { soundFx } from '../../lib/audio';
import {
  MAX_SINGLE_WITHDRAWAL_INR,
  MIN_WITHDRAWAL_INR,
  generateVerificationCode,
  maskBankAccount,
  maskUpiId,
  validateBankAccount,
  validateIfscCode,
  validateUpiId,
} from '../../lib/paymentSecurity';
import type { WithdrawalMethod, WithdrawalStatus } from '../../types';

const STATUS_INFO: Record<WithdrawalStatus, { hi: string; en: string; cls: string }> = {
  awaiting_guardian: {
    hi: 'अभिभावक अनुमोदन लंबित',
    en: 'Awaiting Guardian',
    cls: 'text-violet-200 bg-violet-500/15 border-violet-400/40',
  },
  pending: {
    hi: 'लंबित (एडमिन समीक्षा)',
    en: 'Pending Review',
    cls: 'text-amber-200 bg-amber-500/15 border-amber-400/40',
  },
  successful: {
    hi: 'सफल भुगतान',
    en: 'Successful',
    cls: 'text-emerald-200 bg-emerald-500/15 border-emerald-400/40',
  },
  failed: {
    hi: 'असफल (राशि वापस)',
    en: 'Failed (Refunded)',
    cls: 'text-rose-200 bg-rose-500/15 border-rose-400/40',
  },
};

export function WithdrawalSection() {
  const {
    currentUser,
    language,
    sponsors,
    withdrawals,
    requestWithdrawal,
    approveGuardianWithdrawal,
  } = useApp();

  const [method, setMethod] = useState<WithdrawalMethod>('upi');
  const [amount, setAmount] = useState<string>('100');
  const [holderName, setHolderName] = useState<string>(currentUser?.name ?? '');
  const [upiId, setUpiId] = useState<string>('');
  const [bankName, setBankName] = useState<string>('');
  const [accountNumber, setAccountNumber] = useState<string>('');
  const [confirmAccountNumber, setConfirmAccountNumber] = useState<string>('');
  const [ifscCode, setIfscCode] = useState<string>('');
  const [guardianImmediateConfirm, setGuardianImmediateConfirm] = useState<boolean>(false);

  // Two-step local secure verification
  const [step, setStep] = useState<'form' | 'verify'>('form');
  const [generatedOtp, setGeneratedOtp] = useState<string>('');
  const [enteredOtp, setEnteredOtp] = useState<string>('');
  const [formError, setFormError] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);

  // History filter
  const [historyFilter, setHistoryFilter] = useState<'all' | 'pending' | 'successful' | 'failed'>('all');

  const userWithdrawals = useMemo(
    () => (currentUser ? withdrawals.filter((w) => w.studentId === currentUser.id) : []),
    [withdrawals, currentUser]
  );

  const pendingTotal = userWithdrawals
    .filter((w) => w.status === 'pending' || w.status === 'awaiting_guardian')
    .reduce((sum, w) => sum + w.amountInr, 0);

  const successTotal = userWithdrawals
    .filter((w) => w.status === 'successful')
    .reduce((sum, w) => sum + w.amountInr, 0);

  const failedTotal = userWithdrawals
    .filter((w) => w.status === 'failed')
    .reduce((sum, w) => sum + w.amountInr, 0);

  const verifiedSponsors = sponsors.filter((s) => s.verified);
  const totalSponsorFund = verifiedSponsors.reduce((s, sp) => s + sp.committedFundInr, 0);

  const filteredHistory = useMemo(() => {
    if (historyFilter === 'all') return userWithdrawals;
    if (historyFilter === 'pending') {
      return userWithdrawals.filter((w) => w.status === 'pending' || w.status === 'awaiting_guardian');
    }
    return userWithdrawals.filter((w) => w.status === historyFilter);
  }, [userWithdrawals, historyFilter]);

  if (!currentUser) return null;

  const availableCash = currentUser.verifiedCashBalanceInr;

  const handleProceedToVerify = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const numAmt = Math.floor(Number(amount) || 0);

    if (numAmt < MIN_WITHDRAWAL_INR) {
      setFormError(
        language === 'hi'
          ? `न्यूनतम निकासी सीमा ₹${MIN_WITHDRAWAL_INR} है।`
          : `Minimum withdrawal limit is ₹${MIN_WITHDRAWAL_INR}.`
      );
      return;
    }
    if (numAmt > MAX_SINGLE_WITHDRAWAL_INR) {
      setFormError(
        language === 'hi'
          ? `एक बार में अधिकतम ₹${MAX_SINGLE_WITHDRAWAL_INR.toLocaleString('en-IN')} की निकासी संभव है।`
          : `Maximum single withdrawal is ₹${MAX_SINGLE_WITHDRAWAL_INR.toLocaleString('en-IN')}.`
      );
      return;
    }
    if (numAmt > availableCash) {
      setFormError(
        language === 'hi'
          ? 'अपर्याप्त सत्यापित नकद बैलेंस। अभ्यास अंक नकद में नहीं बदलते।'
          : 'Insufficient verified cash balance. Practice points do not convert to cash.'
      );
      return;
    }
    if (holderName.trim().length < 2) {
      setFormError(language === 'hi' ? 'कृपया खाताधारक का पूरा नाम लिखें।' : 'Enter account holder full name.');
      return;
    }

    if (method === 'upi') {
      if (!validateUpiId(upiId)) {
        setFormError(
          language === 'hi'
            ? 'कृपया सही UPI ID दर्ज करें (जैसे: student@oksbi)।'
            : 'Please enter a valid UPI ID (e.g., student@oksbi).'
        );
        return;
      }
    } else {
      if (!bankName.trim()) {
        setFormError(language === 'hi' ? 'कृपया बैंक का नाम दर्ज करें।' : 'Enter bank name.');
        return;
      }
      if (!validateBankAccount(accountNumber)) {
        setFormError(
          language === 'hi'
            ? 'खाता संख्या 9 से 18 अंकों की होनी चाहिए।'
            : 'Account number must be 9 to 18 digits.'
        );
        return;
      }
      if (accountNumber.replace(/\s+/g, '') !== confirmAccountNumber.replace(/\s+/g, '')) {
        setFormError(
          language === 'hi'
            ? 'दोनों बैंक खाता संख्याएँ मेल नहीं खातीं।'
            : 'Account number confirmation does not match.'
        );
        return;
      }
      if (!validateIfscCode(ifscCode)) {
        setFormError(
          language === 'hi'
            ? 'कृपया मान्य IFSC कोड दर्ज करें (उदा. SBIN0001234)।'
            : 'Enter a valid 11-character IFSC code (e.g., SBIN0001234).'
        );
        return;
      }
    }

    const otp = generateVerificationCode();
    setGeneratedOtp(otp);
    setEnteredOtp('');
    soundFx.click();
    setStep('verify');
  };

  const handleConfirmWithdrawal = async () => {
    setFormError('');
    if (enteredOtp.trim() !== generatedOtp) {
      setFormError(
        language === 'hi'
          ? 'सत्यापन कोड मेल नहीं खाता। कृपया स्क्रीन पर दिया 6-अंकों का कोड सही से भरें।'
          : 'Verification code does not match. Please enter the 6-digit code shown.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await requestWithdrawal({
        amountInr: Number(amount),
        method,
        accountHolderName: holderName,
        upiId: method === 'upi' ? upiId : undefined,
        bankName: method === 'bank' ? bankName : undefined,
        accountNumber: method === 'bank' ? accountNumber : undefined,
        ifscCode: method === 'bank' ? ifscCode.toUpperCase() : undefined,
        fundingSource:
          verifiedSponsors[0]?.name
            ? `${verifiedSponsors[0].name} — सत्यापित पुरस्कार कोष`
            : 'सत्यापित प्रायोजक पुरस्कार कोष',
        securityVerified: true,
        guardianImmediateConfirm: guardianImmediateConfirm,
      });
      if (!res.ok) {
        setFormError(res.message);
      } else {
        setStep('form');
        setUpiId('');
        setAccountNumber('');
        setConfirmAccountNumber('');
        setIfscCode('');
        setBankName('');
        setGuardianImmediateConfirm(false);
        setAmount(String(MIN_WITHDRAWAL_INR));
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="space-y-6">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-white flex items-center gap-2">
            <Wallet className="w-6 h-6 text-emerald-400" />
            {language === 'hi' ? 'सत्यापित नकद निकासी प्रणाली (UPI / बैंक)' : 'Verified Cash Withdrawal (UPI / Bank)'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            {language === 'hi'
              ? 'केवल वास्तविक पुरस्कार कोष से समर्थित, स्वीकृत व उपलब्ध नकद राशि ही निकाली जा सकती है · ₹0 शुल्क।'
              : 'Withdraw only verified, sponsor-funded, approved cash rewards · ₹0 fees.'}
          </p>
        </div>
        <span className="text-xs font-mono text-emerald-300 tabular-nums">
          {language === 'hi'
            ? `न्यूनतम: ₹${MIN_WITHDRAWAL_INR} · शुल्क: ₹0`
            : `Min: ₹${MIN_WITHDRAWAL_INR} · Fee: ₹0`}
        </span>
      </div>

      {/* 4 Cash Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-2xl bg-gradient-to-br from-emerald-500/15 to-[#111936] border border-emerald-400/35 p-4 sm:p-5">
          <p className="text-xs text-emerald-200">
            {language === 'hi' ? 'उपलब्ध नकद बैलेंस' : 'Available Cash Balance'}
          </p>
          <p className="text-2xl sm:text-3xl font-extrabold font-mono text-white tabular-nums mt-1">
            ₹{availableCash.toLocaleString('en-IN')}
          </p>
          <p className="text-[11px] text-emerald-300/90 mt-1">
            {language === 'hi' ? 'सत्यापित फंड द्वारा समर्थित' : 'Backed by reward fund'}
          </p>
        </div>

        <div className="surface-card rounded-2xl p-4 sm:p-5">
          <p className="text-xs text-slate-400 flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-amber-300" />
            {language === 'hi' ? 'लंबित निकासी' : 'Pending Withdrawal'}
          </p>
          <p className="text-2xl sm:text-3xl font-bold font-mono text-amber-300 tabular-nums mt-1">
            ₹{pendingTotal.toLocaleString('en-IN')}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">
            {language === 'hi' ? 'समीक्षा / अनुमोदन प्रक्रिया में' : 'In approval queue'}
          </p>
        </div>

        <div className="surface-card rounded-2xl p-4 sm:p-5">
          <p className="text-xs text-slate-400 flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            {language === 'hi' ? 'सफल निकासी' : 'Successful Withdrawal'}
          </p>
          <p className="text-2xl sm:text-3xl font-bold font-mono text-emerald-300 tabular-nums mt-1">
            ₹{successTotal.toLocaleString('en-IN')}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">
            {language === 'hi' ? 'UTR सत्यापित भुगतान' : 'UTR verified payouts'}
          </p>
        </div>

        <div className="surface-card rounded-2xl p-4 sm:p-5">
          <p className="text-xs text-slate-400 flex items-center gap-1">
            <XCircle className="w-3.5 h-3.5 text-rose-400" />
            {language === 'hi' ? 'असफल / वापस' : 'Failed / Refunded'}
          </p>
          <p className="text-2xl sm:text-3xl font-bold font-mono text-rose-300 tabular-nums mt-1">
            ₹{failedTotal.toLocaleString('en-IN')}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">
            {language === 'hi' ? 'बैलेंस में सुरक्षित वापस' : 'Safely refunded'}
          </p>
        </div>
      </div>

      {/* Main Split: Withdrawal Form + Transaction History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Request Form */}
        <div className="lg:col-span-5 surface-card-elevated rounded-3xl p-5 sm:p-6 space-y-5">
          {/* Segmented Method Toggle */}
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#0D142E] border border-slate-800 rounded-xl">
            <button
              type="button"
              onClick={() => {
                soundFx.click();
                setMethod('upi');
                setStep('form');
                setFormError('');
              }}
              className={`min-h-[42px] rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                method === 'upi' ? 'bg-violet-600 text-white shadow' : 'text-slate-300 hover:text-white'
              }`}
            >
              <Smartphone className="w-4 h-4" />
              {language === 'hi' ? 'UPI निकासी' : 'UPI Withdrawal'}
            </button>
            <button
              type="button"
              onClick={() => {
                soundFx.click();
                setMethod('bank');
                setStep('form');
                setFormError('');
              }}
              className={`min-h-[42px] rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                method === 'bank' ? 'bg-violet-600 text-white shadow' : 'text-slate-300 hover:text-white'
              }`}
            >
              <Building2 className="w-4 h-4" />
              {language === 'hi' ? 'बैंक खाता' : 'Bank Account'}
            </button>
          </div>

          {step === 'form' ? (
            <form onSubmit={handleProceedToVerify} className="space-y-4">
              {/* Amount */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <label className="font-medium text-slate-300">
                    {language === 'hi' ? 'निकासी राशि (₹)' : 'Withdrawal Amount (₹)'}
                  </label>
                  <span className="text-slate-400 tabular-nums">
                    {language === 'hi' ? `सीमा: ₹${MIN_WITHDRAWAL_INR}–₹${MAX_SINGLE_WITHDRAWAL_INR}` : `Limit: ₹${MIN_WITHDRAWAL_INR}–₹${MAX_SINGLE_WITHDRAWAL_INR}`}
                  </span>
                </div>
                <input
                  type="number"
                  min={MIN_WITHDRAWAL_INR}
                  max={MAX_SINGLE_WITHDRAWAL_INR}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full rounded-xl bg-[#0D142E] border border-slate-700 focus:border-violet-400 focus:outline-none px-4 py-2.5 text-base font-mono font-bold text-white"
                  required
                />
                <div className="flex flex-wrap gap-2">
                  {[100, 250, 500].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setAmount(String(preset))}
                      className="px-3 py-1 rounded-lg bg-[#0D142E] border border-slate-700 hover:border-amber-400/60 text-xs font-mono text-amber-300 cursor-pointer"
                    >
                      ₹{preset}
                    </button>
                  ))}
                  {availableCash >= MIN_WITHDRAWAL_INR && (
                    <button
                      type="button"
                      onClick={() => setAmount(String(availableCash))}
                      className="px-3 py-1 rounded-lg bg-[#0D142E] border border-emerald-500/40 text-xs text-emerald-300 cursor-pointer"
                    >
                      {language === 'hi' ? 'अधिकतम' : 'Max'}
                    </button>
                  )}
                </div>
              </div>

              {/* Account Holder Name */}
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  {language === 'hi' ? 'खाताधारक / अभिभावक का नाम' : 'Account Holder / Guardian Name'}
                </label>
                <input
                  type="text"
                  required
                  value={holderName}
                  onChange={(e) => setHolderName(e.target.value)}
                  placeholder={language === 'hi' ? 'बैंक रिकॉर्ड के अनुसार नाम' : 'Name as per bank record'}
                  className="w-full rounded-xl bg-[#0D142E] border border-slate-700 focus:border-violet-400 focus:outline-none px-4 py-2.5 text-sm text-white"
                />
              </div>

              {method === 'upi' ? (
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    {language === 'hi' ? 'सत्यापित UPI ID' : 'Verified UPI ID'}
                  </label>
                  <input
                    type="text"
                    required
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    placeholder="example@oksbi"
                    className="w-full rounded-xl bg-[#0D142E] border border-slate-700 focus:border-violet-400 focus:outline-none px-4 py-2.5 text-sm font-mono text-white"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    {language === 'hi'
                      ? 'गोपनीयता: आपकी UPI ID स्टोर व प्रदर्शित करते समय मास्क (aa***@bank) की जाती है।'
                      : 'Privacy: Stored and displayed masked (aa***@bank).'}
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">
                      {language === 'hi' ? 'बैंक का नाम' : 'Bank Name'}
                    </label>
                    <input
                      type="text"
                      required
                      value={bankName}
                      onChange={(e) => setBankName(e.target.value)}
                      placeholder="उदा. State Bank of India"
                      className="w-full rounded-xl bg-[#0D142E] border border-slate-700 focus:border-violet-400 focus:outline-none px-4 py-2.5 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">
                      {language === 'hi' ? 'बैंक खाता संख्या' : 'Account Number'}
                    </label>
                    <input
                      type="password"
                      required
                      value={accountNumber}
                      onChange={(e) => setAccountNumber(e.target.value.replace(/\D/g, ''))}
                      placeholder="9–18 अंकों की संख्या"
                      className="w-full rounded-xl bg-[#0D142E] border border-slate-700 focus:border-violet-400 focus:outline-none px-4 py-2.5 text-sm font-mono text-white"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1.5">
                        {language === 'hi' ? 'खाता संख्या पुनः दर्ज करें' : 'Confirm Account No.'}
                      </label>
                      <input
                        type="text"
                        required
                        value={confirmAccountNumber}
                        onChange={(e) => setConfirmAccountNumber(e.target.value.replace(/\D/g, ''))}
                        placeholder="पुनः लिखें"
                        className="w-full rounded-xl bg-[#0D142E] border border-slate-700 focus:border-violet-400 focus:outline-none px-3 py-2.5 text-sm font-mono text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1.5">IFSC कोड</label>
                      <input
                        type="text"
                        required
                        maxLength={11}
                        value={ifscCode}
                        onChange={(e) => setIfscCode(e.target.value.toUpperCase())}
                        placeholder="SBIN0001234"
                        className="w-full rounded-xl bg-[#0D142E] border border-slate-700 focus:border-violet-400 focus:outline-none px-3 py-2.5 text-sm font-mono uppercase text-white"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Minor Guardian Approval Option */}
              {currentUser.guardian.isMinor && (
                <label className="flex items-start gap-2.5 rounded-xl bg-[#0D142E] border border-violet-500/30 p-3 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={guardianImmediateConfirm}
                    onChange={(e) => setGuardianImmediateConfirm(e.target.checked)}
                    className="mt-0.5 accent-violet-500"
                  />
                  <span>
                    {language === 'hi'
                      ? 'अभिभावक साथ में हैं और इस निकासी की सहमति देते हैं (यदि अनचेक रखें, तो यह अनुरोध पहले अभिभावक अनुमोदन के लिए रुकेगा)।'
                      : 'Parent/guardian is present and approves now (if unchecked, request pauses for guardian approval).'}
                  </span>
                </label>
              )}

              {formError && (
                <p className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-lg px-3 py-2 flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  {formError}
                </p>
              )}

              <button
                type="submit"
                disabled={availableCash < MIN_WITHDRAWAL_INR}
                className="btn-3d-gold w-full rounded-xl py-3 text-sm cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
              >
                {availableCash < MIN_WITHDRAWAL_INR
                  ? language === 'hi'
                    ? `न्यूनतम ₹${MIN_WITHDRAWAL_INR} नकद बैलेंस आवश्यक`
                    : `Minimum ₹${MIN_WITHDRAWAL_INR} balance needed`
                  : language === 'hi'
                    ? 'सुरक्षित सत्यापन के लिए आगे बढ़ें (₹0 शुल्क)'
                    : 'Proceed to Secure Verification (₹0 Fee)'}
              </button>
            </form>
          ) : (
            /* Step 2: Secure Payment Verification */
            <div className="space-y-4">
              <div className="rounded-2xl bg-[#0D142E] border border-violet-500/35 p-4 space-y-2 text-xs">
                <p className="font-semibold text-white flex items-center gap-1.5">
                  <Lock className="w-4 h-4 text-amber-300" />
                  {language === 'hi' ? 'सुरक्षित भुगतान सत्यापन (चरण 2/2)' : 'Secure Payment Verification (Step 2/2)'}
                </p>
                <p className="text-slate-300">
                  {language === 'hi' ? 'राशि:' : 'Amount:'}{' '}
                  <strong className="font-mono text-amber-300">₹{Number(amount).toLocaleString('en-IN')}</strong> ·{' '}
                  {language === 'hi' ? 'शुल्क:' : 'Fee:'} <strong className="text-emerald-300">₹0</strong>
                </p>
                <p className="text-slate-300">
                  {language === 'hi' ? 'माध्यम:' : 'Destination:'}{' '}
                  <strong className="font-mono text-white">
                    {method === 'upi' ? maskUpiId(upiId) : `${maskBankAccount(accountNumber)} (${ifscCode})`}
                  </strong>
                </p>
                <p className="text-[11px] text-slate-400 pt-1">
                  {language === 'hi'
                    ? 'स्थानीय डेमो सुरक्षा कोड (SMS/ईमेल के बिना परीक्षण हेतु): '
                    : 'Local demo security code (simulated without SMS gateway): '}
                  <span className="font-mono font-bold text-emerald-300 tracking-widest ml-1">{generatedOtp}</span>
                </p>
              </div>

              <div>
                <label className="block text-xs text-slate-300 mb-1.5">
                  {language === 'hi' ? '6-अंकों का सत्यापन कोड दर्ज करें' : 'Enter 6-digit verification code'}
                </label>
                <input
                  type="text"
                  maxLength={6}
                  value={enteredOtp}
                  onChange={(e) => setEnteredOtp(e.target.value.replace(/\D/g, ''))}
                  placeholder="000000"
                  className="w-full rounded-xl bg-[#0D142E] border border-slate-700 focus:border-emerald-400 focus:outline-none px-4 py-3 text-center text-lg font-mono tracking-[0.4em] text-white"
                />
              </div>

              {formError && (
                <p className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-lg px-3 py-2 flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  {formError}
                </p>
              )}

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setStep('form');
                    setFormError('');
                  }}
                  className="btn-3d-navy rounded-xl py-2.5 text-xs cursor-pointer"
                >
                  {language === 'hi' ? 'वापस जाएं' : 'Back'}
                </button>
                <button
                  type="button"
                  disabled={submitting || enteredOtp.length !== 6}
                  onClick={handleConfirmWithdrawal}
                  className="btn-3d-emerald rounded-xl py-2.5 text-xs cursor-pointer disabled:opacity-45"
                >
                  {language === 'hi' ? 'सत्यापित कर जमा करें' : 'Verify & Submit'}
                </button>
              </div>
            </div>
          )}

          {/* Policy Footer */}
          <div className="pt-3 border-t border-slate-800 space-y-1.5 text-[11px] text-slate-400">
            <p className="flex items-center gap-1.5 text-emerald-300 font-medium">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              {language === 'hi'
                ? 'वास्तविक प्रायोजक कोष कवरेज: ₹' + totalSponsorFund.toLocaleString('en-IN')
                : 'Verified sponsor fund backing: ₹' + totalSponsorFund.toLocaleString('en-IN')}
            </p>
            <p>
              {language === 'hi'
                ? 'पूर्ण बैंक खाता संख्या कभी सेव या सार्वजनिक रूप से प्रदर्शित नहीं की जाती; केवल सुरक्षित मास्क विवरण और SHA-256 पहचान हैश सहेजा जाता है।'
                : 'Full bank account numbers are never exposed; only masked details and SHA-256 verification hashes are stored.'}
            </p>
          </div>
        </div>

        {/* Right: Withdrawal Transaction History */}
        <div className="lg:col-span-7 surface-card rounded-3xl p-5 sm:p-6 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-lg font-bold text-white">
              {language === 'hi' ? 'निकासी लेन-देन इतिहास' : 'Withdrawal History'}
            </h3>
            <div className="flex flex-wrap items-center gap-1 p-1 bg-[#0D142E] border border-slate-800 rounded-xl text-xs">
              {(
                [
                  { id: 'all', hi: 'सभी', en: 'All' },
                  { id: 'pending', hi: 'लंबित', en: 'Pending' },
                  { id: 'successful', hi: 'सफल', en: 'Successful' },
                  { id: 'failed', hi: 'असफल', en: 'Failed' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setHistoryFilter(t.id)}
                  className={`px-2.5 py-1.5 rounded-lg font-medium cursor-pointer ${
                    historyFilter === t.id ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {language === 'hi' ? t.hi : t.en}
                </button>
              ))}
            </div>
          </div>

          {filteredHistory.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-400">
              {language === 'hi' ? 'इस श्रेणी में कोई निकासी रिकॉर्ड नहीं है।' : 'No withdrawal records in this category.'}
            </div>
          ) : (
            <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
              {filteredHistory.map((wd) => {
                const st = STATUS_INFO[wd.status];
                return (
                  <div
                    key={wd.id}
                    className="rounded-2xl bg-[#0D142E] border border-slate-800 p-4 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="w-9 h-9 rounded-xl bg-[#172145] border border-slate-700/70 flex items-center justify-center text-violet-300 shrink-0">
                          {wd.method === 'upi' ? <Smartphone className="w-4 h-4" /> : <Building2 className="w-4 h-4" />}
                        </span>
                        <div>
                          <p className="font-mono font-bold text-white text-base tabular-nums">
                            ₹{wd.amountInr.toLocaleString('en-IN')}{' '}
                            <span className="text-[11px] font-sans font-normal text-emerald-300 ml-1">
                              {language === 'hi' ? 'शुल्क ₹0' : 'Fee ₹0'}
                            </span>
                          </p>
                          <p className="text-xs text-slate-400 font-mono">
                            {wd.method.toUpperCase()} · {wd.maskedDestination}
                          </p>
                        </div>
                      </div>
                      <span className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium ${st.cls}`}>
                        {language === 'hi' ? st.hi : st.en}
                      </span>
                    </div>

                    <div className="text-[11px] text-slate-400 flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span>{wd.fundingSource}</span>
                      <span aria-hidden="true">·</span>
                      <span>{new Date(wd.requestedAt).toLocaleDateString('hi-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                      {wd.utrReference && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono text-emerald-300">UTR: {wd.utrReference}</span>
                        </>
                      )}
                    </div>

                    {wd.failureReason && (
                      <p className="text-xs text-rose-200 bg-rose-500/10 border border-rose-500/25 rounded-lg px-3 py-2">
                        {wd.failureReason}
                      </p>
                    )}

                    {wd.status === 'awaiting_guardian' && (
                      <div className="pt-1 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800">
                        <span className="text-[11px] text-violet-200">
                          {language === 'hi'
                            ? 'एडमिन भुगतान स्वीकृति से पहले माता-पिता/अभिभावक का अनुमोदन आवश्यक है।'
                            : 'Guardian approval required before entering admin payment queue.'}
                        </span>
                        <button
                          type="button"
                          onClick={() => approveGuardianWithdrawal(wd.id)}
                          className="btn-3d-violet rounded-lg px-3 py-1.5 text-xs cursor-pointer"
                        >
                          {language === 'hi' ? 'अभिभावक अनुमोदन दें' : 'Approve as Guardian'}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
