# InboxGuard Architecture (MVP Scaffold)

## Runtime Layout

- `src/index.ts`: bootstrap + DI wiring
- `src/api/server.ts`: REST API and middleware
- `src/db/*`: SQLite client, schema, repositories
- `src/core/*`: analyzer, processor, notification routing
- `src/platforms/*`: listener interfaces and manager

## Message Flow

1. Platform listener emits `NormalizedMessage`
2. `MessageProcessor` deduplicates by `(platform, platformMessageId)`
3. `ImportanceAnalyzer` computes score + reasons
4. Message is persisted to SQLite
5. `NotificationRouter` decides and logs notification outcome
6. Sender stats are updated

## Security Defaults

- Bearer auth on `/api/v1/*`
- API rate limiting (100 req/min)
- CORS limited to localhost origins
- Helmet enabled
- Local SQLite storage
