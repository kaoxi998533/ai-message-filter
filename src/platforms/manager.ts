import type { NormalizedMessage, Platform, PlatformCredentials, PlatformListener } from '../types/index.js';
import { logger } from '../utils/logger.js';

export class PlatformManager {
  private readonly listeners = new Map<Platform, PlatformListener>();
  private onIncomingMessage: ((msg: NormalizedMessage) => Promise<void>) | null = null;

  register(listener: PlatformListener): void {
    this.listeners.set(listener.platform, listener);
  }

  onMessage(callback: (msg: NormalizedMessage) => Promise<void>): void {
    this.onIncomingMessage = callback;
    for (const listener of this.listeners.values()) {
      listener.onMessage(async (msg) => {
        await callback(msg);
      });
    }
  }

  async connect(platform: Platform, credentials: PlatformCredentials): Promise<void> {
    const listener = this.listeners.get(platform);
    if (!listener) throw new Error(`No listener registered for ${platform}`);
    await listener.connect(credentials);
    logger.info({ platform }, 'Platform connected');

    if (this.onIncomingMessage) {
      listener.onMessage(this.onIncomingMessage);
    }
  }

  async disconnect(platform: Platform): Promise<void> {
    const listener = this.listeners.get(platform);
    if (!listener) return;
    await listener.disconnect();
  }

  status(): Record<string, 'connected' | 'disconnected'> {
    const result: Record<string, 'connected' | 'disconnected'> = {};
    for (const [platform, listener] of this.listeners) {
      result[platform] = listener.isConnected() ? 'connected' : 'disconnected';
    }
    return result;
  }
}
