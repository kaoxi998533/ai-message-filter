# Implementation Status

## Implemented in this scaffold

- Project scaffolding (TypeScript + Express + SQLite)
- Database schema implementation (`src/db/schema.sql`)
- Message normalization types and listener interface
- Telegram personal-inbox listener (MTProto user session)
- Rule-based importance analyzer
- Notification routing with persistence logs
- REST API skeleton for messages/senders/keywords/config/platforms/stats/health
- Basic unit tests for analyzer behavior

## Pending from full specification

- Additional real platform connectors (Discord/Slack/WhatsApp)
- AI provider integration (OpenAI API)
- Queue with retries/rate limits (Bull/BullMQ)
- Credential encryption at rest
- CLI command surface and setup wizard
- WebSocket real-time events
- React dashboard
- Integration tests and broader coverage targets

## Product Direction Notes (User Requested)

- Importance should be user-customizable over time, not fixed to static keyword rules.
- Importance detection should be AI-model-driven by default; keyword/rule logic should be fallback only.
- Critical notifications should support Telegram and WhatsApp delivery, and should be prioritized over SMS.
- Goal: reduce context switching so users can stay focused while still receiving only truly important alerts.
