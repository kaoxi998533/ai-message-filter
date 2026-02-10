import type Database from 'better-sqlite3';

export interface KeywordRow {
  id: number;
  keyword: string;
  category: string;
  score_modifier: number;
  is_regex: number;
  is_case_sensitive: number;
  is_enabled: number;
}

export class KeywordRepository {
  constructor(private readonly db: Database.Database) {}

  list(): KeywordRow[] {
    return this.db.prepare('SELECT * FROM keywords ORDER BY id DESC').all() as KeywordRow[];
  }

  create(input: { keyword: string; category: string; score_modifier: number }): KeywordRow {
    const result = this.db
      .prepare('INSERT INTO keywords (keyword, category, score_modifier) VALUES (?, ?, ?)')
      .run(input.keyword, input.category, input.score_modifier);
    return this.db
      .prepare('SELECT * FROM keywords WHERE id = ?')
      .get(Number(result.lastInsertRowid)) as KeywordRow;
  }

  delete(id: number): boolean {
    const result = this.db.prepare('DELETE FROM keywords WHERE id = ?').run(id);
    return result.changes > 0;
  }

  activeForScan(): KeywordRow[] {
    return this.db.prepare('SELECT * FROM keywords WHERE is_enabled = 1').all() as KeywordRow[];
  }
}
