import type Database from 'better-sqlite3';
import type { SenderPriority } from '../../types/index.js';

export interface SenderRow {
  platform: string;
  sender_id: string;
  sender_name: string | null;
  priority_level: SenderPriority['level'];
  custom_score_boost: number;
  total_messages: number;
  important_messages: number;
}

export class SenderRepository {
  constructor(private readonly db: Database.Database) {}

  getPriority(platform: string, senderId: string): SenderPriority {
    const row = this.db
      .prepare('SELECT priority_level, custom_score_boost FROM senders WHERE platform = ? AND sender_id = ?')
      .get(platform, senderId) as { priority_level: SenderPriority['level']; custom_score_boost: number } | undefined;

    if (!row) {
      return { level: 'normal', customBoost: 0 };
    }

    return { level: row.priority_level, customBoost: row.custom_score_boost };
  }

  upsertStats(platform: string, senderId: string, senderName: string | undefined, isImportant: boolean): void {
    this.db
      .prepare(
        `INSERT INTO senders (platform, sender_id, sender_name, total_messages, important_messages, last_message_at)
         VALUES (?, ?, ?, 1, ?, ?)
         ON CONFLICT(platform, sender_id) DO UPDATE SET
           sender_name = excluded.sender_name,
           total_messages = total_messages + 1,
           important_messages = important_messages + excluded.important_messages,
           last_message_at = excluded.last_message_at,
           updated_at = strftime('%s', 'now')`
      )
      .run(platform, senderId, senderName ?? null, isImportant ? 1 : 0, Math.floor(Date.now() / 1000));
  }

  list(platform?: string, priority?: string): SenderRow[] {
    const clauses: string[] = [];
    const values: string[] = [];

    if (platform) {
      clauses.push('platform = ?');
      values.push(platform);
    }
    if (priority) {
      clauses.push('priority_level = ?');
      values.push(priority);
    }

    const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
    return this.db
      .prepare(`SELECT * FROM senders ${where} ORDER BY updated_at DESC`)
      .all(...values) as SenderRow[];
  }

  patch(platform: string, senderId: string, patch: { priority_level?: string; custom_score_boost?: number; notes?: string }): SenderRow {
    this.db
      .prepare(
        `INSERT INTO senders (platform, sender_id, priority_level, custom_score_boost, notes)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(platform, sender_id) DO UPDATE SET
           priority_level = COALESCE(?, priority_level),
           custom_score_boost = COALESCE(?, custom_score_boost),
           notes = COALESCE(?, notes),
           updated_at = strftime('%s', 'now')`
      )
      .run(
        platform,
        senderId,
        patch.priority_level ?? 'normal',
        patch.custom_score_boost ?? 0,
        patch.notes ?? null,
        patch.priority_level ?? null,
        patch.custom_score_boost ?? null,
        patch.notes ?? null
      );

    return this.db
      .prepare('SELECT * FROM senders WHERE platform = ? AND sender_id = ?')
      .get(platform, senderId) as SenderRow;
  }
}
