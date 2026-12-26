import { useState } from 'react';
import {
  Gamepad2,
  GraduationCap,
  Home,
  Trophy,
  User,
  Wallet,
} from 'lucide-react';
import { AuthModal } from './components/auth/AuthModal';
import { GamesView } from './components/games/GamesView';
import { GoldCoinIcon } from './components/ui/CoinBadge';
import { ToastContainer } from './components/ui/ToastContainer';
import { AdminView } from './components/views/AdminView';
import { EducationFundView } from './components/views/EducationFundView';
import { HomeView } from './components/views/HomeView';
import { LeaderboardView } from './components/views/LeaderboardView';
import { ProfileView } from './components/views/ProfileView';
import { WalletView } from './components/views/WalletView';
import { AppProvider, useApp } from './context/AppContext';
import { soundFx } from './lib/audio';
import type { AppTab, GameId } from './types';

function AppShell() {
  const { currentUser, language, setLanguage } = useApp();
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [launchGameId, setLaunchGameId] = useState<GameId | null>(null);
  const [authOpen, setAuthOpen] = useState(false);

  const navigate = (tab: AppTab) => {
    soundFx.click();
    setActiveTab(tab);
    if (tab !== 'games') setLaunchGameId(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLaunchGame = (gameId: GameId) => {
    soundFx.click();
    setLaunchGameId(gameId);
    setActiveTab('games');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navLinks: { id: AppTab; labelHi: string; labelEn: string; icon: typeof Home }[] = [
    { id: 'home', labelHi: 'होम', labelEn: 'Home', icon: Home },
    { id: 'games', labelHi: 'गेम्स', labelEn: 'Games', icon: Gamepad2 },
    { id: 'wallet', labelHi: 'वॉलेट', labelEn: 'Wallet', icon: Wallet },
    { id: 'fund', labelHi: 'शिक्षा निधि', labelEn: 'Fund', icon: GraduationCap },
    { id: 'leaderboard', labelHi: 'लीडरबोर्ड', labelEn: 'Rank', icon: Trophy },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#080D1F] text-slate-100">
      {/* Top Bar — clean 3-zone contract */}
      <header className="sticky top-0 z-40 h-14 md:h-16 bg-[#080D1F]/90 backdrop-blur-md border-b border-slate-800/80">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4 md:gap-8">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => navigate('home')}
            className="text-lg sm:text-xl font-extrabold tracking-tight bg-gradient-to-r from-amber-300 via-yellow-200 to-violet-300 bg-clip-text text-transparent whitespace-nowrap shrink-0 cursor-pointer"
          >
            STUDY2EARN
          </button>

          {/* Zone 2: Primary Nav Links (Desktop) */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            {navLinks.map((link) => {
              const active = activeTab === link.id;
              return (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => navigate(link.id)}
                  className={`py-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors border-b-2 ${
                    active
                      ? 'text-white border-amber-400'
                      : 'text-slate-400 border-transparent hover:text-white'
                  }`}
                >
                  {language === 'hi' ? link.labelHi : link.labelEn}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center gap-2 shrink-0">
            {currentUser ? (
              <button
                type="button"
                onClick={() => navigate('profile')}
                className="btn-3d-navy rounded-xl px-3.5 py-2 text-xs sm:text-sm inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <GoldCoinIcon size="sm" />
                <span className="font-mono font-bold text-amber-300 tabular-nums">
                  {currentUser.availablePoints}
                </span>
                <User className="w-4 h-4 text-slate-300" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setAuthOpen(true)}
                className="btn-3d-gold rounded-xl px-4 py-2 text-xs sm:text-sm whitespace-nowrap shrink-0 cursor-pointer"
              >
                {language === 'hi' ? 'लॉगिन' : 'Sign In'}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 pt-5 pb-24 md:py-8">
        {/* Subtle workspace utility bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-5 text-xs text-slate-400">
          <span>
            {language === 'hi'
              ? '100% निःशुल्क शिक्षा व गेमिंग · कोई प्रवेश शुल्क नहीं'
              : '100% Free Education & Gaming · Zero Entry Fees'}
          </span>
          <div className="flex items-center gap-3">
            {currentUser?.role === 'admin' && (
              <>
                <button
                  type="button"
                  onClick={() => navigate('admin')}
                  className={`hover:text-white cursor-pointer transition-colors ${
                    activeTab === 'admin' ? 'text-amber-300 font-semibold' : ''
                  }`}
                >
                  {language === 'hi' ? 'एडमिन पैनल' : 'Admin Panel'}
                </button>
                <span aria-hidden="true">·</span>
              </>
            )}
            <button
              type="button"
              onClick={() => {
                soundFx.click();
                setLanguage(language === 'hi' ? 'en' : 'hi');
              }}
              className="text-violet-300 hover:text-white font-medium cursor-pointer"
            >
              {language === 'hi' ? 'English' : 'हिंदी'}
            </button>
          </div>
        </div>

        {activeTab === 'home' && (
          <HomeView
            onNavigate={navigate}
            onLaunchGame={handleLaunchGame}
            onOpenAuth={() => setAuthOpen(true)}
          />
        )}
        {activeTab === 'games' && (
          <GamesView
            initialGameId={launchGameId}
            onClearInitialGame={() => setLaunchGameId(null)}
          />
        )}
        {activeTab === 'wallet' && (
          <WalletView onNavigate={navigate} onOpenAuth={() => setAuthOpen(true)} />
        )}
        {activeTab === 'fund' && (
          <EducationFundView onOpenAuth={() => setAuthOpen(true)} />
        )}
        {activeTab === 'leaderboard' && <LeaderboardView />}
        {activeTab === 'profile' && (
          <ProfileView onNavigate={navigate} onOpenAuth={() => setAuthOpen(true)} />
        )}
        {activeTab === 'admin' && <AdminView onGoHome={() => navigate('home')} />}
      </main>

      {/* Quiet Footer */}
      <footer className="hidden md:block border-t border-slate-800/80 py-6 px-6 text-center text-xs text-slate-500">
        STUDY2EARN · खेलें • सीखें • कमाएं • बढ़ें · अंक स्वचालित रूप से नकद नहीं होते और न ही गारंटीकृत कमाई का वादा किया जाता है।
      </footer>

      {/* Mobile Fixed Bottom Navigation Bar */}
      <nav
        aria-label="मोबाइल नेविगेशन"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 pb-safe bg-[#0b122b]/95 backdrop-blur-md border-t border-slate-800 grid grid-cols-5"
      >
        {navLinks.map((link) => {
          const Icon = link.icon;
          const active = activeTab === link.id;
          return (
            <button
              key={link.id}
              type="button"
              onClick={() => navigate(link.id)}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors ${
                active ? 'text-amber-300' : 'text-slate-400'
              }`}
            >
              <Icon className="w-5 h-5" strokeWidth={active ? 2.4 : 1.9} />
              <span className="text-[10px] font-medium whitespace-nowrap truncate max-w-[64px]">
                {language === 'hi' ? link.labelHi : link.labelEn}
              </span>
            </button>
          );
        })}
      </nav>

      {authOpen && <AuthModal onClose={() => setAuthOpen(false)} />}
      <ToastContainer />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}
