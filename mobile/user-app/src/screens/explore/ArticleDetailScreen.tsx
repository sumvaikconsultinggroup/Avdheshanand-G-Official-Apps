import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { AppText, Section } from '../../components/common';
import { localeFor, localized } from '../home/useHomeData';
import { ActionButton, DetailScreen, Hero, Passage, shareText, useOpenLink, useRecord } from './DetailScreen';
import { LibraryRow, useTitle } from './LibraryCards';
import { Shelf } from './Shelf';
import type { LibraryItem } from './useLibrary';

type Article = LibraryItem & { link?: string; readTime?: number };

export function ArticleDetailScreen() {
  const { articleId } = useRoute<any>().params as { articleId: string };
  const navigation = useNavigation<any>();
  const { t, i18n } = useTranslation();
  const lang = i18n.language || 'en';
  const { data: article, status, retry } = useRecord<Article>(`/articles/${articleId}`);
  const { data: all } = useRecord<Article[]>('/articles');
  const openLink = useOpenLink();
  const title = useTitle();

  const name = article ? title(article) : '';
  const text = localized(article?.descriptionTranslations, article?.description, lang);
  const date = article?.publishedDate
    ? new Date(article.publishedDate).toLocaleDateString(localeFor(lang), { day: 'numeric', month: 'long', year: 'numeric' })
    : '';
  const others = (all ?? []).filter((item) => item._id !== articleId).slice(0, 3);

  return (
    <DetailScreen
      status={status}
      onRetry={retry}
      missingText={t('details.article.notFound')}
      title={name}
      onShare={() => shareText(name, t('details.article.shareMessage'), article?.link)}
      hero={<Hero uri={article?.coverImage} aspectRatio={1.6} />}
      footer={<>
        {others.length > 0 ? <Section title={t('details.article.moreArticles')}>
          {others.map((item, i) => (
            <LibraryRow key={item._id} kind="Articles" item={item} first={i === 0} onPress={() => navigation.push('ArticleDetail', { articleId: item._id })} />
          ))}
        </Section> : null}
        <Shelf kind="Videos" />
      </>}
    >
      {date ? <AppText tone="muted" style={styles.date}>{date}</AppText> : null}
      {text ? <Passage text={text} /> : null}
      {/* The app stores an extract; the reading time belongs to the full piece behind the link. */}
      {article?.link ? (
        <View style={styles.block}>
          <ActionButton icon="open-in-new" label={t('details.article.readFull')} onPress={() => openLink(article.link)} />
          {article.readTime ? (
            <AppText tone="muted" style={styles.readTime}>{t('details.article.minRead', { count: article.readTime })}</AppText>
          ) : null}
        </View>
      ) : null}
    </DetailScreen>
  );
}

const styles = StyleSheet.create({
  date: { marginHorizontal: 20, marginTop: 4 },
  block: { paddingHorizontal: 20, marginTop: 6 },
  readTime: { textAlign: 'center', marginTop: 8 },
});
