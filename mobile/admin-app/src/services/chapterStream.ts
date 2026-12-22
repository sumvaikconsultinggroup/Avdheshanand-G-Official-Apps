import * as SecureStore from 'expo-secure-store';
import { resolveAdminApiBaseUrl } from './api';

export type ChapterStreamEvent =
  | { type: 'message'; message: { _id: string } }
  | { type: 'removed'; id: string }
  | { type: 'members' }
  | { type: 'closed' }
  | { type: 'ready' }
  | { type: 'fallback' };

export function listenToChapter(
  path: string,
  onEvent: (event: ChapterStreamEvent) => void,
  onDown: () => void
) {
  const controller = new AbortController();
  let stopped = false;

  const run = async () => {
    while (!stopped) {
      try {
        const base = await resolveAdminApiBaseUrl();
        const token = await SecureStore.getItemAsync('admin_auth_token');
        const response = await fetch(`${base}/api${path}`, {
          headers: {
            Accept: 'text/event-stream',
            Authorization: token ? `Bearer ${token}` : '',
          },
          signal: controller.signal,
        });
        if (!response.ok || !response.body) throw new Error('stream unavailable');
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        while (!stopped) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const chunks = buffer.split('\n\n');
          buffer = chunks.pop() || '';
          for (const chunk of chunks) {
            const data = chunk
              .split('\n')
              .filter((line) => line.startsWith('data:'))
              .map((line) => line.slice(5).trim())
              .join('');
            if (!data) continue;
            onEvent(JSON.parse(data) as ChapterStreamEvent);
          }
        }
      } catch {
        if (!stopped) onDown();
      }
      if (stopped) return;
      await new Promise((resolve) => setTimeout(resolve, 1500));
    }
  };

  run();
  return () => {
    stopped = true;
    controller.abort();
  };
}
