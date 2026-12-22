/** The 11-character id inside a YouTube link, or '' when there is none. */
export function youtubeId(url?: string | null): string {
  return url?.match(/(?:youtu\.be\/|[?&]v=|\/(?:embed|shorts|live|v)\/)([\w-]{11})/)?.[1] ?? '';
}
