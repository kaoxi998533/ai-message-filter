import { TelegramClient } from 'telegram';
import { StringSession } from 'telegram/sessions/index.js';
import type { NormalizedMessage, PlatformCredentials, PlatformListener } from '../../types/index.js';

interface TelegramUserCredentials {
  apiId: number;
  apiHash: string;
  sessionString: string;
}

function toStringId(value: unknown): string {
  if (value === null || value === undefined) return 'unknown';
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'bigint') {
    return String(value);
  }

  if (typeof value === 'object') {
    const objectValue = value as Record<string, unknown>;
    if ('value' in objectValue && objectValue.value !== undefined) return String(objectValue.value);
    if ('userId' in objectValue && objectValue.userId !== undefined) return String(objectValue.userId);
    if ('chatId' in objectValue && objectValue.chatId !== undefined) return String(objectValue.chatId);
    if ('channelId' in objectValue && objectValue.channelId !== undefined) return String(objectValue.channelId);
    if ('id' in objectValue && objectValue.id !== undefined) return String(objectValue.id);
    return JSON.stringify(objectValue);
  }

  return String(value);
}

function detectChatType(chat: unknown): NormalizedMessage['chatType'] {
  const className = (chat as { className?: string } | null)?.className;
  if (className === 'User') return 'dm';
  if (className === 'Channel') return 'channel';
  return 'group';
}

function detectMessageType(message: Record<string, unknown>): NormalizedMessage['messageType'] {
  if (message.photo) return 'image';
  if (message.video) return 'video';
  if (message.audio || message.voice) return 'audio';
  if (message.document || message.media) return 'file';
  return 'text';
}

export class TelegramListener implements PlatformListener {
  platform = 'telegram' as const;
  private client: TelegramClient | null = null;
  private connected = false;
  private callback: ((msg: NormalizedMessage) => Promise<void>) | null = null;

  async connect(credentials: PlatformCredentials): Promise<void> {
    const typed = credentials.credentials as Partial<TelegramUserCredentials>;
    if (!typed.apiId || !typed.apiHash || !typed.sessionString) {
      throw new Error('Telegram user credentials required: apiId, apiHash, sessionString');
    }

    const client = new TelegramClient(new StringSession(typed.sessionString), typed.apiId, typed.apiHash, {
      connectionRetries: 5
    });

    await client.connect();
    const authorized = await client.checkAuthorization();
    if (!authorized) {
      throw new Error('Telegram session is not authorized. Generate a valid session string first.');
    }

    client.addEventHandler(async (event: unknown) => {
      if (!this.callback) return;

      const eventObj = event as { message?: Record<string, unknown> };
      const msg = eventObj.message;
      if (!msg || msg.out === true) return;

      let sender: unknown = null;
      let chat: unknown = null;
      if (typeof msg.getSender === 'function') {
        sender = await (msg.getSender as () => Promise<unknown>)().catch(() => null);
      }
      if (typeof msg.getChat === 'function') {
        chat = await (msg.getChat as () => Promise<unknown>)().catch(() => null);
      }

      const textValue = typeof msg.message === 'string' && msg.message.trim().length > 0 ? msg.message : '[Media]';
      const timestampValue =
        msg.date instanceof Date ? Math.floor(msg.date.getTime() / 1000) : Math.floor(Date.now() / 1000);
      const senderRecord = sender as { username?: string; firstName?: string; lastName?: string; id?: unknown } | null;
      const senderNameFallback = [senderRecord?.firstName, senderRecord?.lastName].filter(Boolean).join(' ').trim();

      const normalized: NormalizedMessage = {
        platform: 'telegram',
        platformMessageId: toStringId(msg.id),
        senderId: toStringId(msg.senderId ?? senderRecord?.id),
        senderName: senderRecord?.username ?? (senderNameFallback || undefined),
        chatId: toStringId(msg.peerId ?? (chat as { id?: unknown } | null)?.id),
        chatName: (chat as { title?: string; username?: string } | null)?.title
          ?? (chat as { username?: string } | null)?.username,
        chatType: detectChatType(chat),
        text: textValue,
        messageType: detectMessageType(msg),
        timestamp: timestampValue,
        rawMessage: msg
      };

      await this.callback(normalized);
    });

    this.client = client;
    this.connected = true;
  }

  async disconnect(): Promise<void> {
    if (this.client) {
      await this.client.disconnect();
    }
    this.client = null;
    this.connected = false;
  }

  isConnected(): boolean {
    return this.connected;
  }

  onMessage(callback: (msg: NormalizedMessage) => Promise<void>): void {
    this.callback = callback;
  }
}
