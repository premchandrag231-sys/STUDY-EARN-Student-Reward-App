import type {
  FraudAlert,
  GameConfig,
  GameResultPayload,
  RewardValidationOutcome,
  StudentAccount,
} from '../types';
import { createId } from './crypto';

export const DAILY_POINT_CAP = 500;
export const GAME_COOLDOWN_MS = 4000;

const lastClaimTimestamps = new Map<string, number>();

const DIFFICULTY_MULTIPLIER = {
  easy: 1.0,
  medium: 1.35,
  hard: 1.75,
};

/**
 * Validates game completions with anti-bot timing checks, cooldown rules,
 * daily cap limits, and generates admin fraud alerts on suspicious patterns.
 */
export function validateAndComputeReward(
  student: StudentAccount,
  game: GameConfig,
  result: GameResultPayload
): RewardValidationOutcome {
  if (student.status === 'suspended') {
    return {
      allowed: false,
      awardedPoints: 0,
      reason: 'आपका खाता समीक्षा के लिए अस्थायी रूप से रोका गया है।',
    };
  }

  const now = Date.now();
  const key = `${student.id}:${game.id}`;
  const lastAt = lastClaimTimestamps.get(key) ?? 0;

  // Anti-bot rapid replay cooldown check
  if (lastAt > 0 && now - lastAt < GAME_COOLDOWN_MS) {
    const alert: FraudAlert = {
      id: createId('alert'),
      studentId: student.id,
      studentAlias: student.publicAlias,
      reason: 'बहुत तेज़ दोहराया गया दावा (Cooldown Violation)',
      severity: 'medium',
      details: `${game.titleEn} पर ${Math.round((now - lastAt) / 1000)}s के भीतर दोबारा स्कोर सबमिट हुआ।`,
      timestamp: new Date().toISOString(),
      resolved: false,
    };
    return {
      allowed: false,
      awardedPoints: 0,
      reason: 'एंटी-बॉट नियम: कृपया अगला राउंड खेलने से पहले कुछ सेकंड प्रतीक्षा करें।',
      flaggedAlert: alert,
    };
  }

  // Minimum realistic duration check
  if (result.score > 0 && result.durationSec < game.minExpectedDurationSec) {
    const alert: FraudAlert = {
      id: createId('alert'),
      studentId: student.id,
      studentAlias: student.publicAlias,
      reason: 'असामान्य रूप से कम समय (Speed Anomaly)',
      severity: 'high',
      details: `${game.titleEn} में केवल ${result.durationSec}s में ${result.accuracy}% सटीकता (न्यूनतम अपेक्षित: ${game.minExpectedDurationSec}s)।`,
      timestamp: new Date().toISOString(),
      resolved: false,
    };
    return {
      allowed: false,
      awardedPoints: 0,
      reason: 'निष्पक्ष स्कोरिंग जाँच: यह राउंड बहुत कम समय में पूरा हुआ, इसलिए अंक रोके गए।',
      flaggedAlert: alert,
    };
  }

  // Daily point cap enforcement
  if (student.dailyPoints >= DAILY_POINT_CAP) {
    return {
      allowed: true,
      awardedPoints: 0,
      reason: `आपने आज की ${DAILY_POINT_CAP} अंकों की दैनिक सीमा पूरी कर ली है। कल फिर से अंक अर्जित करें!`,
    };
  }

  // Compute validated points based on accuracy, difficulty, and typing bonus
  const accuracyFactor = Math.max(0.2, Math.min(1, result.accuracy / 100));
  const scoreFactor = result.maxScore > 0 ? Math.max(0.15, Math.min(1, result.score / result.maxScore)) : 0.5;
  const mult = DIFFICULTY_MULTIPLIER[result.difficulty] ?? 1;

  let rawPoints = Math.round(game.baseReward * (0.45 * accuracyFactor + 0.55 * scoreFactor) * mult);

  if (game.id === 'typing' && result.wpm) {
    if (result.wpm > 170 && result.accuracy > 99) {
      const alert: FraudAlert = {
        id: createId('alert'),
        studentId: student.id,
        studentAlias: student.publicAlias,
        reason: 'असामान्य टाइपिंग गति (Typing Spike)',
        severity: 'high',
        details: `${result.wpm} WPM और ${result.accuracy}% सटीकता दर्ज हुई।`,
        timestamp: new Date().toISOString(),
        resolved: false,
      };
      return {
        allowed: false,
        awardedPoints: 0,
        reason: 'एंटी-बॉट जाँच: असामान्य टाइपिंग गति के कारण स्कोर सत्यापन के लिए भेजा गया।',
        flaggedAlert: alert,
      };
    }
    rawPoints += Math.min(25, Math.floor(result.wpm / 4));
  }

  const remainingDaily = Math.max(0, DAILY_POINT_CAP - student.dailyPoints);
  const awardedPoints = Math.min(rawPoints, remainingDaily, 120);

  lastClaimTimestamps.set(key, now);

  if (awardedPoints <= 0) {
    return {
      allowed: true,
      awardedPoints: 0,
      reason: 'अभ्यास पूरा हुआ! अधिक अंक अर्जित करने के लिए सटीकता बढ़ाएं।',
    };
  }

  return {
    allowed: true,
    awardedPoints,
    reason: `सत्यापित: +${awardedPoints} पुरस्कार अंक आपके वॉलेट में जोड़े गए।`,
  };
}

export function checkBadgeUnlocks(student: StudentAccount): string[] {
  const newBadges: string[] = [];
  const has = (id: string) => student.unlockedBadges.includes(id) || newBadges.includes(id);

  if (student.gamesPlayed >= 1 && !has('first_step')) newBadges.push('first_step');
  if (student.mathQuestionsSolved >= 10 && !has('math_wiz')) newBadges.push('math_wiz');
  if (student.bestTypingWpm >= 35 && !has('speed_typist')) newBadges.push('speed_typist');
  if (student.quizQuestionsAnswered >= 15 && !has('quiz_master')) newBadges.push('quiz_master');
  if (student.englishWordsLearned >= 10 && !has('vocab_builder')) newBadges.push('vocab_builder');
  if (student.hindiRoundsCompleted >= 3 && !has('hindi_scholar')) newBadges.push('hindi_scholar');
  if (student.streakDays >= 3 && !has('streak_starter')) newBadges.push('streak_starter');
  if (student.totalPoints >= 500 && !has('gold_collector')) newBadges.push('gold_collector');

  return newBadges;
}
