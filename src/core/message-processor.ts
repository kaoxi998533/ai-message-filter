import type { AnalysisContext, NormalizedMessage, UserPreferences } from '../types/index.js';
import { ImportanceAnalyzer } from './importance-analyzer.js';
import { MessageRepository } from '../db/repositories/messages-repo.js';
import { SenderRepository } from '../db/repositories/senders-repo.js';
import { NotificationRouter } from './notification-router.js';

export class MessageProcessor {
  constructor(
    private readonly analyzer: ImportanceAnalyzer,
    private readonly notifier: NotificationRouter,
    private readonly messages: MessageRepository,
    private readonly senders: SenderRepository,
    private readonly preferences: UserPreferences
  ) {}

  async process(message: NormalizedMessage): Promise<void> {
    const existing = this.messages.findByPlatformId(message.platform, message.platformMessageId);
    if (existing) return;

    const context: AnalysisContext = {
      senderPriority: this.senders.getPriority(message.platform, message.senderId),
      recentMessages: [],
      userPreferences: this.preferences,
      currentTime: new Date()
    };

    const analysis = await this.analyzer.analyze(message, context);
    const saved = this.messages.create(message, analysis);

    await this.notifier.route(saved, analysis);
    this.senders.upsertStats(message.platform, message.senderId, message.senderName, analysis.score >= 0.8);
  }
}
