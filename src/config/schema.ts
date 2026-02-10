import { z } from 'zod';

const quietHoursSchema = z.object({
  enabled: z.boolean().default(true),
  start: z.string().default('23:00'),
  end: z.string().default('07:00'),
  timezone: z.string().default('America/New_York'),
  allow_critical: z.boolean().default(true)
});

const configSchema = z.object({
  version: z.string().default('0.1.0'),
  server: z.object({
    port: z.number().int().min(1).max(65535).default(3000),
    host: z.string().default('127.0.0.1'),
    auth_token: z.string().min(24)
  }),
  database: z.object({
    type: z.literal('sqlite').default('sqlite'),
    path: z.string().default('./data/inboxguard.db')
  }),
  ai: z.object({
    provider: z.enum(['openai', 'local']).default('local'),
    openai_api_key: z.string().optional(),
    model: z.string().default('gpt-4o-mini'),
    fallback_to_local: z.boolean().default(true)
  }),
  filters: z.object({
    quiet_hours: quietHoursSchema,
    importance_thresholds: z.object({
      critical: z.number().min(0).max(1).default(0.8),
      high: z.number().min(0).max(1).default(0.6),
      medium: z.number().min(0).max(1).default(0.4),
      low: z.number().min(0).max(1).default(0)
    }),
    rate_limiting: z.object({
      max_notifications_per_hour: z.number().int().positive().default(10),
      max_notifications_per_day: z.number().int().positive().default(100),
      duplicate_window_minutes: z.number().int().positive().default(5)
    })
  }),
  notifications: z.object({
    push: z.object({
      enabled: z.boolean().default(true),
      provider: z.enum(['ntfy', 'pushover']).default('ntfy'),
      ntfy_url: z.string().url().optional()
    })
  }),
  platforms: z
    .object({
      telegram: z
        .object({
          enabled: z.boolean().default(false),
          api_id: z.number().int().positive().optional(),
          api_hash: z.string().optional(),
          session_string: z.string().optional()
        })
        .default({ enabled: false }),
      discord: z.object({ enabled: z.boolean().default(false) }).default({ enabled: false }),
      slack: z.object({ enabled: z.boolean().default(false) }).default({ enabled: false }),
      whatsapp: z.object({ enabled: z.boolean().default(false) }).default({ enabled: false })
    })
    .default({
      telegram: { enabled: false },
      discord: { enabled: false },
      slack: { enabled: false },
      whatsapp: { enabled: false }
    })
});

export type AppConfig = z.infer<typeof configSchema>;
export { configSchema };
