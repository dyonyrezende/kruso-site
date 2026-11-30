export type LiveInfo = {
  isLive: boolean;
  title?: string | null;
  category?: string | null;
  viewerCount?: number | null;
  startedAt?: Date | null;
  liveChatId?: string | null;
  /** YouTube: ID do vídeo da live (youtube.com/watch?v=ID). */
  videoId?: string | null;
};

export class NotConfiguredError extends Error {}
