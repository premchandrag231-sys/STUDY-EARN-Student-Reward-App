import { useState } from 'react';
import { LogOut, Shield, ShieldCheck, User, Volume2, VolumeX } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { AppTab } from '../../types';

interface ProfileViewProps {
  onNavigate: (tab: AppTab) => void;
  onOpenAuth: () => void;
}

export function ProfileView({ onNavigate, onOpenAuth }: ProfileViewProps) {
  const { currentUser, language, updateProfile, switchDemoRole, logout } = useApp();
  const [name, setName] = useState(currentUser?.name ?? '');
  const [alias, setAlias] = useState(currentUser?.publicAlias ?? '');
  const [grade, setGrade] = useState(currentUser?.grade ?? '');
  const [city, setCity] = useState(currentUser?.city ?? '');
  const [dailyLimit, setDailyLimit] = useState(currentUser?.guardian.dailyLimitMinutes ?? 90);
  const [hideLeaderboard, setHideLeaderboard] = useState(currentUser?.guardian.hideFromPublicLeaderboard ?? false);

  if (!currentUser) {
    return (
      <div className="surface-card-elevated rounded-3xl p-8 text-center max-w-xl mx-auto space-y-4">
        <h2 className="text-2xl font-bold text-white">
          {language === 'hi' ? 'छात्र प्रोफ़ाइल' : 'Student Profile'}
        </h2>
        <p className="text-sm text-slate-300">
          {language === 'hi' ? 'सेटिंग्स और अभिभावक नियंत्रण देखने हेतु लॉगिन करें।' : 'Sign in to manage profile and guardian controls.'}
        </p>
        <button type="button" onClick={onOpenAuth} className="btn-3d-gold rounded-xl px-6 py-3 text-sm cursor-pointer">
          {language === 'hi' ? 'लॉगिन करें' : 'Sign In'}
        </button>
      </div>
    );
  }

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      name: name.trim() || currentUser.name,
      publicAlias: alias.trim() || currentUser.publicAlias,
      grade: grade.trim() || currentUser.grade,
      city: city.trim() || currentUser.city,
      guardian: {
        dailyLimitMinutes: dailyLimit,
        hideFromPublicLeaderboard: hideLeaderboard,
      },
    });
  };

  return (
    <div className="space-y-6 max-w-3xl mx-auto animate-view-in">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center text-white text-xl font-bold">
            {currentUser.name.slice(0, 1)}
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">{currentUser.name}</h1>
            <p className="text-xs text-slate-400">
              {currentUser.role === 'admin' ? 'प्रशासक खाता' : `${currentUser.grade} · ${currentUser.city}`} · गोपनीय ईमेल सुरक्षित
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => updateProfile({ soundEnabled: !currentUser.soundEnabled })}
            className="btn-3d-navy rounded-xl px-3.5 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            {currentUser.soundEnabled ? <Volume2 className="w-4 h-4 text-amber-300" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
            {currentUser.soundEnabled ? (language === 'hi' ? 'ध्वनि चालू' : 'Sound On') : language === 'hi' ? 'म्यूट' : 'Muted'}
          </button>
          <button
            type="button"
            onClick={logout}
            className="btn-3d-navy rounded-xl px-3.5 py-2 text-xs inline-flex items-center gap-1.5 text-rose-300 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            {language === 'hi' ? 'लॉग आउट' : 'Logout'}
          </button>
        </div>
      </div>

      {/* Role Switcher for Demo Exploration */}
      <div className="surface-card rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Shield className="w-5 h-5 text-violet-300 shrink-0" />
          <div className="text-xs sm:text-sm">
            <p className="font-semibold text-white">
              {language === 'hi' ? 'डेमो भूमिका नियंत्रण (स्थानीय परीक्षण)' : 'Demo Role Switch (Local Preview)'}
            </p>
            <p className="text-slate-400">
              {language === 'hi'
                ? 'छात्र व एडमिन पैनल दोनों की जाँच करने हेतु भूमिका बदलें।'
                : 'Switch between student and admin dashboards anytime.'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              switchDemoRole('student');
              onNavigate('home');
            }}
            className={`rounded-xl px-4 py-2 text-xs cursor-pointer ${currentUser.role === 'student' ? 'btn-3d-gold' : 'btn-3d-navy'}`}
          >
            {language === 'hi' ? 'छात्र' : 'Student'}
          </button>
          <button
            type="button"
            onClick={() => {
              switchDemoRole('admin');
              onNavigate('admin');
            }}
            className={`rounded-xl px-4 py-2 text-xs cursor-pointer ${currentUser.role === 'admin' ? 'btn-3d-violet' : 'btn-3d-navy'}`}
          >
            {language === 'hi' ? 'एडमिन पैनल' : 'Admin Panel'}
          </button>
        </div>
      </div>

      {/* Profile & Guardian Controls Form */}
      <form onSubmit={handleSave} className="surface-card rounded-3xl p-6 space-y-6">
        <div className="space-y-4">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <User className="w-5 h-5 text-violet-300" />
            {language === 'hi' ? 'व्यक्तिगत विवरण व गोपनीयता' : 'Profile & Privacy'}
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-400 mb-1.5">{language === 'hi' ? 'पूरा नाम' : 'Full Name'}</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl bg-[#0D142E] border border-slate-700 focus:border-violet-400 focus:outline-none px-4 py-2.5 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1.5">
                {language === 'hi' ? 'लीडरबोर्ड पर दिखने वाला नाम (Alias)' : 'Public Leaderboard Alias'}
              </label>
              <input
                type="text"
                value={alias}
                onChange={(e) => setAlias(e.target.value)}
                className="w-full rounded-xl bg-[#0D142E] border border-slate-700 focus:border-violet-400 focus:outline-none px-4 py-2.5 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1.5">{language === 'hi' ? 'कक्षा / स्तर' : 'Grade / Class'}</label>
              <input
                type="text"
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
                className="w-full rounded-xl bg-[#0D142E] border border-slate-700 focus:border-violet-400 focus:outline-none px-4 py-2.5 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1.5">{language === 'hi' ? 'शहर' : 'City'}</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full rounded-xl bg-[#0D142E] border border-slate-700 focus:border-violet-400 focus:outline-none px-4 py-2.5 text-sm text-white"
              />
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-800 space-y-4">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
            {language === 'hi' ? 'माता-पिता / अभिभावक नियंत्रण' : 'Parent / Guardian Controls'}
          </h2>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span>{language === 'hi' ? 'दैनिक अध्ययन समय सीमा अनुस्मारक' : 'Daily Study Time Limit Reminder'}</span>
              <span className="font-mono text-amber-300 tabular-nums">{dailyLimit} min</span>
            </div>
            <input
              type="range"
              min={30}
              max={180}
              step={15}
              value={dailyLimit}
              onChange={(e) => setDailyLimit(Number(e.target.value))}
              className="w-full accent-violet-500"
            />
          </div>

          <label className="flex items-center gap-3 text-sm text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={hideLeaderboard}
              onChange={(e) => setHideLeaderboard(e.target.checked)}
              className="accent-violet-500 w-4 h-4"
            />
            <span>
              {language === 'hi'
                ? 'मेरा नाम सार्वजनिक लीडरबोर्ड से छिपाकर रखें'
                : 'Hide my alias from the public leaderboard'}
            </span>
          </label>
        </div>

        <div className="flex justify-end">
          <button type="submit" className="btn-3d-gold rounded-xl px-6 py-2.5 text-sm cursor-pointer">
            {language === 'hi' ? 'परिवर्तन सहेजें' : 'Save Settings'}
          </button>
        </div>
      </form>
    </div>
  );
}
