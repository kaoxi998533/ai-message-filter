import type Database from 'better-sqlite3';
import type { NormalizedMessage } from '../../types/index.js';
import type { ImportanceResult } from '../../types/index.js';

export interface StoredMessage {
  id: number;
  platform: string;
  platform_message_id: string;
  sender_id: string;
  sender_name: string | null;
  chat_id: string;
  chat_name: string | null;
  chat_type: string;
  message_text: string;
  message_type: string;
  timestamp: number;
  importance_score: number | null;
  is_read: number;
}

export class MessageRepository {
  constructor(private readonly db: Database.Database) {}

  findByPlatformId(platform: string, platformMessageId: string): StoredMessage | undefined {
    return this.db
      .prepare('SELECT * FROM messages WHERE platform = ? AND platform_message_id = ?')
      .get(platform, platformMessageId) as StoredMessage | undefined;
  }

  create(message: NormalizedMessage, analysis: ImportanceResult): StoredMessage {
    const stmt = this.db.prepare(`
      INSERT INTO messages (
        platform, platform_message_id, sender_id, sender_name, chat_id, chat_name,
        chat_type, message_text, message_type, media_url, timestamp, received_at,
        importance_score, importance_reason
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const result = stmt.run(
      message.platform,
      message.platformMessageId,
      message.senderId,
      message.senderName ?? null,
      message.chatId,
      message.chatName ?? null,
      message.chatType,
      message.text,
      message.messageType,
      message.mediaUrl ?? null,
      message.timestamp,
      Math.floor(Date.now() / 1000),
      analysis.score,
      JSON.stringify(analysis.reasons)
    );

    return this.getById(Number(result.lastInsertRowid));
  }

  getById(id: number): StoredMessage {
    const row = this.db.prepare('SELECT * FROM messages WHERE id = ?').get(id) as StoredMessage | undefined;
    if (!row) throw new Error(`Message ${id} not found`);
    return row;
  }

  list(params: {
    platform?: string;
    importanceMin?: number;
    importanceMax?: number;
    unreadOnly?: boolean;
    limit: number;
    offset: number;
  }): { messages: StoredMessage[]; total: number } {
    const conditions: string[] = [];
    const values: Array<string | number> = [];

    if (params.platform) {
      conditions.push('platform = ?');
      values.push(params.platform);
    }
    if (params.importanceMin !== undefined) {
      conditions.push('importance_score >= ?');
      values.push(params.importanceMin);
    }
    if (params.importanceMax !== undefined) {
      conditions.push('importance_score <= ?');
      values.push(params.importanceMax);
    }
    if (params.unreadOnly) {
      conditions.push('is_read = 0');
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const total = this.db
      .prepare(`SELECT COUNT(*) as count FROM messages ${whereClause}`)
      .get(...values) as { count: number };

    const messages = this.db
      .prepare(
        `SELECT * FROM messages ${whereClause} ORDER BY timestamp DESC LIMIT ? OFFSET ?`
      )
      .all(...values, params.limit, params.offset) as StoredMessage[];

    return { messages, total: total.count };
  }

  patch(id: number, patch: { is_read?: boolean; user_override_score?: number }): StoredMessage {
    const existing = this.getById(id);
    const isRead = patch.is_read ?? Boolean(existing.is_read);
    const userOverride = patch.user_override_score ?? null;
    this.db
      .prepare('UPDATE messages SET is_read = ?, user_override_score = ? WHERE id = ?')
      .run(isRead ? 1 : 0, userOverride, id);
    return this.getById(id);
  }

  delete(id: number): boolean {
    const result = this.db.prepare('DELETE FROM messages WHERE id = ?').run(id);
    return result.changes > 0;
  }
}
