import React from 'react';
import { CollectionScreen, DateField, Group, ImageField, LanguageFields, filledLanguages, mainText, photoPart, TextField, toLanguages, emptyLanguages } from '../../components/ui';
import { Article, LocalizedText } from '../../types';
import { formatDate, isUrl, parseDate, toYmd } from '../../utils/format';

interface ArticleForm {
  title: LocalizedText;
  description: LocalizedText;
  category: LocalizedText;
  link: string;
  readTime: string;
  publishedDate: string;
  photo: string | null;
}

export function ArticlesScreen() {
  return (
    <CollectionScreen<Article, ArticleForm>
      module="articles"
      endpoint="/articles"
      pick={(data) => data?.articles || data}
      one="article"
      many="articles"
      icon="newspaper-variant-outline"
      nameOf={(article) => article.title}
      searchOf={(article) => [article.title, article.category, ...Object.values(article.titleTranslations || {})].join(' ')}
      searchHint="Search by title or category"
      sort={(a, b) => (parseDate(b.publishedDate)?.getTime() || 0) - (parseDate(a.publishedDate)?.getTime() || 0)}
      rowOf={(article) => ({
        title: article.title,
        image: article.coverImage,
        lines: [
          [article.category, article.readTime ? `${article.readTime} min read` : ''].filter(Boolean).join(' · '),
          formatDate(article.publishedDate),
        ],
      })}
      blank={() => ({ title: emptyLanguages(), description: emptyLanguages(), category: emptyLanguages(), link: '', readTime: '', publishedDate: toYmd(new Date()), photo: null })}
      toForm={(article) => ({
        title: toLanguages(article.titleTranslations, article.title),
        description: toLanguages(article.descriptionTranslations, article.description),
        category: toLanguages(article.categoryTranslations, article.category),
        link: article.link || '',
        readTime: article.readTime != null ? String(article.readTime) : '',
        publishedDate: toYmd(article.publishedDate),
        photo: null,
      })}
      rules={(form) => ({
        title: !mainText(form.title) && 'Write a title in at least one language.',
        description: !mainText(form.description) && 'Write the article in at least one language.',
        link: !!form.link.trim() && !isUrl(form.link) && 'Links start with https://',
        readTime: !!form.readTime && !(Number(form.readTime) > 0) && 'Use a number of minutes, such as 5.',
      })}
      toBody={(form) => {
        const body = new FormData();
        body.append('title', mainText(form.title));
        body.append('description', mainText(form.description));
        body.append('category', mainText(form.category));
        body.append('titleTranslations', JSON.stringify(filledLanguages(form.title)));
        body.append('descriptionTranslations', JSON.stringify(filledLanguages(form.description)));
        body.append('categoryTranslations', JSON.stringify(filledLanguages(form.category)));
        body.append('link', form.link.trim());
        body.append('readTime', form.readTime);
        body.append('publishedDate', form.publishedDate);
        if (form.photo) body.append('coverImage', photoPart(form.photo, 'cover_image.jpg'));
        return body;
      }}
      note="Appears in the app and on the website as soon as you save."
      createdText="Article published"
      fields={(form, article, locked) => (
        <>
          <LanguageFields
            form={form}
            locked={locked}
            inputs={[
              { key: 'title', label: 'Title', required: true },
              { key: 'description', label: 'Article', required: true, multiline: true },
              { key: 'category', label: 'Category', placeholder: 'Meditation' },
            ]}
          />
          <Group title="Details">
            <ImageField label="Cover photo" picked={form.values.photo} current={article?.coverImage} onPick={(v) => form.set('photo', v)} locked={locked} />
            <DateField label="Published on" value={form.values.publishedDate} onChange={(v) => form.set('publishedDate', v)} locked={locked} />
            <TextField label="Reading time in minutes" value={form.values.readTime} onChange={(v) => form.set('readTime', v)} error={form.errors.readTime} keyboardType="number-pad" locked={locked} />
            <TextField label="Link to the full article" value={form.values.link} onChange={(v) => form.set('link', v)} error={form.errors.link} placeholder="https://" keyboardType="url" autoCapitalize="none" autoCorrect={false} locked={locked} />
          </Group>
        </>
      )}
    />
  );
}
