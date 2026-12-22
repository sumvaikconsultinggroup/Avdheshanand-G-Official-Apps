/**
 * Records already fetched this session, so a detail page opened from a list can
 * draw at once and refresh behind the scenes. Memory only: gone on restart.
 */
const records = new Map<string, unknown>();
const keyOf = (path: string, lang: string) => `${lang}:${path}`;

export const recall = <T>(path: string, lang: string) => records.get(keyOf(path, lang)) as T | undefined;

/** Stores a response; a list also stores each of its records under `path/_id`. */
export function remember(path: string, lang: string, data: unknown) {
  records.set(keyOf(path, lang), data);
  if (!Array.isArray(data)) return;
  for (const item of data) {
    if (item?._id) records.set(keyOf(`${path}/${item._id}`, lang), item);
  }
}
