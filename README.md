# InboxGuard

InboxGuard is a self-hosted backend service that monitors inbound messages, scores importance, and notifies only when needed.

## Current Status

This repository currently includes a production-style backend scaffold for MVP Phase 1:
- TypeScript Node.js service with Express API
- SQLite schema and repository layer
- Rule-based importance analyzer (with AI hook stub)
- Notification routing and logging
- Platform listener abstraction + mock listener
- Unit tests for scoring logic

## Quick Start

1. Ensure Node.js is available

This workspace now includes a local Node 20 toolchain under `.tools/node-v20.18.3-darwin-arm64`.

```bash
export PATH="/Users/haolinfan/Projects/ai-message-filter/.tools/node-v20.18.3-darwin-arm64/bin:$PATH"
```

2. Install dependencies

```bash
npm install
```

3. Start in dev mode

```bash
npm run dev
```

On first run, `./config.json` and `./data/inboxguard.db` are created automatically.

4. Use API
- Base URL: `http://127.0.0.1:3000/api/v1`
- Auth: `Authorization: Bearer <auth_token from config.json>`

5. Emit sample message for smoke testing (mock listener)

```bash
INBOXGUARD_USE_MOCK=1 INBOXGUARD_EMIT_SAMPLE=1 npm run dev
```

6. Generate Telegram user session (one-time)

```bash
npm run telegram:session
```

This prints `session_string` for your personal Telegram account.

7. Enable real Telegram listener (personal inbox via MTProto)

Set in `config.json`:

```json
{
  "platforms": {
    "telegram": {
      "enabled": true,
      "api_id": 1234567,
      "api_hash": "YOUR_API_HASH",
      "session_string": "YOUR_SESSION_STRING"
    }
  }
}
```

## Implemented API Endpoints

- `GET /messages`
- `GET /messages/:id`
- `PATCH /messages/:id`
- `DELETE /messages/:id`
- `GET /senders`
- `GET /senders/:platform/:senderId`
- `PATCH /senders/:platform/:senderId`
- `GET /keywords`
- `POST /keywords`
- `DELETE /keywords/:id`
- `GET /config`
- `GET /platforms`
- `POST /platforms/:platform/connect`
- `POST /platforms/:platform/disconnect`
- `GET /stats`
- `GET /health`

## Next Milestones

- Implement real Telegram + Slack listeners
- Add queue layer (BullMQ)
- Integrate OpenAI scoring provider with fallback
- Add CLI wizard and command surface
- Add WebSocket events + optional React dashboard
