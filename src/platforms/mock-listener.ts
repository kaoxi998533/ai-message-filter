import type { NormalizedMessage, PlatformCredentials, PlatformListener } from '../types/index.js';

export class MockListener implements PlatformListener {
  platform = 'telegram' as const;
  private connected = false;
  private callback: ((msg: NormalizedMessage) => Promise<void>) | null = null;

  async connect(_credentials: PlatformCredentials): Promise<void> {
    this.connected = true;
  }

  async disconnect(): Promise<void> {
    this.connected = false;
  }

  isConnected(): boolean {
    return this.connected;
  }

  onMessage(callback: (msg: NormalizedMessage) => Promise<void>): void {
    this.callback = callback;
  }

  async emitTestMessage(text: string): Promise<void> {
    if (!this.callback) return;
    await this.callback({
      platform: 'telegram',
      platformMessageId: String(Date.now()),
      senderId: 'mock-sender',
      senderName: 'Mock Sender',
      chatId: 'mock-chat',
      chatType: 'dm',
      text,
      messageType: 'text',
      timestamp: Math.floor(Date.now() / 1000)
    });
  }
}
