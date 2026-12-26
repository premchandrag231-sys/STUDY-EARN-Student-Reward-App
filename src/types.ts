export type AppTab =
  | 'home'
  | 'games'
  | 'wallet'
  | 'fund'
  | 'leaderboard'
  | 'admin'
  | 'profile';

export type Language = 'hi' | 'en';

export type Difficulty = 'easy' | 'medium' | 'hard';

export type GameId =
  | 'brain'
  | 'gk'
  | 'math'
  | 'english'
  | 'hindi'
  | 'memory'
  | 'word_puzzle'
  | 'typing';

export type UserRole = 'student' | 'admin';

export interface GuardianControls {
  isMinor: boolean;
  guardianConsentGiven: boolean;
  guardianEmail?: string;
  dailyLimitMinutes: number;
  hideFromPublicLeaderboard: boolean;
}

export interface StudentAccount {
  id: string;
  name: string;
  publicAlias: string;
  email: string;
  passwordHash: string;
  salt: string;
  role: UserRole;
  grade: string;
  city: string;
  status: 'active' | 'suspended';
  totalPoints: number;
  availablePoints: number;
  verifiedCashBalanceInr: number;
  dailyPoints: number;
  weeklyPoints: number;
  monthlyPoints: number;
  streakDays: number;
  lastCheckInDate: string | null;
  lastPointResetDate: string;
  gamesPlayed: number;
  bestTypingWpm: number;
  englishWordsLearned: number;
  quizQuestionsAnswered: number;
  mathQuestionsSolved: number;
  hindiRoundsCompleted: number;
  unlockedBadges: string[];
  guardian: GuardianControls;
  createdAt: string;
  soundEnabled: boolean;
  flaggedCount: number;
}

export interface GameConfig {
  id: GameId;
  titleHi: string;
  titleEn: string;
  subtitleHi: string;
  subtitleEn: string;
  instructionsHi: string;
  instructionsEn: string;
  category: 'quiz' | 'study' | 'skill' | 'puzzle';
  baseReward: number;
  timeLimitSec: number;
  minExpectedDurationSec: number;
  enabled: boolean;
  accentFrom: string;
  accentTo: string;
}

export interface QuizQuestion {
  id: string;
  category: 'gk' | 'hindi' | 'brain' | 'science';
  difficulty: Difficulty;
  questionHi: string;
  questionEn: string;
  optionsHi: string[];
  optionsEn: string[];
  correctIndex: number;
  explanationHi: string;
  explanationEn: string;
}

export interface DailyMission {
  id: string;
  titleHi: string;
  titleEn: string;
  descriptionHi: string;
  descriptionEn: string;
  target: number;
  progress: number;
  rewardPoints: number;
  claimed: boolean;
  metric: 'quiz' | 'english' | 'typing' | 'math' | 'hindi' | 'games';
}

export interface AchievementBadge {
  id: string;
  titleHi: string;
  titleEn: string;
  descriptionHi: string;
  descriptionEn: string;
  requirementHi: string;
  color: string;
}

export interface RewardTransaction {
  id: string;
  studentId: string;
  studentAlias: string;
  type: 'earn' | 'redeem' | 'daily_checkin' | 'mission' | 'admin_adjust';
  source: string;
  points: number;
  timestamp: string;
  verified: boolean;
  note?: string;
}

export interface EligibleReward {
  id: string;
  titleHi: string;
  titleEn: string;
  descriptionHi: string;
  descriptionEn: string;
  pointsCost: number;
  category: 'voucher' | 'course' | 'kit' | 'certificate';
  sponsorName: string;
  stock: number;
}

export interface Sponsor {
  id: string;
  name: string;
  focusHi: string;
  focusEn: string;
  committedFundInr: number;
  verified: boolean;
  websiteLabel: string;
}

export interface Scholarship {
  id: string;
  titleHi: string;
  titleEn: string;
  sponsorId: string;
  sponsorName: string;
  amountInr: number;
  minPointsRequired: number;
  eligibilityHi: string;
  eligibilityEn: string;
  deadline: string;
  seats: number;
  verified: boolean;
  active: boolean;
}

export type ApplicationStatus = 'under_review' | 'approved' | 'needs_info' | 'rejected';

export interface ScholarshipApplication {
  id: string;
  scholarshipId: string;
  scholarshipTitle: string;
  studentId: string;
  studentAlias: string;
  studentGrade: string;
  studentPointsAtApply: number;
  academicGoal: string;
  schoolName: string;
  guardianConfirmed: boolean;
  status: ApplicationStatus;
  submittedAt: string;
  adminNote?: string;
}

export interface FraudAlert {
  id: string;
  studentId: string;
  studentAlias: string;
  reason: string;
  severity: 'low' | 'medium' | 'high';
  details: string;
  timestamp: string;
  resolved: boolean;
}

export interface LeaderboardEntry {
  id: string;
  alias: string;
  city: string;
  grade: string;
  dailyPoints: number;
  weeklyPoints: number;
  monthlyPoints: number;
  totalPoints: number;
  streakDays: number;
  verifiedLearner: boolean;
  isCurrentUser?: boolean;
}

export interface GameResultPayload {
  gameId: GameId;
  difficulty: Difficulty;
  score: number;
  maxScore: number;
  accuracy: number;
  durationSec: number;
  wpm?: number;
  itemsLearned?: number;
  questionsAnswered?: number;
}

export interface RewardValidationOutcome {
  allowed: boolean;
  awardedPoints: number;
  reason: string;
  flaggedAlert?: FraudAlert;
}

export type WithdrawalMethod = 'upi' | 'bank';

export type WithdrawalStatus = 'awaiting_guardian' | 'pending' | 'successful' | 'failed';

export interface WithdrawalRequest {
  id: string;
  studentId: string;
  studentAlias: string;
  isMinor: boolean;
  amountInr: number;
  feeInr: number;
  method: WithdrawalMethod;
  accountHolderName: string;
  maskedDestination: string;
  destinationHash: string;
  bankName?: string;
  ifscCode?: string;
  fundingSource: string;
  status: WithdrawalStatus;
  guardianApproved: boolean;
  guardianEmailMasked?: string;
  securityVerified: boolean;
  utrReference?: string;
  failureReason?: string;
  requestedAt: string;
  processedAt?: string;
}

