import Database from 'better-sqlite3';
import { beforeEach, describe, expect, test } from 'vitest';
import { KeywordRepository } from '../src/db/repositories/keywords-repo.js';
import { ImportanceAnalyzer } from '../src/core/importance-analyzer.js';
import type { NormalizedMessage } from '../src/types/index.js';

let db: Database.Database;
let keywords: KeywordRepository;
let analyzer: ImportanceAnalyzer;

beforeEach(() => {
  db = new Database(':memory:');
  db.exec(`
    CREATE TABLE keywords (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      keyword TEXT NOT NULL UNIQUE,
      category TEXT NOT NULL,
      score_modifier REAL NOT NULL,
      is_regex INTEGER DEFAULT 0,
      is_case_sensitive INTEGER DEFAULT 0,
      is_enabled INTEGER DEFAULT 1,
      created_at INTEGER DEFAULT (strftime('%s', 'now'))
    );
  `);

  keywords = new KeywordRepository(db);
  analyzer = new ImportanceAnalyzer(keywords);
});

function buildMessage(text: string): NormalizedMessage {
  return {
    platform: 'telegram',
    platformMessageId: String(Date.now()),
    senderId: 'sender-1',
    chatId: 'chat-1',
    chatType: 'dm',
    text,
    messageType: 'text',
    timestamp: Math.floor(Date.now() / 1000)
  };
}

describe('ImportanceAnalyzer', () => {
  test('scores urgent messages above medium', async () => {
    keywords.create({ keyword: 'urgent', category: 'urgent', score_modifier: 0.2 });
    keywords.create({ keyword: 'asap', category: 'urgent', score_modifier: 0.2 });

    const result = await analyzer.analyze(buildMessage('URGENT: need help ASAP!'), {
      senderPriority: { level: 'normal', customBoost: 0 },
      recentMessages: [],
      userPreferences: {
        quietHoursEnabled: false,
        quietHoursStart: '23:00',
        quietHoursEnd: '07:00',
        allowCriticalDuringQuietHours: true
      },
      currentTime: new Date()
    });

    expect(result.score).toBeGreaterThan(0.7);
  });

  test('boosts critical sender', async () => {
    const result = await analyzer.analyze(buildMessage('hello'), {
      senderPriority: { level: 'critical', customBoost: 0 },
      recentMessages: [],
      userPreferences: {
        quietHoursEnabled: false,
        quietHoursStart: '23:00',
        quietHoursEnd: '07:00',
        allowCriticalDuringQuietHours: true
      },
      currentTime: new Date()
    });

    expect(result.score).toBeGreaterThan(0.6);
  });
});
