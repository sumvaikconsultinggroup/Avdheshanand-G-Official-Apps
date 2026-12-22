import { useCallback, useEffect, useState } from 'react';
import api from '../../services/api';
import { remember } from '../../services/recordCache';

type Localized = Record<string, string | undefined>;

export type Kind = 'Videos' | 'Books' | 'Podcasts' | 'Articles' | 'Gallery';

export interface LibraryItem {
  _id: string;
  title?: string;
  titleTranslations?: Localized;
  description?: string;
  descriptionTranslations?: Localized;
  coverImage?: string;
  /** Gallery photos */
  image?: string;
  /** Books */
  author?: string;
  price?: number;
  /** Podcasts, as "13:33" */
  duration?: string;
  /** Video series */
  videoCount?: number;
  /** Articles */
  publishedDate?: string;
}

/** undefined while loading, null when the request failed. */
export type Library = Partial<Record<Kind, LibraryItem[] | null>>;

const ENDPOINTS: Record<Kind, string> = {
  Videos: '/videoseries',
  Books: '/allbooks',
  Podcasts: '/podcasts',
  Articles: '/articles',
  Gallery: '/glimpse',
};
export const KINDS = Object.keys(ENDPOINTS) as Kind[];

/** The whole library is under a hundred records, so it loads once and every filter and search is instant. */
export function useLibrary(lang: string) {
  const [library, setLibrary] = useState<Library>({});
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(
    () =>
      Promise.all(
        KINDS.map(async (kind) => {
          const items = await api
            .get(ENDPOINTS[kind], { params: { lang } })
            .then((res) => (Array.isArray(res.data) ? (res.data as LibraryItem[]) : []))
            .catch(() => null);
          if (items) remember(ENDPOINTS[kind], lang, items);
          // A failed refresh keeps what is already on screen.
          setLibrary((prev) => ({ ...prev, [kind]: items ?? prev[kind] ?? null }));
        }),
      ),
    [lang],
  );

  useEffect(() => {
    load();
  }, [load]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  return { library, refreshing, refresh };
}

const fold = (text: string) => text.normalize('NFKC').toLowerCase();

const hasAll = (parts: (string | undefined)[], words: string[]) => {
  const text = fold(parts.filter(Boolean).join(' '));
  return words.every((word) => text.includes(word));
};

/** 2 when every word is in the title or author, 1 when the description is needed too, 0 for no match. Checks every language the record carries. */
function score(item: LibraryItem, words: string[]) {
  const names = [item.title, item.author, ...Object.values(item.titleTranslations ?? {})];
  if (hasAll(names, words)) return 2;
  return hasAll([...names, item.description, ...Object.values(item.descriptionTranslations ?? {})], words) ? 1 : 0;
}

/** Matches grouped by kind, title matches first both within a group and between groups. */
export function searchLibrary(library: Library, kinds: Kind[], query: string) {
  const words = fold(query).split(/\s+/).filter(Boolean);
  return kinds
    .map((kind) => {
      const hits = (library[kind] ?? [])
        .map((item) => ({ item, rank: score(item, words) }))
        .filter((hit) => hit.rank > 0)
        .sort((a, b) => b.rank - a.rank);
      return { kind, best: hits[0]?.rank ?? 0, items: hits.map((hit) => hit.item) };
    })
    .filter((group) => group.items.length > 0)
    .sort((a, b) => b.best - a.best);
}
