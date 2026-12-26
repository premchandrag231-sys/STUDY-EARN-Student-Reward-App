import { useState } from 'react';
import { AlertCircle, ShieldCheck, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';

type Mode = 'login' | 'register' | 'recover';

export function AuthModal({ onClose }: { onClose: () => void }) {
  const { language, login, register, recoverPassword, switchDemoRole } = useApp();
  const [mode, setMode] = useState<Mode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [grade, setGrade] = useState('कक्षा 10');
  const [city, setCity] = useState('');
  const [isMinor, setIsMinor] = useState(true);
  const [guardianConsent, setGuardianConsent] = useState(false);
  const [guardianEmail, setGuardianEmail] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        const res = await login(email, password);
        if (!res.ok) setError(res.error ?? 'लॉगिन असफल');
        else onClose();
      } else if (mode === 'register') {
        const res = await register({
          name,
          email,
          password,
          grade,
          city,
          isMinor,
          guardianConsent,
          guardianEmail,
        });
        if (!res.ok) setError(res.error ?? 'पंजीकरण असफल');
        else onClose();
      } else {
        const res = await recoverPassword(email, password);
        if (!res.ok) setError(res.error ?? 'पासवर्ड रिकवरी असफल');
        else setMode('login');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-md rounded-3xl bg-[#111936] border border-violet-500/35 p-6 space-y-5 shadow-2xl my-auto animate-view-in">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold text-white">STUDY2EARN</h2>
            <p className="text-xs text-amber-300 mt-0.5">
              {mode === 'login'
                ? language === 'hi'
                  ? 'सुरक्षित छात्र लॉगिन'
                  : 'Secure Student Login'
                : mode === 'register'
                  ? language === 'hi'
                    ? 'निःशुल्क छात्र पंजीकरण'
                    : 'Free Student Registration'
                  : language === 'hi'
                    ? 'पासवर्ड रिकवरी'
                    : 'Password Recovery'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 cursor-pointer"
            aria-label="बंद करें"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Honest local storage notice (Firebase declined) */}
        <div className="rounded-xl bg-violet-500/10 border border-violet-500/30 p-3 flex items-start gap-2.5 text-[11px] text-slate-300 leading-relaxed">
          <ShieldCheck className="w-4 h-4 text-violet-300 shrink-0 mt-0.5" />
          <span>
            {language === 'hi'
              ? 'क्लाउड Firebase सेटअप छोड़ा गया है, इसलिए आपका खाता व पासवर्ड (SHA-256 हैश सहित) सुरक्षित रूप से इसी डिवाइस के ब्राउज़र में सहेजे जाते हैं।'
              : 'Since cloud Firebase setup was skipped, accounts and salted SHA-256 password hashes are stored locally in this browser.'}
          </span>
        </div>

        {/* Mode Switch */}
        <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#0D142E] border border-slate-800 text-xs">
          {(
            [
              { id: 'login', hi: 'लॉगिन', en: 'Login' },
              { id: 'register', hi: 'नया खाता', en: 'Register' },
              { id: 'recover', hi: 'रिकवरी', en: 'Recover' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setMode(t.id);
                setError('');
              }}
              className={`py-2 rounded-lg font-medium cursor-pointer transition-colors ${
                mode === t.id ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              {language === 'hi' ? t.hi : t.en}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === 'register' && (
            <>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={language === 'hi' ? 'पूरा नाम' : 'Full Name'}
                className="w-full rounded-xl bg-[#0D142E] border border-slate-700 focus:border-violet-400 focus:outline-none px-4 py-2.5 text-sm text-white"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={grade}
                  onChange={(e) => setGrade(e.target.value)}
                  placeholder={language === 'hi' ? 'कक्षा (उदा. 10)' : 'Grade'}
                  className="w-full rounded-xl bg-[#0D142E] border border-slate-700 focus:border-violet-400 focus:outline-none px-4 py-2.5 text-sm text-white"
                />
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder={language === 'hi' ? 'शहर' : 'City'}
                  className="w-full rounded-xl bg-[#0D142E] border border-slate-700 focus:border-violet-400 focus:outline-none px-4 py-2.5 text-sm text-white"
                />
              </div>
            </>
          )}

          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={language === 'hi' ? 'ईमेल पता' : 'Email Address'}
            className="w-full rounded-xl bg-[#0D142E] border border-slate-700 focus:border-violet-400 focus:outline-none px-4 py-2.5 text-sm text-white"
          />

          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={
              mode === 'recover'
                ? language === 'hi'
                  ? 'नया पासवर्ड (न्यूनतम 6 अक्षर)'
                  : 'New Password (min 6 chars)'
                : language === 'hi'
                  ? 'पासवर्ड'
                  : 'Password'
            }
            className="w-full rounded-xl bg-[#0D142E] border border-slate-700 focus:border-violet-400 focus:outline-none px-4 py-2.5 text-sm text-white"
          />

          {mode === 'register' && (
            <div className="space-y-2.5 rounded-xl bg-[#0D142E] border border-slate-800 p-3">
              <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isMinor}
                  onChange={(e) => setIsMinor(e.target.checked)}
                  className="accent-violet-500"
                />
                <span>{language === 'hi' ? 'मेरी आयु 18 वर्ष से कम है' : 'I am under 18 years old'}</span>
              </label>
              {isMinor && (
                <>
                  <input
                    type="email"
                    value={guardianEmail}
                    onChange={(e) => setGuardianEmail(e.target.value)}
                    placeholder={language === 'hi' ? 'माता-पिता / अभिभावक का ईमेल' : 'Parent / Guardian Email'}
                    className="w-full rounded-lg bg-[#121a3a] border border-slate-700 px-3 py-2 text-xs text-white focus:border-violet-400 focus:outline-none"
                  />
                  <label className="flex items-start gap-2 text-[11px] text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={guardianConsent}
                      onChange={(e) => setGuardianConsent(e.target.checked)}
                      className="mt-0.5 accent-violet-500"
                    />
                    <span>
                      {language === 'hi'
                        ? 'मेरे माता-पिता / अभिभावक ने इस निःशुल्क शैक्षिक प्लेटफॉर्म के उपयोग की सहमति दी है।'
                        : 'My parent/guardian consents to my use of this free educational platform.'}
                    </span>
                  </label>
                </>
              )}
            </div>
          )}

          {error && (
            <p className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-lg px-3 py-2 flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4 shrink-0" />
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="btn-3d-gold w-full rounded-xl py-3 text-sm cursor-pointer disabled:opacity-50"
          >
            {mode === 'login'
              ? language === 'hi'
                ? 'लॉगिन करें'
                : 'Sign In'
              : mode === 'register'
                ? language === 'hi'
                  ? 'निःशुल्क खाता बनाएं (+25 अंक)'
                  : 'Create Free Account (+25 pts)'
                : language === 'hi'
                  ? 'पासवर्ड अपडेट करें'
                  : 'Update Password'}
          </button>
        </form>

        {/* Quick Demo Access */}
        <div className="pt-3 border-t border-slate-800 space-y-2">
          <p className="text-[11px] text-slate-400 text-center">
            {language === 'hi' ? 'तुरंत डेमो अनुभव के लिए:' : 'Quick demo preview:'}
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                switchDemoRole('student');
                onClose();
              }}
              className="btn-3d-navy rounded-xl py-2 text-xs cursor-pointer"
            >
              {language === 'hi' ? 'डेमो छात्र' : 'Demo Student'}
            </button>
            <button
              type="button"
              onClick={() => {
                switchDemoRole('admin');
                onClose();
              }}
              className="btn-3d-violet rounded-xl py-2 text-xs cursor-pointer"
            >
              {language === 'hi' ? 'डेमो एडमिन' : 'Demo Admin'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
