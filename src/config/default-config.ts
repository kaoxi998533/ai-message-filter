import crypto from 'node:crypto';
import type { AppConfig } from './schema.js';

export function buildDefaultConfig(): AppConfig {
  return {
    version: '0.1.0',
    server: {
      port: 3000,
      host: '127.0.0.1',
      auth_token: crypto.randomBytes(24).toString('hex')
    },
    database: {
      type: 'sqlite',
      path: './data/inboxguard.db'
    },
    ai: {
      provider: 'local',
      model: 'gpt-4o-mini',
      fallback_to_local: true
    },
    filters: {
      quiet_hours: {
        enabled: true,
        start: '23:00',
        end: '07:00',
        timezone: 'America/New_York',
        allow_critical: true
      },
      importance_thresholds: {
        critical: 0.8,
        high: 0.6,
        medium: 0.4,
        low: 0.0
      },
      rate_limiting: {
        max_notifications_per_hour: 10,
        max_notifications_per_day: 100,
        duplicate_window_minutes: 5
      }
    },
    notifications: {
      push: {
        enabled: true,
        provider: 'ntfy'
      }
    },
    platforms: {
      telegram: { enabled: false },
      discord: { enabled: false },
      slack: { enabled: false },
      whatsapp: { enabled: false }
    }
  };
}
