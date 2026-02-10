export type Platform = 'telegram' | 'discord' | 'slack' | 'whatsapp';
export type ChatType = 'dm' | 'group' | 'channel';
export type MessageType = 'text' | 'image' | 'video' | 'audio' | 'file';
export type SenderPriorityLevel = 'critical' | 'high' | 'normal' | 'low' | 'muted';

export interface PlatformCredentials {
  platform: Platform;
  credentials: Record<string, unknown>;
}

export interface NormalizedMessage {
  platform: Platform;
  platformMessageId: string;
  senderId: string;
  senderName?: string;
  chatId: string;
  chatName?: string;
  chatType: ChatType;
  text: string;
  messageType: MessageType;
  mediaUrl?: string;
  timestamp: number;
  mentions?: string[];
  replyTo?: string;
  isEdited?: boolean;
  rawMessage?: unknown;
}

export interface SenderPriority {
  level: SenderPriorityLevel;
  customBoost: number;
}

export interface UserPreferences {
  quietHoursEnabled: boolean;
  quietHoursStart: string;
  quietHoursEnd: string;
  allowCriticalDuringQuietHours: boolean;
}

export interface AnalysisContext {
  senderPriority: SenderPriority;
  recentMessages: NormalizedMessage[];
  userPreferences: UserPreferences;
  currentTime: Date;
}

export type ImportanceFactor =
  | 'sender_priority'
  | 'keywords'
  | 'sentiment'
  | 'urgency'
  | 'question'
  | 'ai_analysis';

export interface ImportanceReason {
  factor: ImportanceFactor;
  contribution: number;
  explanation: string;
}

export interface ImportanceResult {
  score: number;
  confidence: number;
  reasons: ImportanceReason[];
  suggestedAction: 'notify_critical' | 'notify_standard' | 'log_only';
}

export interface PlatformListener {
  platform: Platform;
  connect(credentials: PlatformCredentials): Promise<void>;
  disconnect(): Promise<void>;
  isConnected(): boolean;
  onMessage(callback: (msg: NormalizedMessage) => Promise<void>): void;
  markAsRead?(messageId: string): Promise<void>;
}
