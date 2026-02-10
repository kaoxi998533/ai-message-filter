import type Database from 'better-sqlite3';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import pinoHttpImport from 'pino-http';
import type { AppConfig } from '../config/schema.js';
import { logger } from '../utils/logger.js';
import { MessageRepository } from '../db/repositories/messages-repo.js';
import { SenderRepository } from '../db/repositories/senders-repo.js';
import { KeywordRepository } from '../db/repositories/keywords-repo.js';
import { PlatformManager } from '../platforms/manager.js';
import type { Platform } from '../types/index.js';

interface ServerDeps {
  db: Database.Database;
  config: AppConfig;
  platformManager: PlatformManager;
  startedAt: number;
}

function isPlatform(value: string): value is Platform {
  return value === 'telegram' || value === 'discord' || value === 'slack' || value === 'whatsapp';
}

export function createServer(deps: ServerDeps) {
  const app = express();
  const messages = new MessageRepository(deps.db);
  const senders = new SenderRepository(deps.db);
  const keywords = new KeywordRepository(deps.db);
  const pinoHttp = pinoHttpImport as unknown as (options: { logger: typeof logger }) => express.RequestHandler;

  app.use(pinoHttp({ logger }));
  app.use(helmet());
  app.use(cors({ origin: [/^http:\/\/localhost(?::\d+)?$/, /^http:\/\/127\.0\.0\.1(?::\d+)?$/] }));
  app.use(express.json());
  app.use(
    rateLimit({
      windowMs: 60 * 1000,
      max: 100
    })
  );

  app.use('/api/v1', (req, res, next) => {
    const auth = req.header('authorization')?.replace(/^Bearer\s+/i, '');
    if (auth !== deps.config.server.auth_token) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    next();
  });

  app.get('/api/v1/messages', (req, res) => {
    const limit = Number(req.query.limit ?? 50);
    const offset = Number(req.query.offset ?? 0);
    const list = messages.list({
      platform: req.query.platform as string | undefined,
      importanceMin: req.query.importance_min ? Number(req.query.importance_min) : undefined,
      importanceMax: req.query.importance_max ? Number(req.query.importance_max) : undefined,
      unreadOnly: req.query.unread_only === 'true',
      limit,
      offset
    });
    res.json({ messages: list.messages, total: list.total, hasMore: offset + limit < list.total });
  });

  app.get('/api/v1/messages/:id', (req, res) => {
    const id = Number(req.params.id);
    try {
      const message = messages.getById(id);
      res.json({ message });
    } catch {
      res.status(404).json({ error: 'Not found' });
    }
  });

  app.patch('/api/v1/messages/:id', (req, res) => {
    const id = Number(req.params.id);
    try {
      const message = messages.patch(id, req.body as { is_read?: boolean; user_override_score?: number });
      res.json({ message });
    } catch {
      res.status(404).json({ error: 'Not found' });
    }
  });

  app.delete('/api/v1/messages/:id', (req, res) => {
    const ok = messages.delete(Number(req.params.id));
    res.json({ success: ok });
  });

  app.get('/api/v1/senders', (req, res) => {
    const data = senders.list(req.query.platform as string | undefined, req.query.priority as string | undefined);
    res.json({ senders: data });
  });

  app.get('/api/v1/senders/:platform/:senderId', (req, res) => {
    const sender = senders.list(req.params.platform).find((row) => row.sender_id === req.params.senderId);
    if (!sender) {
      res.status(404).json({ error: 'Sender not found' });
      return;
    }

    const recentMessages = messages
      .list({ platform: req.params.platform, limit: 10, offset: 0 })
      .messages.filter((message) => message.sender_id === req.params.senderId);

    res.json({ sender, recentMessages });
  });

  app.patch('/api/v1/senders/:platform/:senderId', (req, res) => {
    const sender = senders.patch(req.params.platform, req.params.senderId, req.body as { priority_level?: string; custom_score_boost?: number; notes?: string });
    res.json({ sender });
  });

  app.get('/api/v1/keywords', (_req, res) => {
    res.json({ keywords: keywords.list() });
  });

  app.post('/api/v1/keywords', (req, res) => {
    const keyword = keywords.create(req.body as { keyword: string; category: string; score_modifier: number });
    res.status(201).json({ keyword });
  });

  app.delete('/api/v1/keywords/:id', (req, res) => {
    const success = keywords.delete(Number(req.params.id));
    res.json({ success });
  });

  app.get('/api/v1/config', (_req, res) => {
    res.json({ config: deps.config });
  });

  app.patch('/api/v1/config', (req, res) => {
    Object.assign(deps.config, req.body as Partial<AppConfig>);
    res.json({ config: deps.config });
  });

  app.get('/api/v1/platforms', (_req, res) => {
    const statuses = deps.platformManager.status();
    res.json({
      platforms: Object.entries(statuses).map(([platform, status]) => ({ platform, status }))
    });
  });

  app.post('/api/v1/platforms/:platform/connect', async (req, res) => {
    const platformParam = req.params.platform;
    if (!isPlatform(platformParam)) {
      res.status(400).json({ status: 'error', message: 'Invalid platform' });
      return;
    }

    try {
      const body = req.body as { credentials?: Record<string, unknown> };
      await deps.platformManager.connect(platformParam, {
        platform: platformParam,
        credentials: body.credentials ?? {}
      });
      res.json({ status: 'connected', message: `${platformParam} connected` });
    } catch (error) {
      res.status(400).json({
        status: 'error',
        message: error instanceof Error ? error.message : 'Connect failed'
      });
    }
  });

  app.post('/api/v1/platforms/:platform/disconnect', async (req, res) => {
    await deps.platformManager.disconnect(req.params.platform as Platform);
    res.json({ success: true });
  });

  app.get('/api/v1/stats', (_req, res) => {
    const total = deps.db.prepare('SELECT COUNT(*) AS count FROM messages').get() as { count: number };
    const important = deps.db.prepare('SELECT COUNT(*) AS count FROM messages WHERE importance_score >= 0.8').get() as { count: number };
    const avg = deps.db.prepare('SELECT AVG(importance_score) AS avg FROM messages').get() as { avg: number | null };
    const byPlatform = deps.db.prepare('SELECT platform, COUNT(*) AS count FROM messages GROUP BY platform').all() as Array<{ platform: string; count: number }>;

    res.json({
      total_messages: total.count,
      important_messages: important.count,
      by_platform: Object.fromEntries(byPlatform.map((row) => [row.platform, row.count])),
      avg_importance: avg.avg ?? 0
    });
  });

  app.get('/api/v1/health', (_req, res) => {
    res.json({
      status: 'ok',
      platforms: deps.platformManager.status(),
      uptime: Math.floor((Date.now() - deps.startedAt) / 1000),
      version: deps.config.version
    });
  });

  return app;
}
