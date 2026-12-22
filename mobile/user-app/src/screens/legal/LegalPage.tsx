import React, { useRef } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { AppText, LinkRow, PhotoPage, photos, PlainButton } from '../../components/common';
import { useTheme } from '../../context/ThemeContext';

/** A policy as something to read: what it covers first, each line leading to its passage. */
export function LegalPage({ policy, sections }: { policy: 'privacy' | 'terms'; sections: string[] }) {
  const navigation = useNavigation<any>();
  const { t } = useTranslation();
  const { colors } = useTheme();
  const page = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const passages = useRef(0);
  const tops = useRef<Record<string, number>>({});
  const text = (key: string, part: 'title' | 'body') => t(`legal.${policy}.sections.${key}.${part}`);

  return (
    <PhotoPage
      title={t(`legal.${policy}.title`)}
      lead={t(`legal.${policy}.subtitle`)}
      photo={policy === 'privacy' ? photos.corridor : photos.himalaya}
      tall={0.72}
      scrollRef={page}
    >
      <View style={styles.pad}>
        <AppText variant="title" tone="muted" style={styles.date}>{t(policy === 'privacy' ? 'legal.lastUpdated' : 'legal.effectiveDate')}</AppText>
        {sections.map((key, i) => (
          <LinkRow key={key} title={text(key, 'title')} last={i === sections.length - 1} onPress={() => page.current?.scrollTo({ y: passages.current + (tops.current[key] ?? 0) - 110, animated: true })} />
        ))}
      </View>
      <View onLayout={(e) => { passages.current = e.nativeEvent.layout.y; }} style={[styles.pad, styles.passages]}>
        {sections.map((key) => (
          <View key={key} onLayout={(e) => { tops.current[key] = e.nativeEvent.layout.y; }} style={[styles.passage, { borderTopColor: colors.surface.line }]}>
            <AppText variant="heading" accessibilityRole="header">{text(key, 'title')}</AppText>
            <AppText variant="reading">{text(key, 'body')}</AppText>
          </View>
        ))}
        <PlainButton label={t('contact.title')} icon="email-outline" onPress={() => navigation.navigate('ContactForm')} style={styles.ask} />
      </View>
    </PhotoPage>
  );
}

const styles = StyleSheet.create({
  pad: { paddingHorizontal: 20 },
  date: { marginTop: 18, marginBottom: 4 },
  passages: { marginTop: 28 },
  passage: { paddingVertical: 24, gap: 8, borderTopWidth: StyleSheet.hairlineWidth },
  ask: { marginTop: 8 },
});
