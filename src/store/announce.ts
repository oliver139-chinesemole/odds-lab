/** Screen-reader announcements through one polite ARIA live region (rendered in Layout). */
import { create } from 'zustand';

interface AnnounceState {
  message: string;
  /** Bumps on every announce so the same text is re-read. */
  nonce: number;
}

export const useAnnouncer = create<AnnounceState>(() => ({ message: '', nonce: 0 }));

export function announce(message: string): void {
  useAnnouncer.setState((s) => ({ message, nonce: s.nonce + 1 }));
}
