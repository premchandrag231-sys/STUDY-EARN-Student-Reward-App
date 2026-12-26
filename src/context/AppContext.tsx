import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  BASE_LEADERBOARD,
  INITIAL_APPLICATIONS,
  INITIAL_DAILY_MISSIONS,
  INITIAL_FRAUD_ALERTS,
  INITIAL_GAMES,
  INITIAL_QUIZ_QUESTIONS,
  INITIAL_SCHOLARSHIPS,
  INITIAL_SPONSORS,
  INITIAL_WITHDRAWALS,
} from '../data/seedData';
import { soundFx } from '../lib/audio';
import { createId, generateSalt, hashPassword, todayIsoDate } from '../lib/crypto';
import {
  MIN_WITHDRAWAL_INR,
  MAX_SINGLE_WITHDRAWAL_INR,
  WITHDRAWAL_FEE_INR,
  generateUtrReference,
  hashPaymentDestination,
  maskBankAccount,
  maskEmail,
  maskUpiId,
  validateBankAccount,
  validateIfscCode,
  validateUpiId,
} from '../lib/paymentSecurity';
import { checkBadgeUnlocks, validateAndComputeReward } from '../lib/rewardEngine';
import type {
  ApplicationStatus,
  DailyMission,
  EligibleReward,
  FraudAlert,
  GameConfig,
  GameId,
  GameResultPayload,
  Language,
  LeaderboardEntry,
  QuizQuestion,
  RewardTransaction,
  RewardValidationOutcome,
  Scholarship,
  ScholarshipApplication,
  Sponsor,
  StudentAccount,
  WithdrawalMethod,
  WithdrawalRequest,
} from '../types';

const STORAGE_KEY = 'study2earn_state_v1';

interface PersistedState {
  accounts: StudentAccount[];
  activeAccountId: string | null;
  games: GameConfig[];
  quizQuestions: QuizQuestion[];
  missionsByUser: Record<string, { date: string; missions: DailyMission[] }>;
  transactions: RewardTransaction[];
  scholarships: Scholarship[];
  applications: ScholarshipApplication[];
  sponsors: Sponsor[];
  fraudAlerts: FraudAlert[];
  withdrawals: WithdrawalRequest[];
  language: Language;
}

interface ToastMessage {
  id: string;
  text: string;
  tone: 'success' | 'info' | 'warning';
}

interface AppContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
  currentUser: StudentAccount | null;
  accounts: StudentAccount[];
  games: GameConfig[];
  quizQuestions: QuizQuestion[];
  missions: DailyMission[];
  transactions: RewardTransaction[];
  scholarships: Scholarship[];
  applications: ScholarshipApplication[];
  sponsors: Sponsor[];
  fraudAlerts: FraudAlert[];
  withdrawals: WithdrawalRequest[];
  leaderboard: LeaderboardEntry[];
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  pushToast: (text: string, tone?: ToastMessage['tone']) => void;
  // Auth
  login: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  register: (payload: {
    name: string;
    email: string;
    password: string;
    grade: string;
    city: string;
    isMinor: boolean;
    guardianConsent: boolean;
    guardianEmail?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  recoverPassword: (email: string, newPassword: string) => Promise<{ ok: boolean; error?: string }>;
  adminUnlocked: boolean;
  verifyAdminPassword: (password: string) => Promise<{ ok: boolean; error?: string }>;
  lockAdminPanel: () => void;
  changeAdminPassword: (currentPassword: string, newPassword: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => void;
  updateProfile: (patch: Partial<Pick<StudentAccount, 'name' | 'publicAlias' | 'grade' | 'city' | 'soundEnabled'>> & { guardian?: Partial<StudentAccount['guardian']> }) => void;
  // Gameplay & Rewards
  claimDailyCheckIn: () => { ok: boolean; message: string; points: number };
  recordGameResult: (result: GameResultPayload) => RewardValidationOutcome;
  claimMission: (missionId: string) => { ok: boolean; message: string };
  redeemReward: (reward: EligibleReward) => { ok: boolean; message: string };
  // Education Fund
  applyScholarship: (payload: {
    scholarshipId: string;
    academicGoal: string;
    schoolName: string;
    guardianConfirmed: boolean;
  }) => { ok: boolean; message: string };
  // Admin Actions
  toggleGameEnabled: (gameId: GameId) => void;
  addGameConfig: (game: Omit<GameConfig, 'id' | 'enabled'> & { id: GameId }) => void;
  addQuizQuestion: (question: Omit<QuizQuestion, 'id'>) => void;
  deleteQuizQuestion: (questionId: string) => void;
  adjustStudentPoints: (studentId: string, delta: number, reason: string) => void;
  toggleStudentStatus: (studentId: string) => void;
  addScholarship: (scholarship: Omit<Scholarship, 'id'>) => void;
  reviewApplication: (appId: string, status: ApplicationStatus, adminNote: string) => void;
  resolveFraudAlert: (alertId: string) => void;
  addSponsor: (sponsor: Omit<Sponsor, 'id'>) => void;
  toggleSponsorVerified: (sponsorId: string) => void;
  // Withdrawals & Verified Cash Fund
  requestWithdrawal: (payload: {
    amountInr: number;
    method: WithdrawalMethod;
    accountHolderName: string;
    upiId?: string;
    bankName?: string;
    accountNumber?: string;
    ifscCode?: string;
    fundingSource: string;
    securityVerified: boolean;
    guardianImmediateConfirm?: boolean;
  }) => Promise<{ ok: boolean; message: string; status?: WithdrawalRequest['status'] }>;
  approveGuardianWithdrawal: (withdrawalId: string) => void;
  adminProcessWithdrawal: (
    withdrawalId: string,
    decision: 'successful' | 'failed',
    meta: { utrReference?: string; failureReason?: string }
  ) => void;
  adminGrantVerifiedCash: (studentId: string, amountInr: number, sponsorName: string) => void;
}

function makeDefaultStudentAccount(): StudentAccount {
  return {
    id: 'student_demo_1',
    name: 'आरव शर्मा',
    publicAlias: 'Aarav Learner',
    email: 'student@study2earn.local',
    passwordHash: 'demo_local_student',
    salt: 'demo_salt_s',
    role: 'student',
    grade: 'कक्षा 10',
    city: 'जयपुर',
    status: 'active',
    totalPoints: 240,
    availablePoints: 240,
    verifiedCashBalanceInr: 500,
    dailyPoints: 45,
    weeklyPoints: 185,
    monthlyPoints: 240,
    streakDays: 3,
    lastCheckInDate: null,
    lastPointResetDate: todayIsoDate(),
    gamesPlayed: 4,
    bestTypingWpm: 38,
    englishWordsLearned: 4,
    quizQuestionsAnswered: 6,
    mathQuestionsSolved: 5,
    hindiRoundsCompleted: 1,
    unlockedBadges: ['first_step', 'speed_typist', 'streak_starter'],
    guardian: {
      isMinor: true,
      guardianConsentGiven: true,
      guardianEmail: 'parent@example.local',
      dailyLimitMinutes: 90,
      hideFromPublicLeaderboard: false,
    },
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 6).toISOString(),
    soundEnabled: true,
    flaggedCount: 0,
  };
}

function makeDefaultAdminAccount(): StudentAccount {
  return {
    id: 'admin_demo_1',
    name: 'प्रशासक (Admin)',
    publicAlias: 'Study2Earn Admin',
    email: 'admin@study2earn.local',
    passwordHash: 'c8f1873e9791d688edc2473edfa84d3d205deea37ba5b98ed0a2070874da1e0c',
    salt: 's2e_admin_9f3c7a1e',
    role: 'admin',
    grade: 'प्रबंधन',
    city: 'नई दिल्ली',
    status: 'active',
    totalPoints: 0,
    availablePoints: 0,
    verifiedCashBalanceInr: 0,
    dailyPoints: 0,
    weeklyPoints: 0,
    monthlyPoints: 0,
    streakDays: 1,
    lastCheckInDate: null,
    lastPointResetDate: todayIsoDate(),
    gamesPlayed: 0,
    bestTypingWpm: 0,
    englishWordsLearned: 0,
    quizQuestionsAnswered: 0,
    mathQuestionsSolved: 0,
    hindiRoundsCompleted: 0,
    unlockedBadges: [],
    guardian: {
      isMinor: false,
      guardianConsentGiven: true,
      dailyLimitMinutes: 240,
      hideFromPublicLeaderboard: true,
    },
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 30).toISOString(),
    soundEnabled: true,
    flaggedCount: 0,
  };
}

function makeInitialTransactions(): RewardTransaction[] {
  return [
    {
      id: 'tx_1',
      studentId: 'student_demo_1',
      studentAlias: 'Aarav Learner',
      type: 'earn',
      source: 'सामान्य ज्ञान क्विज़',
      points: 45,
      timestamp: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
      verified: true,
    },
    {
      id: 'tx_2',
      studentId: 'student_demo_1',
      studentAlias: 'Aarav Learner',
      type: 'earn',
      source: 'टाइपिंग गति चुनौती (38 WPM)',
      points: 55,
      timestamp: new Date(Date.now() - 1000 * 60 * 60 * 26).toISOString(),
      verified: true,
    },
    {
      id: 'tx_3',
      studentId: 'student_demo_1',
      studentAlias: 'Aarav Learner',
      type: 'daily_checkin',
      source: 'दैनिक स्वागत पुरस्कार (Day 3)',
      points: 20,
      timestamp: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
      verified: true,
    },
  ];
}

function loadInitialState(): PersistedState {
  const defaultStudent = makeDefaultStudentAccount();
  const defaultAdmin = makeDefaultAdminAccount();
  const fallback: PersistedState = {
    accounts: [defaultStudent, defaultAdmin],
    activeAccountId: defaultStudent.id,
    games: INITIAL_GAMES,
    quizQuestions: INITIAL_QUIZ_QUESTIONS,
    missionsByUser: {
      [defaultStudent.id]: {
        date: todayIsoDate(),
        missions: INITIAL_DAILY_MISSIONS.map((m) =>
          m.id === 'm_quiz' ? { ...m, progress: 3 } : m.id === 'm_math' ? { ...m, progress: 5 } : m
        ),
      },
    },
    transactions: makeInitialTransactions(),
    scholarships: INITIAL_SCHOLARSHIPS,
    applications: INITIAL_APPLICATIONS,
    sponsors: INITIAL_SPONSORS,
    fraudAlerts: INITIAL_FRAUD_ALERTS,
    withdrawals: INITIAL_WITHDRAWALS,
    language: 'hi',
  };

  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    if (!Array.isArray(parsed.accounts) || parsed.accounts.length === 0) return fallback;
    const hydratedAccounts = parsed.accounts.map((acc) => {
      const migratedAdmin =
        acc.role === 'admin' && acc.passwordHash === 'demo_local_admin'
          ? {
              passwordHash: 'c8f1873e9791d688edc2473edfa84d3d205deea37ba5b98ed0a2070874da1e0c',
              salt: 's2e_admin_9f3c7a1e',
            }
          : {};
      return {
        ...acc,
        ...migratedAdmin,
        verifiedCashBalanceInr:
          typeof acc.verifiedCashBalanceInr === 'number'
            ? acc.verifiedCashBalanceInr
            : acc.id === 'student_demo_1'
              ? 500
              : 0,
      };
    });
    return {
      ...fallback,
      ...parsed,
      accounts: hydratedAccounts,
      games: Array.isArray(parsed.games) && parsed.games.length >= 8 ? parsed.games : INITIAL_GAMES,
      quizQuestions: Array.isArray(parsed.quizQuestions) && parsed.quizQuestions.length > 0 ? parsed.quizQuestions : INITIAL_QUIZ_QUESTIONS,
      scholarships: Array.isArray(parsed.scholarships) && parsed.scholarships.length > 0 ? parsed.scholarships : INITIAL_SCHOLARSHIPS,
      sponsors: Array.isArray(parsed.sponsors) && parsed.sponsors.length > 0 ? parsed.sponsors : INITIAL_SPONSORS,
      applications: Array.isArray(parsed.applications) ? parsed.applications : INITIAL_APPLICATIONS,
      fraudAlerts: Array.isArray(parsed.fraudAlerts) ? parsed.fraudAlerts : INITIAL_FRAUD_ALERTS,
      withdrawals: Array.isArray(parsed.withdrawals) ? parsed.withdrawals : INITIAL_WITHDRAWALS,
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : makeInitialTransactions(),
      missionsByUser: parsed.missionsByUser ?? fallback.missionsByUser,
      language: parsed.language === 'en' ? 'en' : 'hi',
    };
  } catch {
    return fallback;
  }
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState>(loadInitialState);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [adminUnlocked, setAdminUnlocked] = useState<boolean>(false);
  const [adminFailedAttempts, setAdminFailedAttempts] = useState<number>(0);
  const [adminLockUntil, setAdminLockUntil] = useState<number>(0);

  const pushToast = useCallback((text: string, tone: ToastMessage['tone'] = 'info') => {
    const id = createId('toast');
    setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors on restricted devices
    }
  }, [state]);

  const currentUser = useMemo(() => {
    if (!state.activeAccountId) return null;
    return state.accounts.find((a) => a.id === state.activeAccountId) ?? null;
  }, [state.accounts, state.activeAccountId]);

  useEffect(() => {
    soundFx.setEnabled(currentUser?.soundEnabled ?? true);
  }, [currentUser?.soundEnabled]);

  const missions = useMemo<DailyMission[]>(() => {
    if (!currentUser) return INITIAL_DAILY_MISSIONS;
    const today = todayIsoDate();
    const entry = state.missionsByUser[currentUser.id];
    if (!entry || entry.date !== today) {
      return INITIAL_DAILY_MISSIONS.map((m) => ({ ...m }));
    }
    return entry.missions;
  }, [currentUser, state.missionsByUser]);

  const setLanguage = useCallback((language: Language) => {
    setState((prev) => ({ ...prev, language }));
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const normalized = email.trim().toLowerCase();
    const found = state.accounts.find((a) => a.email.toLowerCase() === normalized);
    if (!found) {
      return { ok: false, error: 'यह ईमेल पंजीकृत नहीं है।' };
    }

    const hash = await hashPassword(password, found.salt);
    const isLegacyDemoStudent =
      found.role === 'student' &&
      found.passwordHash === 'demo_local_student' &&
      password === 'student123';

    if (hash !== found.passwordHash && !isLegacyDemoStudent) {
      if (found.role === 'admin') {
        setState((prev) => ({
          ...prev,
          fraudAlerts: [
            {
              id: createId('alert'),
              studentId: 'admin_auth_guard',
              studentAlias: 'Admin Login Guard',
              reason: 'गलत एडमिन पासवर्ड प्रयास',
              severity: 'high',
              details: 'प्रशासक खाते में अमान्य पासवर्ड से लॉगिन का प्रयास हुआ।',
              timestamp: new Date().toISOString(),
              resolved: false,
            },
            ...prev.fraudAlerts,
          ],
        }));
      }
      return { ok: false, error: 'पासवर्ड गलत है। कृपया पुनः प्रयास करें।' };
    }

    // Always require explicit second password gate inside Admin Panel
    setAdminUnlocked(false);
    setState((prev) => ({ ...prev, activeAccountId: found.id }));
    pushToast(`स्वागत है, ${found.name}!`, 'success');
    soundFx.coin();
    return { ok: true };
  }, [state.accounts, pushToast]);

  const register = useCallback(
    async (payload: {
      name: string;
      email: string;
      password: string;
      grade: string;
      city: string;
      isMinor: boolean;
      guardianConsent: boolean;
      guardianEmail?: string;
    }) => {
      const normalized = payload.email.trim().toLowerCase();
      if (!normalized || !normalized.includes('@')) {
        return { ok: false, error: 'कृपया एक मान्य ईमेल पता दर्ज करें।' };
      }
      if (payload.password.length < 6) {
        return { ok: false, error: 'पासवर्ड कम से कम 6 अक्षरों का होना चाहिए।' };
      }
      if (payload.isMinor && !payload.guardianConsent) {
        return { ok: false, error: '18 वर्ष से कम उम्र के छात्रों के लिए माता-पिता/अभिभावक की सहमति आवश्यक है।' };
      }

      // Duplicate account detection
      const exists = state.accounts.some((a) => a.email.toLowerCase() === normalized);
      if (exists) {
        const alert: FraudAlert = {
          id: createId('alert'),
          studentId: 'duplicate_check',
          studentAlias: payload.name.trim() || 'Unknown',
          reason: 'डुप्लीकेट पंजीकरण प्रयास',
          severity: 'low',
          details: `पहले से पंजीकृत ईमेल से दोबारा खाता बनाने का प्रयास (${normalized.slice(0, 3)}***)।`,
          timestamp: new Date().toISOString(),
          resolved: false,
        };
        setState((prev) => ({ ...prev, fraudAlerts: [alert, ...prev.fraudAlerts] }));
        return { ok: false, error: 'इस ईमेल से पहले से एक खाता मौजूद है।' };
      }

      const salt = generateSalt();
      const passwordHash = await hashPassword(payload.password, salt);
      const firstName = payload.name.trim().split(' ')[0] || 'Student';
      const newAccount: StudentAccount = {
        id: createId('stu'),
        name: payload.name.trim(),
        publicAlias: `${firstName} ${Math.floor(10 + Math.random() * 89)}`,
        email: normalized,
        passwordHash,
        salt,
        role: 'student',
        grade: payload.grade.trim() || 'कक्षा 10',
        city: payload.city.trim() || 'भारत',
        status: 'active',
        totalPoints: 25,
        availablePoints: 25,
        verifiedCashBalanceInr: 0,
        dailyPoints: 25,
        weeklyPoints: 25,
        monthlyPoints: 25,
        streakDays: 1,
        lastCheckInDate: null,
        lastPointResetDate: todayIsoDate(),
        gamesPlayed: 0,
        bestTypingWpm: 0,
        englishWordsLearned: 0,
        quizQuestionsAnswered: 0,
        mathQuestionsSolved: 0,
        hindiRoundsCompleted: 0,
        unlockedBadges: [],
        guardian: {
          isMinor: payload.isMinor,
          guardianConsentGiven: !payload.isMinor || payload.guardianConsent,
          guardianEmail: payload.guardianEmail?.trim(),
          dailyLimitMinutes: 90,
          hideFromPublicLeaderboard: false,
        },
        createdAt: new Date().toISOString(),
        soundEnabled: true,
        flaggedCount: 0,
      };

      const welcomeTx: RewardTransaction = {
        id: createId('tx'),
        studentId: newAccount.id,
        studentAlias: newAccount.publicAlias,
        type: 'earn',
        source: 'स्वागत बोनस (निःशुल्क पंजीकरण)',
        points: 25,
        timestamp: new Date().toISOString(),
        verified: true,
      };

      setState((prev) => ({
        ...prev,
        accounts: [newAccount, ...prev.accounts],
        activeAccountId: newAccount.id,
        transactions: [welcomeTx, ...prev.transactions],
        missionsByUser: {
          ...prev.missionsByUser,
          [newAccount.id]: { date: todayIsoDate(), missions: INITIAL_DAILY_MISSIONS.map((m) => ({ ...m })) },
        },
      }));
      soundFx.victory();
      pushToast('खाता सफलतापूर्वक बन गया! +25 स्वागत अंक जोड़े गए।', 'success');
      return { ok: true };
    },
    [state.accounts, pushToast]
  );

  const recoverPassword = useCallback(async (email: string, newPassword: string) => {
    const normalized = email.trim().toLowerCase();
    const target = state.accounts.find((a) => a.email.toLowerCase() === normalized);
    if (!target) {
      return { ok: false, error: 'इस ईमेल से जुड़ा कोई खाता नहीं मिला।' };
    }
    if (target.role === 'admin') {
      return {
        ok: false,
        error: 'सुरक्षा नियम: प्रशासक पासवर्ड सार्वजनिक रिकवरी से नहीं बदला जा सकता। कृपया एडमिन पैनल के भीतर से बदलें।',
      };
    }
    if (newPassword.length < 6) {
      return { ok: false, error: 'नया पासवर्ड कम से कम 6 अक्षरों का होना चाहिए।' };
    }
    const salt = generateSalt();
    const passwordHash = await hashPassword(newPassword, salt);
    setState((prev) => ({
      ...prev,
      accounts: prev.accounts.map((a) => (a.id === target.id ? { ...a, salt, passwordHash } : a)),
    }));
    pushToast('पासवर्ड स्थानीय खाते के लिए सफलतापूर्वक अपडेट किया गया।', 'success');
    return { ok: true };
  }, [state.accounts, pushToast]);

  const verifyAdminPassword = useCallback(
    async (password: string): Promise<{ ok: boolean; error?: string }> => {
      if (!currentUser || currentUser.role !== 'admin') {
        return { ok: false, error: 'अनधिकृत पहुँच। केवल प्रशासक ही अनुमति प्राप्त हैं।' };
      }
      const now = Date.now();
      if (adminLockUntil > now) {
        const waitSec = Math.ceil((adminLockUntil - now) / 1000);
        return { ok: false, error: `अधिक गलत प्रयासों के कारण पैनल लॉक है। कृपया ${waitSec} सेकंड बाद पुनः प्रयास करें।` };
      }
      const hash = await hashPassword(password, currentUser.salt);
      if (hash !== currentUser.passwordHash) {
        const nextAttempts = adminFailedAttempts + 1;
        setAdminFailedAttempts(nextAttempts);
        if (nextAttempts >= 5) {
          setAdminLockUntil(Date.now() + 30000);
          setAdminFailedAttempts(0);
          setState((prev) => ({
            ...prev,
            fraudAlerts: [
              {
                id: createId('alert'),
                studentId: 'admin_panel_lock',
                studentAlias: 'Admin Panel Guard',
                reason: 'एडमिन पैनल पर 5 बार गलत पासवर्ड प्रयास',
                severity: 'high',
                details: 'अस्थायी 30-सेकंड सुरक्षा लॉकआउट सक्रिय किया गया।',
                timestamp: new Date().toISOString(),
                resolved: false,
              },
              ...prev.fraudAlerts,
            ],
          }));
          return { ok: false, error: '5 गलत प्रयास! सुरक्षा हेतु एडमिन पैनल 30 सेकंड के लिए लॉक कर दिया गया है।' };
        }
        return { ok: false, error: `गलत एडमिन पासवर्ड। शेष प्रयास: ${5 - nextAttempts}` };
      }
      setAdminFailedAttempts(0);
      setAdminLockUntil(0);
      setAdminUnlocked(true);
      soundFx.correct();
      pushToast('एडमिन पैनल सफलतापूर्वक अनलॉक किया गया।', 'success');
      return { ok: true };
    },
    [currentUser, adminFailedAttempts, adminLockUntil, pushToast]
  );

  const lockAdminPanel = useCallback(() => {
    setAdminUnlocked(false);
    pushToast('एडमिन पैनल सुरक्षित रूप से लॉक किया गया।', 'info');
  }, [pushToast]);

  const changeAdminPassword = useCallback(
    async (currentPassword: string, newPassword: string): Promise<{ ok: boolean; error?: string }> => {
      if (!currentUser || currentUser.role !== 'admin') {
        return { ok: false, error: 'केवल प्रशासक पासवर्ड बदल सकते हैं।' };
      }
      const currentHash = await hashPassword(currentPassword, currentUser.salt);
      if (currentHash !== currentUser.passwordHash) {
        return { ok: false, error: 'वर्तमान पासवर्ड गलत है।' };
      }
      if (newPassword.length < 8) {
        return { ok: false, error: 'नया एडमिन पासवर्ड कम से कम 8 अक्षरों का होना चाहिए।' };
      }
      const salt = generateSalt();
      const passwordHash = await hashPassword(newPassword, salt);
      setState((prev) => ({
        ...prev,
        accounts: prev.accounts.map((a) =>
          a.id === currentUser.id ? { ...a, salt, passwordHash } : a
        ),
      }));
      soundFx.correct();
      pushToast('एडमिन पासवर्ड सफलतापूर्वक बदल दिया गया।', 'success');
      return { ok: true };
    },
    [currentUser, pushToast]
  );

  const logout = useCallback(() => {
    setAdminUnlocked(false);
    setState((prev) => ({ ...prev, activeAccountId: null }));
    pushToast('आप सफलतापूर्वक लॉग आउट हो गए हैं।', 'info');
  }, [pushToast]);

  const updateProfile = useCallback(
    (patch: Partial<Pick<StudentAccount, 'name' | 'publicAlias' | 'grade' | 'city' | 'soundEnabled'>> & { guardian?: Partial<StudentAccount['guardian']> }) => {
      if (!currentUser) return;
      setState((prev) => ({
        ...prev,
        accounts: prev.accounts.map((a) => {
          if (a.id !== currentUser.id) return a;
          return {
            ...a,
            ...patch,
            guardian: patch.guardian ? { ...a.guardian, ...patch.guardian } : a.guardian,
          };
        }),
      }));
      pushToast('प्रोफ़ाइल व अभिभावक नियंत्रण सहेजे गए।', 'success');
    },
    [currentUser, pushToast]
  );

  const claimDailyCheckIn = useCallback(() => {
    if (!currentUser) return { ok: false, message: 'पहले लॉगिन करें।', points: 0 };
    const today = todayIsoDate();
    if (currentUser.lastCheckInDate === today) {
      return { ok: false, message: 'आप आज का दैनिक पुरस्कार पहले ही ले चुके हैं।', points: 0 };
    }

    const nextStreak = currentUser.streakDays + 1;
    const rewardPts = Math.min(50, 10 + ((nextStreak - 1) % 7) * 5);

    const tx: RewardTransaction = {
      id: createId('tx'),
      studentId: currentUser.id,
      studentAlias: currentUser.publicAlias,
      type: 'daily_checkin',
      source: `दैनिक पुरस्कार (Day ${nextStreak} स्ट्रीक)`,
      points: rewardPts,
      timestamp: new Date().toISOString(),
      verified: true,
    };

    setState((prev) => ({
      ...prev,
      accounts: prev.accounts.map((a) => {
        if (a.id !== currentUser.id) return a;
        const resetDaily = a.lastPointResetDate !== today;
        const updated: StudentAccount = {
          ...a,
          totalPoints: a.totalPoints + rewardPts,
          availablePoints: a.availablePoints + rewardPts,
          dailyPoints: (resetDaily ? 0 : a.dailyPoints) + rewardPts,
          weeklyPoints: a.weeklyPoints + rewardPts,
          monthlyPoints: a.monthlyPoints + rewardPts,
          streakDays: nextStreak,
          lastCheckInDate: today,
          lastPointResetDate: today,
        };
        const unlocked = checkBadgeUnlocks(updated);
        if (unlocked.length) updated.unlockedBadges = [...updated.unlockedBadges, ...unlocked];
        return updated;
      }),
      transactions: [tx, ...prev.transactions],
    }));

    soundFx.coin();
    pushToast(`+${rewardPts} दैनिक स्वर्ण अंक प्राप्त हुए!`, 'success');
    return { ok: true, message: `+${rewardPts} दैनिक पुरस्कार अंक जोड़े गए!`, points: rewardPts };
  }, [currentUser, pushToast]);

  const recordGameResult = useCallback(
    (result: GameResultPayload): RewardValidationOutcome => {
      if (!currentUser) {
        return { allowed: false, awardedPoints: 0, reason: 'अंक जमा करने के लिए कृपया लॉगिन करें।' };
      }
      const game = state.games.find((g) => g.id === result.gameId);
      if (!game) {
        return { allowed: false, awardedPoints: 0, reason: 'गेम डेटा उपलब्ध नहीं है।' };
      }

      const today = todayIsoDate();
      const hydratedStudent: StudentAccount =
        currentUser.lastPointResetDate === today ? currentUser : { ...currentUser, dailyPoints: 0, lastPointResetDate: today };

      const outcome = validateAndComputeReward(hydratedStudent, game, result);

      setState((prev) => {
        const nextAlerts = outcome.flaggedAlert ? [outcome.flaggedAlert, ...prev.fraudAlerts] : prev.fraudAlerts;

        // Update daily mission progress even if daily cap reached (for fair learning tracking)
        const currentEntry = prev.missionsByUser[currentUser.id];
        const baseMissions =
          currentEntry && currentEntry.date === today ? currentEntry.missions : INITIAL_DAILY_MISSIONS.map((m) => ({ ...m }));

        const updatedMissions = outcome.allowed
          ? baseMissions.map((m) => {
              if (m.claimed) return m;
              let inc = 0;
              if (m.metric === 'quiz' && (result.gameId === 'gk' || result.gameId === 'brain')) {
                inc = result.questionsAnswered ?? 5;
              } else if (m.metric === 'english' && result.gameId === 'english') {
                inc = result.itemsLearned ?? 5;
              } else if (m.metric === 'typing' && result.gameId === 'typing') {
                inc = 1;
              } else if (m.metric === 'math' && result.gameId === 'math') {
                inc = result.questionsAnswered ?? 5;
              } else if (m.metric === 'hindi' && result.gameId === 'hindi') {
                inc = 1;
              }
              return inc > 0 ? { ...m, progress: Math.min(m.target, m.progress + inc) } : m;
            })
          : baseMissions;

        const nextAccounts = prev.accounts.map((a) => {
          if (a.id !== currentUser.id) return a;
          const resetDaily = a.lastPointResetDate !== today;
          const updated: StudentAccount = {
            ...a,
            totalPoints: a.totalPoints + outcome.awardedPoints,
            availablePoints: a.availablePoints + outcome.awardedPoints,
            dailyPoints: (resetDaily ? 0 : a.dailyPoints) + outcome.awardedPoints,
            weeklyPoints: a.weeklyPoints + outcome.awardedPoints,
            monthlyPoints: a.monthlyPoints + outcome.awardedPoints,
            lastPointResetDate: today,
            gamesPlayed: outcome.allowed ? a.gamesPlayed + 1 : a.gamesPlayed,
            bestTypingWpm: result.wpm ? Math.max(a.bestTypingWpm, result.wpm) : a.bestTypingWpm,
            englishWordsLearned:
              result.gameId === 'english' && outcome.allowed
                ? a.englishWordsLearned + (result.itemsLearned ?? 0)
                : a.englishWordsLearned,
            quizQuestionsAnswered:
              (result.gameId === 'gk' || result.gameId === 'brain') && outcome.allowed
                ? a.quizQuestionsAnswered + (result.questionsAnswered ?? 0)
                : a.quizQuestionsAnswered,
            mathQuestionsSolved:
              result.gameId === 'math' && outcome.allowed
                ? a.mathQuestionsSolved + (result.questionsAnswered ?? 0)
                : a.mathQuestionsSolved,
            hindiRoundsCompleted:
              result.gameId === 'hindi' && outcome.allowed ? a.hindiRoundsCompleted + 1 : a.hindiRoundsCompleted,
            flaggedCount: outcome.flaggedAlert ? a.flaggedCount + 1 : a.flaggedCount,
          };
          const unlocked = checkBadgeUnlocks(updated);
          if (unlocked.length) {
            updated.unlockedBadges = [...updated.unlockedBadges, ...unlocked];
          }
          return updated;
        });

        const nextTx =
          outcome.awardedPoints > 0
            ? [
                {
                  id: createId('tx'),
                  studentId: currentUser.id,
                  studentAlias: currentUser.publicAlias,
                  type: 'earn' as const,
                  source: `${game.titleHi}${result.wpm ? ` (${result.wpm} WPM)` : ''}`,
                  points: outcome.awardedPoints,
                  timestamp: new Date().toISOString(),
                  verified: true,
                },
                ...prev.transactions,
              ]
            : prev.transactions;

        return {
          ...prev,
          accounts: nextAccounts,
          fraudAlerts: nextAlerts,
          transactions: nextTx,
          missionsByUser: {
            ...prev.missionsByUser,
            [currentUser.id]: { date: today, missions: updatedMissions },
          },
        };
      });

      if (outcome.allowed && outcome.awardedPoints > 0) {
        soundFx.victory();
        pushToast(`+${outcome.awardedPoints} सत्यापित पुरस्कार अंक अर्जित!`, 'success');
      } else if (!outcome.allowed) {
        soundFx.wrong();
        pushToast(outcome.reason, 'warning');
      }
      return outcome;
    },
    [currentUser, state.games, pushToast]
  );

  const claimMission = useCallback(
    (missionId: string) => {
      if (!currentUser) return { ok: false, message: 'पहले लॉगिन करें।' };
      const today = todayIsoDate();
      const target = missions.find((m) => m.id === missionId);
      if (!target) return { ok: false, message: 'मिशन नहीं मिला।' };
      if (target.claimed) return { ok: false, message: 'यह पुरस्कार पहले ही लिया जा चुका है।' };
      if (target.progress < target.target) {
        return { ok: false, message: 'पहले इस दैनिक मिशन का लक्ष्य पूरा करें।' };
      }

      const tx: RewardTransaction = {
        id: createId('tx'),
        studentId: currentUser.id,
        studentAlias: currentUser.publicAlias,
        type: 'mission',
        source: `दैनिक मिशन: ${target.titleHi}`,
        points: target.rewardPoints,
        timestamp: new Date().toISOString(),
        verified: true,
      };

      setState((prev) => ({
        ...prev,
        accounts: prev.accounts.map((a) => {
          if (a.id !== currentUser.id) return a;
          const updated: StudentAccount = {
            ...a,
            totalPoints: a.totalPoints + target.rewardPoints,
            availablePoints: a.availablePoints + target.rewardPoints,
            dailyPoints: a.dailyPoints + target.rewardPoints,
            weeklyPoints: a.weeklyPoints + target.rewardPoints,
            monthlyPoints: a.monthlyPoints + target.rewardPoints,
          };
          const unlocked = checkBadgeUnlocks(updated);
          if (unlocked.length) updated.unlockedBadges = [...updated.unlockedBadges, ...unlocked];
          return updated;
        }),
        transactions: [tx, ...prev.transactions],
        missionsByUser: {
          ...prev.missionsByUser,
          [currentUser.id]: {
            date: today,
            missions: missions.map((m) => (m.id === missionId ? { ...m, claimed: true } : m)),
          },
        },
      }));
      soundFx.coin();
      pushToast(`मिशन पूरा! +${target.rewardPoints} अंक वॉलेट में जोड़े गए।`, 'success');
      return { ok: true, message: `+${target.rewardPoints} अंक प्राप्त!` };
    },
    [currentUser, missions, pushToast]
  );

  const redeemReward = useCallback(
    (reward: EligibleReward) => {
      if (!currentUser) return { ok: false, message: 'कृपया पहले लॉगिन करें।' };
      if (currentUser.availablePoints < reward.pointsCost) {
        return { ok: false, message: `अपर्याप्त अंक। आवश्यक: ${reward.pointsCost} अंक।` };
      }
      const tx: RewardTransaction = {
        id: createId('tx'),
        studentId: currentUser.id,
        studentAlias: currentUser.publicAlias,
        type: 'redeem',
        source: `मोचन: ${reward.titleHi} (${reward.sponsorName})`,
        points: -reward.pointsCost,
        timestamp: new Date().toISOString(),
        verified: true,
        note: 'गैर-नकद शैक्षिक पुरस्कार अनुरोध दर्ज',
      };
      setState((prev) => ({
        ...prev,
        accounts: prev.accounts.map((a) =>
          a.id === currentUser.id ? { ...a, availablePoints: a.availablePoints - reward.pointsCost } : a
        ),
        transactions: [tx, ...prev.transactions],
      }));
      soundFx.coin();
      pushToast(`${reward.titleHi} का मोचन अनुरोध सफलतापूर्वक दर्ज किया गया।`, 'success');
      return { ok: true, message: 'मोचन अनुरोध दर्ज।' };
    },
    [currentUser, pushToast]
  );

  const applyScholarship = useCallback(
    (payload: { scholarshipId: string; academicGoal: string; schoolName: string; guardianConfirmed: boolean }) => {
      if (!currentUser) return { ok: false, message: 'आवेदन के लिए कृपया पहले लॉगिन करें।' };
      const sch = state.scholarships.find((s) => s.id === payload.scholarshipId);
      if (!sch) return { ok: false, message: 'छात्रवृत्ति उपलब्ध नहीं है।' };
      if (currentUser.totalPoints < sch.minPointsRequired) {
        return { ok: false, message: `इस छात्रवृत्ति के लिए न्यूनतम ${sch.minPointsRequired} अंक आवश्यक हैं।` };
      }
      if (currentUser.guardian.isMinor && !payload.guardianConfirmed) {
        return { ok: false, message: 'कृपया माता-पिता/अभिभावक की सहमति की पुष्टि करें।' };
      }
      const duplicate = state.applications.some(
        (ap) => ap.studentId === currentUser.id && ap.scholarshipId === sch.id
      );
      if (duplicate) {
        return { ok: false, message: 'आप इस छात्रवृत्ति के लिए पहले ही आवेदन कर चुके हैं।' };
      }
      const app: ScholarshipApplication = {
        id: createId('app'),
        scholarshipId: sch.id,
        scholarshipTitle: sch.titleHi,
        studentId: currentUser.id,
        studentAlias: currentUser.publicAlias,
        studentGrade: currentUser.grade,
        studentPointsAtApply: currentUser.totalPoints,
        academicGoal: payload.academicGoal.trim(),
        schoolName: payload.schoolName.trim(),
        guardianConfirmed: payload.guardianConfirmed,
        status: 'under_review',
        submittedAt: new Date().toISOString(),
      };
      setState((prev) => ({ ...prev, applications: [app, ...prev.applications] }));
      soundFx.correct();
      pushToast('छात्रवृत्ति आवेदन सफलतापूर्वक जमा किया गया!', 'success');
      return { ok: true, message: 'आवेदन समीक्षाधीन।' };
    },
    [currentUser, state.scholarships, state.applications, pushToast]
  );

  // Admin actions
  const toggleGameEnabled = useCallback((gameId: GameId) => {
    setState((prev) => ({
      ...prev,
      games: prev.games.map((g) => (g.id === gameId ? { ...g, enabled: !g.enabled } : g)),
    }));
  }, []);

  const addGameConfig = useCallback((game: Omit<GameConfig, 'id' | 'enabled'> & { id: GameId }) => {
    setState((prev) => ({
      ...prev,
      games: prev.games.some((g) => g.id === game.id)
        ? prev.games.map((g) => (g.id === game.id ? { ...g, ...game, enabled: true } : g))
        : [...prev.games, { ...game, enabled: true }],
    }));
    pushToast('गेम कॉन्फ़िगरेशन अपडेट किया गया।', 'success');
  }, [pushToast]);

  const addQuizQuestion = useCallback((question: Omit<QuizQuestion, 'id'>) => {
    const newQ: QuizQuestion = { ...question, id: createId('q') };
    setState((prev) => ({ ...prev, quizQuestions: [newQ, ...prev.quizQuestions] }));
    pushToast('नया क्विज़ प्रश्न जोड़ा गया — यह तुरंत क्विज़ में लाइव है!', 'success');
  }, [pushToast]);

  const deleteQuizQuestion = useCallback((questionId: string) => {
    setState((prev) => ({ ...prev, quizQuestions: prev.quizQuestions.filter((q) => q.id !== questionId) }));
    pushToast('प्रश्न हटाया गया।', 'info');
  }, [pushToast]);

  const adjustStudentPoints = useCallback((studentId: string, delta: number, reason: string) => {
    setState((prev) => {
      const target = prev.accounts.find((a) => a.id === studentId);
      if (!target) return prev;
      const tx: RewardTransaction = {
        id: createId('tx'),
        studentId,
        studentAlias: target.publicAlias,
        type: 'admin_adjust',
        source: `एडमिन समायोजन: ${reason || 'सत्यापन'}`,
        points: delta,
        timestamp: new Date().toISOString(),
        verified: true,
      };
      return {
        ...prev,
        accounts: prev.accounts.map((a) =>
          a.id === studentId
            ? {
                ...a,
                totalPoints: Math.max(0, a.totalPoints + delta),
                availablePoints: Math.max(0, a.availablePoints + delta),
              }
            : a
        ),
        transactions: [tx, ...prev.transactions],
      };
    });
    pushToast('छात्र के अंक अपडेट किए गए।', 'success');
  }, [pushToast]);

  const toggleStudentStatus = useCallback((studentId: string) => {
    setState((prev) => ({
      ...prev,
      accounts: prev.accounts.map((a) =>
        a.id === studentId ? { ...a, status: a.status === 'active' ? 'suspended' : 'active' } : a
      ),
    }));
    pushToast('खाता स्थिति अपडेट की गई।', 'info');
  }, [pushToast]);

  const addScholarship = useCallback((scholarship: Omit<Scholarship, 'id'>) => {
    setState((prev) => ({
      ...prev,
      scholarships: [{ ...scholarship, id: createId('sch') }, ...prev.scholarships],
    }));
    pushToast('नई सत्यापित छात्रवृत्ति जोड़ी गई।', 'success');
  }, [pushToast]);

  const reviewApplication = useCallback((appId: string, status: ApplicationStatus, adminNote: string) => {
    let creditedInr = 0;
    setState((prev) => {
      const targetApp = prev.applications.find((ap) => ap.id === appId);
      const shouldCreditCash =
        targetApp && status === 'approved' && targetApp.status !== 'approved';
      const sch = shouldCreditCash
        ? prev.scholarships.find((s) => s.id === targetApp.scholarshipId)
        : undefined;
      if (sch && shouldCreditCash) {
        creditedInr = sch.amountInr;
      }

      const nextAccounts =
        shouldCreditCash && sch && targetApp
          ? prev.accounts.map((a) =>
              a.id === targetApp.studentId
                ? { ...a, verifiedCashBalanceInr: a.verifiedCashBalanceInr + sch.amountInr }
                : a
            )
          : prev.accounts;

      return {
        ...prev,
        accounts: nextAccounts,
        applications: prev.applications.map((ap) =>
          ap.id === appId ? { ...ap, status, adminNote } : ap
        ),
      };
    });
    if (creditedInr > 0) {
      pushToast(`छात्रवृत्ति स्वीकृत! ₹${creditedInr.toLocaleString('en-IN')} सत्यापित नकद बैलेंस में जोड़े गए।`, 'success');
    } else {
      pushToast('आवेदन स्थिति अपडेट कर दी गई।', 'success');
    }
  }, [pushToast]);

  const resolveFraudAlert = useCallback((alertId: string) => {
    setState((prev) => ({
      ...prev,
      fraudAlerts: prev.fraudAlerts.map((al) =>
        al.id === alertId ? { ...al, resolved: true } : al
      ),
    }));
    pushToast('अलर्ट समीक्षा पूर्ण चिह्नित।', 'info');
  }, [pushToast]);

  const addSponsor = useCallback((sponsor: Omit<Sponsor, 'id'>) => {
    setState((prev) => ({
      ...prev,
      sponsors: [{ ...sponsor, id: createId('sp') }, ...prev.sponsors],
    }));
    pushToast('नया प्रायोजक जोड़ा गया।', 'success');
  }, [pushToast]);

  const toggleSponsorVerified = useCallback((sponsorId: string) => {
    setState((prev) => ({
      ...prev,
      sponsors: prev.sponsors.map((s) => (s.id === sponsorId ? { ...s, verified: !s.verified } : s)),
    }));
  }, []);

  const requestWithdrawal = useCallback(
    async (payload: {
      amountInr: number;
      method: WithdrawalMethod;
      accountHolderName: string;
      upiId?: string;
      bankName?: string;
      accountNumber?: string;
      ifscCode?: string;
      fundingSource: string;
      securityVerified: boolean;
      guardianImmediateConfirm?: boolean;
    }): Promise<{ ok: boolean; message: string; status?: WithdrawalRequest['status'] }> => {
      if (!currentUser) {
        return { ok: false, message: 'निकासी के लिए कृपया पहले लॉगिन करें।' };
      }
      if (currentUser.status === 'suspended') {
        return { ok: false, message: 'आपका खाता समीक्षा के लिए निलंबित है।' };
      }
      if (!payload.securityVerified) {
        return { ok: false, message: 'कृपया पहले सुरक्षित भुगतान सत्यापन कोड की पुष्टि करें।' };
      }
      const amount = Math.floor(Number(payload.amountInr) || 0);
      if (amount < MIN_WITHDRAWAL_INR) {
        return { ok: false, message: `न्यूनतम निकासी सीमा ₹${MIN_WITHDRAWAL_INR} है।` };
      }
      if (amount > MAX_SINGLE_WITHDRAWAL_INR) {
        return { ok: false, message: `एक बार में अधिकतम ₹${MAX_SINGLE_WITHDRAWAL_INR.toLocaleString('en-IN')} निकाला जा सकता है।` };
      }
      if (amount > currentUser.verifiedCashBalanceInr) {
        return { ok: false, message: 'अपर्याप्त सत्यापित नकद बैलेंस। अभ्यास अंक नकद में नहीं बदले जाते।' };
      }

      const verifiedSponsorTotal = state.sponsors
        .filter((s) => s.verified)
        .reduce((sum, s) => sum + s.committedFundInr, 0);
      const alreadyCommittedOut = state.withdrawals
        .filter((w) => w.status === 'successful' || w.status === 'pending' || w.status === 'awaiting_guardian')
        .reduce((sum, w) => sum + w.amountInr, 0);

      if (alreadyCommittedOut + amount > verifiedSponsorTotal) {
        return { ok: false, message: 'वर्तमान वास्तविक पुरस्कार कोष सीमा के कारण अभी निकासी उपलब्ध नहीं है।' };
      }

      if (!payload.accountHolderName.trim() || payload.accountHolderName.trim().length < 2) {
        return { ok: false, message: 'कृपया खाताधारक / अभिभावक का पूरा नाम दर्ज करें।' };
      }

      let maskedDestination = '';
      let rawForHash = '';
      let bankName: string | undefined;
      let ifscCode: string | undefined;

      if (payload.method === 'upi') {
        const upi = payload.upiId?.trim() ?? '';
        if (!validateUpiId(upi)) {
          return { ok: false, message: 'कृपया मान्य UPI ID दर्ज करें (उदा. name@oksbi)।' };
        }
        maskedDestination = maskUpiId(upi);
        rawForHash = `upi:${upi}`;
      } else {
        const acc = (payload.accountNumber ?? '').replace(/\s+/g, '');
        const ifsc = (payload.ifscCode ?? '').trim().toUpperCase();
        const bank = (payload.bankName ?? '').trim();
        if (!bank) {
          return { ok: false, message: 'कृपया बैंक का नाम दर्ज करें।' };
        }
        if (!validateBankAccount(acc)) {
          return { ok: false, message: 'कृपया 9 से 18 अंकों की मान्य बैंक खाता संख्या दर्ज करें।' };
        }
        if (!validateIfscCode(ifsc)) {
          return { ok: false, message: 'कृपया मान्य 11-अक्षरों का IFSC कोड दर्ज करें (उदा. SBIN0001234)।' };
        }
        maskedDestination = maskBankAccount(acc);
        rawForHash = `bank:${acc}:${ifsc}`;
        bankName = bank;
        ifscCode = ifsc;
      }

      const destinationHash = await hashPaymentDestination(rawForHash);
      const duplicateOnOtherStudent = state.withdrawals.some(
        (w) => w.destinationHash === destinationHash && w.studentId !== currentUser.id
      );

      const isMinor = currentUser.guardian.isMinor;
      const guardianApproved = !isMinor || Boolean(payload.guardianImmediateConfirm);
      const initialStatus: WithdrawalRequest['status'] = guardianApproved ? 'pending' : 'awaiting_guardian';

      const req: WithdrawalRequest = {
        id: createId('wd'),
        studentId: currentUser.id,
        studentAlias: currentUser.publicAlias,
        isMinor,
        amountInr: amount,
        feeInr: WITHDRAWAL_FEE_INR,
        method: payload.method,
        accountHolderName: payload.accountHolderName.trim(),
        maskedDestination,
        destinationHash,
        bankName,
        ifscCode,
        fundingSource: payload.fundingSource || 'सत्यापित प्रायोजक पुरस्कार कोष',
        status: initialStatus,
        guardianApproved,
        guardianEmailMasked: maskEmail(currentUser.guardian.guardianEmail),
        securityVerified: true,
        requestedAt: new Date().toISOString(),
      };

      setState((prev) => {
        const nextAlerts = duplicateOnOtherStudent
          ? [
              {
                id: createId('alert'),
                studentId: currentUser.id,
                studentAlias: currentUser.publicAlias,
                reason: 'डुप्लीकेट भुगतान माध्यम जाँच (Shared Payout ID)',
                severity: 'high' as const,
                details: `${payload.method.toUpperCase()} भुगतान विवरण पहले से किसी अन्य छात्र खाते से जुड़ा हुआ पाया गया।`,
                timestamp: new Date().toISOString(),
                resolved: false,
              },
              ...prev.fraudAlerts,
            ]
          : prev.fraudAlerts;

        return {
          ...prev,
          accounts: prev.accounts.map((a) =>
            a.id === currentUser.id
              ? { ...a, verifiedCashBalanceInr: Math.max(0, a.verifiedCashBalanceInr - amount) }
              : a
          ),
          withdrawals: [req, ...prev.withdrawals],
          fraudAlerts: nextAlerts,
        };
      });

      soundFx.coin();
      const msg =
        initialStatus === 'awaiting_guardian'
          ? `₹${amount} का अनुरोध दर्ज — अभिभावक अनुमोदन के बाद एडमिन समीक्षा में जाएगा।`
          : `₹${amount} की निःशुल्क ${payload.method === 'upi' ? 'UPI' : 'बैंक'} निकासी एडमिन स्वीकृति हेतु भेजी गई।`;
      pushToast(msg, 'success');
      return { ok: true, message: msg, status: initialStatus };
    },
    [currentUser, state.sponsors, state.withdrawals, pushToast]
  );

  const approveGuardianWithdrawal = useCallback(
    (withdrawalId: string) => {
      setState((prev) => ({
        ...prev,
        withdrawals: prev.withdrawals.map((w) =>
          w.id === withdrawalId && w.status === 'awaiting_guardian'
            ? { ...w, guardianApproved: true, status: 'pending' }
            : w
        ),
      }));
      soundFx.correct();
      pushToast('माता-पिता/अभिभावक अनुमोदन दर्ज — अनुरोध अब एडमिन भुगतान कतार में है।', 'success');
    },
    [pushToast]
  );

  const adminProcessWithdrawal = useCallback(
    (
      withdrawalId: string,
      decision: 'successful' | 'failed',
      meta: { utrReference?: string; failureReason?: string }
    ) => {
      setState((prev) => {
        const target = prev.withdrawals.find((w) => w.id === withdrawalId);
        if (!target || (target.status !== 'pending' && target.status !== 'awaiting_guardian')) {
          return prev;
        }
        const now = new Date().toISOString();
        const nextWithdrawals = prev.withdrawals.map((w) => {
          if (w.id !== withdrawalId) return w;
          if (decision === 'successful') {
            return {
              ...w,
              status: 'successful' as const,
              utrReference: meta.utrReference?.trim() || generateUtrReference(),
              processedAt: now,
              failureReason: undefined,
            };
          }
          return {
            ...w,
            status: 'failed' as const,
            failureReason:
              meta.failureReason?.trim() ||
              'भुगतान सत्यापन पूरा नहीं हो सका — पूरी राशि सुरक्षित रूप से नकद बैलेंस में वापस कर दी गई।',
            processedAt: now,
          };
        });

        const nextAccounts =
          decision === 'failed'
            ? prev.accounts.map((a) =>
                a.id === target.studentId
                  ? { ...a, verifiedCashBalanceInr: a.verifiedCashBalanceInr + target.amountInr }
                  : a
              )
            : prev.accounts;

        return {
          ...prev,
          withdrawals: nextWithdrawals,
          accounts: nextAccounts,
        };
      });

      if (decision === 'successful') {
        soundFx.victory();
        pushToast('भुगतान स्वीकृत व सफल चिह्नित किया गया (₹0 शुल्क)।', 'success');
      } else {
        pushToast('निकासी असफल चिह्नित — पूरी राशि छात्र के बैलेंस में वापस की गई।', 'info');
      }
    },
    [pushToast]
  );

  const adminGrantVerifiedCash = useCallback(
    (studentId: string, amountInr: number, sponsorName: string) => {
      const amount = Math.floor(Number(amountInr) || 0);
      if (amount <= 0) return;
      setState((prev) => ({
        ...prev,
        accounts: prev.accounts.map((a) =>
          a.id === studentId
            ? { ...a, verifiedCashBalanceInr: a.verifiedCashBalanceInr + amount }
            : a
        ),
      }));
      soundFx.coin();
      pushToast(`₹${amount.toLocaleString('en-IN')} (${sponsorName}) सत्यापित नकद बैलेंस में जोड़े गए।`, 'success');
    },
    [pushToast]
  );

  const leaderboard = useMemo<LeaderboardEntry[]>(() => {
    const entries: LeaderboardEntry[] = [...BASE_LEADERBOARD];
    if (currentUser && currentUser.role === 'student' && !currentUser.guardian.hideFromPublicLeaderboard) {
      entries.push({
        id: currentUser.id,
        alias: currentUser.publicAlias,
        city: currentUser.city,
        grade: currentUser.grade,
        dailyPoints: currentUser.dailyPoints,
        weeklyPoints: currentUser.weeklyPoints,
        monthlyPoints: currentUser.monthlyPoints,
        totalPoints: currentUser.totalPoints,
        streakDays: currentUser.streakDays,
        verifiedLearner: currentUser.flaggedCount === 0,
        isCurrentUser: true,
      });
    }
    return entries;
  }, [currentUser]);

  const value = useMemo<AppContextValue>(
    () => ({
      language: state.language,
      setLanguage,
      currentUser,
      accounts: state.accounts,
      games: state.games,
      quizQuestions: state.quizQuestions,
      missions,
      transactions: state.transactions,
      scholarships: state.scholarships,
      applications: state.applications,
      sponsors: state.sponsors,
      fraudAlerts: state.fraudAlerts,
      withdrawals: state.withdrawals,
      leaderboard,
      toasts,
      dismissToast,
      pushToast,
      login,
      register,
      recoverPassword,
      adminUnlocked,
      verifyAdminPassword,
      lockAdminPanel,
      changeAdminPassword,
      logout,
      updateProfile,
      claimDailyCheckIn,
      recordGameResult,
      claimMission,
      redeemReward,
      applyScholarship,
      toggleGameEnabled,
      addGameConfig,
      addQuizQuestion,
      deleteQuizQuestion,
      adjustStudentPoints,
      toggleStudentStatus,
      addScholarship,
      reviewApplication,
      resolveFraudAlert,
      addSponsor,
      toggleSponsorVerified,
      requestWithdrawal,
      approveGuardianWithdrawal,
      adminProcessWithdrawal,
      adminGrantVerifiedCash,
    }),
    [
      state.language,
      setLanguage,
      currentUser,
      state.accounts,
      state.games,
      state.quizQuestions,
      missions,
      state.transactions,
      state.scholarships,
      state.applications,
      state.sponsors,
      state.fraudAlerts,
      state.withdrawals,
      leaderboard,
      toasts,
      dismissToast,
      pushToast,
      login,
      register,
      recoverPassword,
      adminUnlocked,
      verifyAdminPassword,
      lockAdminPanel,
      changeAdminPassword,
      logout,
      updateProfile,
      claimDailyCheckIn,
      recordGameResult,
      claimMission,
      redeemReward,
      applyScholarship,
      toggleGameEnabled,
      addGameConfig,
      addQuizQuestion,
      deleteQuizQuestion,
      adjustStudentPoints,
      toggleStudentStatus,
      addScholarship,
      reviewApplication,
      resolveFraudAlert,
      addSponsor,
      toggleSponsorVerified,
      requestWithdrawal,
      approveGuardianWithdrawal,
      adminProcessWithdrawal,
      adminGrantVerifiedCash,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
