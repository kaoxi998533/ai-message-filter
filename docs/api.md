# API Reference

Base URL: `http://127.0.0.1:3000/api/v1`

Authentication: `Authorization: Bearer <token from config.json>`

## Messages

- `GET /messages`
- `GET /messages/:id`
- `PATCH /messages/:id`
- `DELETE /messages/:id`

## Senders

- `GET /senders`
- `GET /senders/:platform/:senderId`
- `PATCH /senders/:platform/:senderId`

## Keywords

- `GET /keywords`
- `POST /keywords`
- `DELETE /keywords/:id`

## Config / Platforms / Health

- `GET /config`
- `GET /platforms`
- `POST /platforms/:platform/connect` (stub)
- `POST /platforms/:platform/disconnect`
- `GET /stats`
- `GET /health`
