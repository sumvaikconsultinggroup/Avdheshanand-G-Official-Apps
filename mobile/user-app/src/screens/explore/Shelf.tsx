import React from 'react';
import { FlatList, useWindowDimensions } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { Section } from '../../components/common';
import { useRecord } from './DetailScreen';
import { BookCard, VideoCard } from './LibraryCards';
import type { LibraryItem } from './useLibrary';

/** A row of real videos or books from the library, for pages outside Explore. Nothing shows until there is something to show. */
export function Shelf({ kind, title }: { kind: 'Videos' | 'Books'; title?: string }) {
  const navigation = useNavigation<any>();
  const { t } = useTranslation();
  const { width, fontScale } = useWindowDimensions();
  const { data } = useRecord<LibraryItem[]>(kind === 'Videos' ? '/videoseries' : '/allbooks');
  const items = (Array.isArray(data) ? data : []).filter((item) => item.coverImage).slice(0, 8);
  if (items.length === 0) return null;
  const card = Math.min(width * 0.8, (kind === 'Videos' ? 252 : 132) * Math.max(1, fontScale));
  return (
    <Section
      title={title ?? t(kind === 'Videos' ? 'explore.videos' : 'explore.books')}
      action={t('home.seeAll')}
      onAction={() => navigation.navigate('Main', { screen: 'Explore', params: { category: kind } })}
    >
      <FlatList
        horizontal
        data={items}
        keyExtractor={(item) => item._id}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 20, gap: 14 }}
        renderItem={({ item }) => (kind === 'Videos'
          ? <VideoCard item={item} width={card} onPress={() => navigation.navigate('VideoSeries', { seriesId: item._id })} />
          : <BookCard item={item} width={card} onPress={() => navigation.navigate('BookDetail', { bookId: item._id })} />)}
      />
    </Section>
  );
}
