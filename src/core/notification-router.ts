import type Database from 'better-sqlite3';
import type { ImportanceResult } from '../types/index.js';
import type { StoredMessage } from '../db/repositories/messages-repo.js';
import { logger } from '../utils/logger.js';

export class NotificationRouter {
  constructor(private readonly db: Database.Database) {}

  async route(message: StoredMessage, analysis: ImportanceResult): Promise<void> {
    let notificationType: string;

    if (analysis.score >= 0.8) {
      notificationType = 'push';
      logger.info({ messageId: message.id, score: analysis.score }, 'Critical notification queued');
      this.insertLog(message.id, 'push', 'sent');
    } else if (analysis.score >= 0.5) {
      notificationType = 'dashboard';
      logger.info({ messageId: message.id, score: analysis.score }, 'Medium notification logged');
      this.insertLog(message.id, 'dashboard', 'sent');
    } else {
      notificationType = 'silent';
      this.insertLog(message.id, 'dashboard', 'skipped');
    }

    logger.debug({ messageId: message.id, notificationType }, 'Notification decision complete');
  }

  private insertLog(messageId: number, notificationType: string, status: string): void {
    this.db
      .prepare('INSERT INTO notifications (message_id, notification_type, sent_at, status) VALUES (?, ?, ?, ?)')
      .run(messageId, notificationType, Math.floor(Date.now() / 1000), status);
  }
}
