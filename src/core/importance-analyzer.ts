import type { AnalysisContext, ImportanceReason, ImportanceResult, NormalizedMessage } from '../types/index.js';
import type { KeywordRepository } from '../db/repositories/keywords-repo.js';

function clampScore(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function isQuestion(text: string): boolean {
  return /\?$/.test(text.trim()) || /\b(when|where|how|what|why|can you|could you|would you)\b/i.test(text);
}

function detectUrgency(text: string): number {
  const patterns = [/\b(urgent|asap|emergency|critical|immediately|sos|deadline|overdue)\b/i, /\b(today|tonight|now)\b/i];
  let boost = 0;
  for (const pattern of patterns) {
    if (pattern.test(text)) boost += 0.08;
  }
  return Math.min(0.15, boost);
}

function basicSentimentBoost(text: string): number {
  if (/\b(angry|panic|worried|issue|broken|failed|blocked)\b/i.test(text)) return 0.08;
  if (/\b(thanks|great|awesome|nice|cool)\b/i.test(text)) return -0.04;
  return 0;
}

function escapeRegExp(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function parseMinutes(hhmm: string): number {
  const [hourPart, minutePart] = hhmm.split(':');
  const hour = Number(hourPart ?? 0);
  const minute = Number(minutePart ?? 0);
  return (hour * 60) + minute;
}

function isWithinQuietHours(ctx: AnalysisContext): boolean {
  if (!ctx.userPreferences.quietHoursEnabled) return false;
  const start = parseMinutes(ctx.userPreferences.quietHoursStart);
  const end = parseMinutes(ctx.userPreferences.quietHoursEnd);
  const now = ctx.currentTime.getHours() * 60 + ctx.currentTime.getMinutes();

  if (start === end) return true;
  if (start < end) return now >= start && now < end;
  return now >= start || now < end;
}

async function aiContribution(_message: NormalizedMessage, _context: AnalysisContext): Promise<number> {
  return 0;
}

export class ImportanceAnalyzer {
  constructor(private readonly keywordsRepo: KeywordRepository) {}

  async analyze(message: NormalizedMessage, context: AnalysisContext): Promise<ImportanceResult> {
    let score = 0.5;
    const reasons: ImportanceReason[] = [];

    const senderBoostMap: Record<string, number> = {
      critical: 0.3,
      high: 0.15,
      normal: 0,
      low: -0.15,
      muted: -0.5
    };
    const senderBoost = (senderBoostMap[context.senderPriority.level] ?? 0) + context.senderPriority.customBoost;
    score += senderBoost;
    reasons.push({ factor: 'sender_priority', contribution: senderBoost, explanation: `Sender priority is ${context.senderPriority.level}` });

    let keywordBoost = 0;
    for (const keyword of this.keywordsRepo.activeForScan()) {
      const flags = keyword.is_case_sensitive ? 'g' : 'gi';
      const matched = keyword.is_regex
        ? new RegExp(keyword.keyword, flags).test(message.text)
        : new RegExp(`\\b${escapeRegExp(keyword.keyword)}\\b`, flags).test(message.text);
      if (matched) {
        keywordBoost += keyword.score_modifier;
      }
    }
    keywordBoost = Math.max(-0.2, Math.min(0.2, keywordBoost));
    score += keywordBoost;
    reasons.push({ factor: 'keywords', contribution: keywordBoost, explanation: 'Matched configured keywords' });

    const urgencyBoost = detectUrgency(message.text);
    score += urgencyBoost;
    reasons.push({ factor: 'urgency', contribution: urgencyBoost, explanation: 'Urgency phrase detection' });

    if (isQuestion(message.text)) {
      score += 0.1;
      reasons.push({ factor: 'question', contribution: 0.1, explanation: 'Message appears to request a response' });
    }

    const sentimentBoost = basicSentimentBoost(message.text);
    score += sentimentBoost;
    reasons.push({ factor: 'sentiment', contribution: sentimentBoost, explanation: 'Rule-based sentiment heuristic' });

    const aiBoost = await aiContribution(message, context);
    score += aiBoost;
    reasons.push({ factor: 'ai_analysis', contribution: aiBoost, explanation: 'AI contribution currently disabled (stub)' });

    if (isWithinQuietHours(context)) {
      const penalty = context.userPreferences.allowCriticalDuringQuietHours && score >= 0.8 ? 0 : -0.1;
      score += penalty;
    }

    const finalScore = clampScore(score);

    return {
      score: finalScore,
      confidence: 0.75,
      reasons,
      suggestedAction: finalScore >= 0.8 ? 'notify_critical' : finalScore >= 0.5 ? 'notify_standard' : 'log_only'
    };
  }
}
