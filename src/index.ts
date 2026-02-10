import 'dotenv/config';
import { loadConfig } from './config/load-config.js';
import { createDb, runSchema } from './db/client.js';
import { createServer } from './api/server.js';
import { PlatformManager } from './platforms/manager.js';
import { MockListener } from './platforms/mock-listener.js';
import { TelegramListener } from './platforms/telegram/listener.js';
import { ImportanceAnalyzer } from './core/importance-analyzer.js';
import { MessageProcessor } from './core/message-processor.js';
import { NotificationRouter } from './core/notification-router.js';
import { MessageRepository } from './db/repositories/messages-repo.js';
import { SenderRepository } from './db/repositories/senders-repo.js';
import { KeywordRepository } from './db/repositories/keywords-repo.js';
import { logger } from './utils/logger.js';

const config = loadConfig();
const db = createDb(config.database.path);
runSchema(db);

const keywordRepo = new KeywordRepository(db);
const messageRepo = new MessageRepository(db);
const senderRepo = new SenderRepository(db);
const analyzer = new ImportanceAnalyzer(keywordRepo);
const notifier = new NotificationRouter(db);
const processor = new MessageProcessor(analyzer, notifier, messageRepo, senderRepo, {
  quietHoursEnabled: config.filters.quiet_hours.enabled,
  quietHoursStart: config.filters.quiet_hours.start,
  quietHoursEnd: config.filters.quiet_hours.end,
  allowCriticalDuringQuietHours: config.filters.quiet_hours.allow_critical
});

const platformManager = new PlatformManager();
const mock = new MockListener();
const useMock = process.env.INBOXGUARD_USE_MOCK === '1';

if (useMock) {
  platformManager.register(mock);
} else {
  const telegram = new TelegramListener();
  platformManager.register(telegram);
}

platformManager.onMessage(async (msg) => {
  await processor.process(msg);
});

const startedAt = Date.now();
const app = createServer({ db, config, platformManager, startedAt });

app.listen(config.server.port, config.server.host, () => {
  logger.info(
    {
      host: config.server.host,
      port: config.server.port,
      token: config.server.auth_token
    },
    'InboxGuard backend listening'
  );
});

if (
  !useMock
  && config.platforms.telegram.enabled
  && config.platforms.telegram.api_id
  && config.platforms.telegram.api_hash
  && config.platforms.telegram.session_string
) {
  void platformManager
    .connect('telegram', {
      platform: 'telegram',
      credentials: {
        apiId: config.platforms.telegram.api_id,
        apiHash: config.platforms.telegram.api_hash,
        sessionString: config.platforms.telegram.session_string
      }
    })
    .then(() => {
      logger.info('Telegram listener connected');
    })
    .catch((error) => {
      logger.error({ error }, 'Failed to connect Telegram listener');
    });
} else if (!useMock && config.platforms.telegram.enabled) {
  logger.warn('Telegram enabled but missing api_id/api_hash/session_string; listener not started');
}

if (process.env.INBOXGUARD_EMIT_SAMPLE === '1' && useMock) {
  void mock.emitTestMessage('urgent: need your help ASAP');
}
