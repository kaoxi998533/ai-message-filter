import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';

export function createDb(dbPath: string): Database.Database {
  const absPath = path.resolve(dbPath);
  fs.mkdirSync(path.dirname(absPath), { recursive: true });
  const db = new Database(absPath);
  db.pragma('journal_mode = WAL');
  return db;
}

export function runSchema(db: Database.Database): void {
  const schemaPath = path.resolve('src/db/schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf-8');
  db.exec(schemaSql);
}
